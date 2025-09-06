import xxhash, { XXHashAPI } from 'xxhash-wasm';


let hashInstance: XXHashAPI | null = null;

async function initHash(){
  if (hashInstance) return;

  hashInstance = await xxhash();
}

function getHash(){
  if (!hashInstance) throw new Error("Hash not initialized");

  return hashInstance;
}


export {
  initHash,
  getHash
};
