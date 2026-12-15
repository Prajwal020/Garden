import { MAX_FILE_BYTES, migrateConfig, ProjectError } from '../state/config.js';

export const MAX_HASH = 8192;
const invalid = () => new ProjectError('This Garden link is damaged or too large. Request the project JSON.');
async function transform(bytes, Stream) {
  const reader = new Blob([bytes]).stream().pipeThrough(new Stream('deflate')).getReader();
  const output = new Uint8Array(MAX_FILE_BYTES);
  let length = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) return output.subarray(0, length);
    if (length + value.length > output.length) {
      await reader.cancel();
      throw invalid();
    }
    output.set(value, length);
    length += value.length;
  }
}

export async function encodeHash(config, view = false) {
  let data = new TextEncoder().encode(JSON.stringify(config));
  if (data.length > MAX_FILE_BYTES) return null;
  const zip = typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';
  if (zip) data = await transform(data, CompressionStream);
  const code = btoa(String.fromCharCode(...data)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/, '');
  const hash = (view ? '#view&c=' : '#c=') + (zip ? 'z' : 'j') + code;
  return hash.length <= MAX_HASH ? hash : null;
}

export async function decodeHash(hash, theme) {
  if (hash === '#view') return { view: true };
  if (hash.length > MAX_HASH) throw invalid();
  const match = /^#(view&)?c=([zj])([0-9a-zA-Z_-]+)$/.exec(hash);
  if (!match) throw invalid();
  let value;
  try {
    let data = Uint8Array.from(atob(match[3].replaceAll('-','+').replaceAll('_','/')), c => c.charCodeAt(0));
    if (match[2] === 'z') {
      if (typeof DecompressionStream === 'undefined') throw new ProjectError('This browser cannot open compressed links. Request the project JSON.');
      data = await transform(data, DecompressionStream);
    }
    value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(data));
  } catch (error) {
    if (error instanceof ProjectError) throw error;
    throw invalid();
  }
  return { view: !!match[1], config: migrateConfig(value, theme) };
}
