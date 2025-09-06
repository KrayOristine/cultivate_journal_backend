import {fork} from 'child_process';
import path from 'path';

type WMapValue = { worker?: ReturnType<typeof fork>, reset_count: number};
const workerFile = path.join(path.relative(path.dirname(__filename), '../workers'), 'schedule.js')
const workerMap = new Map<string, WMapValue>();

function startWorker(table: string, archive: string, is_reset = false){
  if (workerMap.has(table) && !is_reset){
    console.log(`Worker for table ${table} already running`);
    return workerMap.get(table)!.worker;
  }

  if (is_reset && workerMap.has(table)){
    const old = workerMap.get(table)!;

    old.worker?.kill('SIGKILL');
    old.reset_count++;
    delete old.worker;
    console.log(`Worker for table ${table} is being restarted (count=${old.reset_count})`);
    if (old.reset_count >= 5){
      console.error(`Worker for table ${table} has been restarted 5 times. Possibly fatal error, need human inspection.`);
      return old.worker;
    }
  }


  const w = fork(workerFile, {
    stdio: ['inherit', 'inherit', 'inherit', 'ipc'],
    env: {
      ...process.env,
      TABLE: table,
      ARCHIVE_TABLE: archive
    }
  })

  if (!workerMap.has(table))
    workerMap.set(table, {worker: w, reset_count: 0});
  else
    workerMap.get(table)!.worker = w;

  w.on('exit', (code, signal) => {
    console.warn(`Scheduler worker exited (code=${code}, sig=${signal}). Restarting…`)
    startWorker(table, archive);
  })

  w.on('error', err => {
    console.error('Scheduler worker error:', err)
  })

  return w
}

export function createCron(targetTable: string){
  return startWorker(targetTable, `${targetTable}_archive`);
}
