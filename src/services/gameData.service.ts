import {createConnection} from '@config/database';
import { CacheableMemory } from '@cacheable/memory';
import {getHash} from "@utils/hash";
import { Readable } from 'node:stream';
import { StringDecoder } from 'node:string_decoder';

// This object will act as our in-memory cache.

const hash = getHash();
const mem = new CacheableMemory({
    storeHashAlgorithm(key, storeHashSize) {
      return hash.h32(key, storeHashSize^(1<<8|1<<4|1<<3|1<<6));
    },
    storeHashSize: 32,
});

const enum TableType {

  SERVER_1 = '_s1',
  SERVER_2 = '_s2',
  DATA = '_data'
};

class DBTable {
  private tables: string[] = [];
  public type: TableType;

  private str: string[] = [];

  constructor(type: TableType){
    this.type = type;
  }

  addTable(name: string){
    this.tables.push(`t_s_${name}`);
    this.str.push(name);
    return this;
  }

  all(){
    return this.tables;
  }

  allNormalized(){
    return this.str;
  }

  clear(){
    this.tables = [];
  }
};

const data_tables = new DBTable(TableType.DATA);
data_tables.addTable('items')
          .addTable('recipe')
          .addTable('attribute')
          .addTable('skill')
          .addTable('shop')
          .addTable('talent')
          .addTable('exploration')
          .addTable('realms')
          .addTable('spirit_roots')
          .addTable('events')
          .addTable('npcs')
          .addTable('giftcode')
          .addTable('accounts');

const server_tables = new DBTable(TableType.SERVER_1);
server_tables.addTable('players')
             .addTable('giftcode_redeem')
             .addTable('inventory')
             .addTable('guild')
             .addTable('guild_members')
             .addTable('guild_wars')
             .addTable('mail')
             .addTable('chat');

type TableRow = { [col: string]: string | null };
type TableMap = { [id: string]: TableRow };

function createTableMapCsvParser(opts: { idColumn?: string; delimiter?: string; header?: boolean; nullString?: string } = {}) {
  const delim = opts.delimiter ?? ',';
  const idCol = opts.idColumn ?? 'id';
  const headerEnabled = opts.hasOwnProperty('header') ? Boolean(opts.header) : true;
  const nullString = opts.nullString ?? null;

  let inQuotes: boolean = false;
  let field: string = '';
  let cols: string[] = [];
  let headerCols: string[] | null = null;
  let seenHeader: boolean = false;

  let tableMap: { [id: string]: { [col: string]: string | null } } = {};

  function pushField() {
    cols.push(field);
    field = '';
  }

  function emitRowCols(rowCols: string[]) {
    if (headerEnabled && !seenHeader) {
      headerCols = rowCols.map(c => c ?? '');
      seenHeader = true;
      return;
    }
    if (!headerCols) headerCols = rowCols.map((_, i) => `col_${i}`);

    const rowObj: { [col: string]: string | null } = {};
    for (let i = 0; i < headerCols.length; i++) {
      const key = headerCols[i] ?? `col_${i}`;
      const val = rowCols[i] ?? null;
      rowObj[key] = (nullString !== null && val === nullString) ? null : val;
    }

    const idVal = rowObj[idCol] ?? rowObj['id'];
    if (idVal == null) return;
    tableMap[String(idVal)] = rowObj;
  }

  function processString(s: string) {
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (inQuotes) {
        if (ch === '"') {
          const next = s[i + 1];
          if (next === '"') { field += '"'; i++; } else { inQuotes = false; }
        } else {
          field += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === delim) {
          pushField();
        } else if (ch === '\r') {
          // ignore
        } else if (ch === '\n') {
          pushField();
          const rowCols = cols;
          cols = [];
          emitRowCols(rowCols);
        } else {
          field += ch;
        }
      }
    }
  }

  const api = {
    feed(chunk: Buffer, encoding: BufferEncoding = 'utf8') {
      if (!processString) return; // no-op if already cleaned
      processString(chunk.toString(encoding));
    },
    end(): { [id: string]: { [col: string]: string | null } } {
      //@ts-expect-error
      if (processString) {
        if (field !== '' || cols.length > 0) {
          pushField();
          const rowCols = cols;
          cols = [];
          emitRowCols(rowCols);
        }
      }

      const result = tableMap;

      // cleanup: remove references for GC
      inQuotes = false;
      field = '';
      cols = [];
      headerCols = null;
      seenHeader = false;
      tableMap = {};

      // remove function bodies by replacing with no-ops / null
      (api.feed as any) = () => {};
      (api.end as any) = () => ({});

      // nullify helpers (best-effort)
      // @ts-expect-error
      processString = null;
      // @ts-expect-error
      pushField = null;
      // @ts-expect-error
      emitRowCols = null;

      return result;
    },
  };

  return api;
}

async function loadTable(tableName: string, dbName: string){
  console.log(`Loading table ${tableName}`);
  const sql = createConnection(dbName);
  const readStream = await sql`copy ${tableName} to stdout with (format csv, header true)`.readable();
  const parse = createTableMapCsvParser({ idColumn: 'id', delimiter: ',', header: true, nullString: '\\N' });
  readStream.on('data', (chunk: Buffer)=>parse.feed(chunk));
  readStream.on('end', ()=>{
    mem.set(tableName, parse.end());
  });
  readStream.on('error', (err: Error)=>{
    console.error(`Error reading data from table ${tableName}:`, err);
    parse.end(); // finalize parser to avoid memory leaks
  });
}

async function loadData(table: DBTable){
    try {
        console.log("Begin loading game data");

        let promise: Promise<void>[] = [];
        for (const tableName of table.all()){
          if (promise.length >= 10){
            await Promise.allSettled(promise);
            promise = []; // clean promises
          }

          promise.push(loadTable(tableName, table.type.toString()));
        }
    } catch (e){
        console.error("Fatal Error: Could not load game data from database.", e);
        process.exit(56);
    }

    console.log("Game data loaded successfully");
}

const initializeGameData = async () => {
    await loadData(data_tables);
};

const reloadGameData = async () => {
    mem.clear();
    console.log("Cleared game data cache");
    await loadData(data_tables);
};

const getGameData = () => {
    if (mem.size === 0){
      throw new Error("Game data not initialized");
    }
    return mem;
};

export {
    initializeGameData,
    reloadGameData,
    getGameData,
};
