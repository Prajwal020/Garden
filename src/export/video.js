import { buildZipBlob } from './zip.js';
import { webm, mp4 } from './containers.js';

const MAX_BYTES = 192 * 1024 * 1024;
export async function videoConfig(format, { width, height, fps, quality }) {
  if (!globalThis.VideoEncoder || !globalThis.VideoFrame || width % 2 || height % 2) return null;
  const config = {
    width, height, framerate: fps, latencyMode: 'quality',
    bitrate: Math.min(40000000, Math.max(200000, Math.round(width * height * fps * quality / 430))),
    ...(format === 'mp4' ? { codec: 'avc1.420034', avc: { format: 'avc' } } : { codec: 'vp8' })
  };
  try {
    const support = await VideoEncoder.isConfigSupported(config);
    return support.supported ? config : null;
  } catch { return null; }
}

export function imageBlob(canvas, mime, quality) {
  return new Promise((resolve,reject) => canvas.toBlob(blob => {
    if (blob?.type === mime && blob.size) resolve(blob);
    else reject(Error('The browser could not encode this image. Try a smaller size.'));
  },mime,quality / 100));
}

export async function animation(canvas, draw, options, signal, progress) {
  const { format, fps, duration } = options;
  const zip = format === 'zip';
  const count = Math.round(duration * fps);
  const frames = [];
  let encoder, failure, description, size = 0;
  const check = () => {
    signal.throwIfAborted();
    if (failure) throw failure;
    if (size > MAX_BYTES) throw Error('Export exceeds 192 MB. Reduce the duration or dimensions.');
  };
  const abort = () => { if (encoder && encoder.state !== 'closed') encoder.close(); };
  try {
    if (!zip) {
      const config = await videoConfig(format,options);
      if (!config) throw Error('Video requires even dimensions and a supported native encoder. Try PNG frames.');
      encoder = new VideoEncoder({
        output(chunk, metadata) {
          if (size > MAX_BYTES) return;
          if (metadata?.decoderConfig?.description) description = metadata.decoderConfig.description;
          const data = new Uint8Array(chunk.byteLength);
          chunk.copyTo(data);
          size += data.length;
          frames.push({ data, key: chunk.type === 'key', time: chunk.timestamp });
        },
        error(error) { failure = error; }
      });
      encoder.configure(config);
    }
    signal.addEventListener('abort',abort);
    const stamp = i => Math.round(i * 1e6 / fps);
    for (let i = 0; i < count; i++) {
      check();
      draw(i * 1000 / fps);
      if (zip) {
        const blob = await imageBlob(canvas,'image/png');
        size += blob.size;
        frames.push({ name: 'frame_' + String(i+1).padStart(4,'0') + '.png', data: new Uint8Array(await blob.arrayBuffer()) });
      } else {
        const frame = new VideoFrame(canvas,{ timestamp: stamp(i), duration: stamp(i+1)-stamp(i), alpha: 'discard' });
        try { encoder.encode(frame,{ keyFrame: i % (fps*2) === 0 }); }
        finally { frame.close(); }
        if (encoder.encodeQueueSize >= 6) await encoder.flush();
      }
      progress((i+1)/count);
      if (i % 4 === 0) await new Promise(r => setTimeout(r,0));
    }
    if (encoder) await encoder.flush();
    check();
    if (zip) return buildZipBlob(frames);
    if (!frames[0]?.key || frames.length !== count || frames.some((f,i) => f.time !== stamp(i))) {
      throw Error('Encoder returned missing or reordered frames. Try a different format.');
    }
    return format === 'mp4' ? mp4(options,frames,description) : webm(options,frames);
  } finally {
    signal.removeEventListener('abort',abort);
    abort();
  }
}
