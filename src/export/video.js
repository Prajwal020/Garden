import { buildZipBlob, downloadBlob } from './zip.js';

/** Detects the best supported MediaRecorder MIME type for canvas video capture. */
export function detectVideoMime() {
  const canCapture =
    typeof HTMLCanvasElement !== 'undefined' && typeof HTMLCanvasElement.prototype.captureStream === 'function';
  if (!canCapture || typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return null;
  }
  return ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(m =>
    MediaRecorder.isTypeSupported(m)
  );
}

/** Captures a 1080x1080 30fps MediaRecorder loop using the theme's poster renderer. */
export async function exportPosterVideo({ vmime, poster, filenameBase, drawFrame, setState }) {
  if (!vmime) {
    setState({ status: 'Video export isn’t supported in this browser — use PNG frames.' });
    return;
  }
  const c = document.createElement('canvas');
  c.width = c.height = 1080;
  const g = c.getContext('2d');
  const stream = c.captureStream(0);
  const track = stream.getVideoTracks()[0];
  const rec = new MediaRecorder(stream, { mimeType: vmime, videoBitsPerSecond: 14e6 });
  const chunks = [];
  rec.ondataavailable = e => {
    if (e.data && e.data.size) chunks.push(e.data);
  };
  const done = new Promise(r => {
    rec.onstop = r;
  });

  setState({ busy: true, status: 'Recording…' });
  try {
    drawFrame(g, 0);
    rec.start();
    const N = Math.round((poster.T / 1000) * 30);
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const t0 = performance.now();
    for (let i = 0; i < N; i++) {
      drawFrame(g, (i * 1000) / 30);
      if (track && track.requestFrame) track.requestFrame();
      if (i % 15 === 0) setState({ status: `Recording ${Math.round((i / N) * 100)}%` });
      await wait(Math.max(0, t0 + ((i + 1) * 1000) / 30 - performance.now()));
    }
    rec.stop();
    await done;
    if (!chunks.length) throw new Error('The browser recorded no video. Try PNG frames instead.');
    const ext = vmime.includes('mp4') ? 'mp4' : 'webm';
    downloadBlob(new Blob(chunks, { type: vmime.split(';')[0] }), `${filenameBase}.${ext}`);
    setState({ busy: false, status: `Saved ${ext.toUpperCase()} · ${N} frames` });
  } catch (err) {
    setState({ busy: false, status: `Video export failed: ${err && err.message ? err.message : 'unknown error'}` });
  } finally {
    stream.getTracks().forEach(t => t.stop());
  }
}

/** Renders all 30fps loop frames into a downloadable store-only ZIP archive. */
export async function exportPosterFrames({ poster, filenameBase, drawFrame, setState }) {
  const c = document.createElement('canvas');
  c.width = c.height = 1080;
  const g = c.getContext('2d');
  const N = Math.round((poster.T / 1000) * 30);
  const files = [];

  setState({ busy: true, status: 'Rendering frames…' });
  try {
    for (let i = 0; i < N; i++) {
      drawFrame(g, (i * 1000) / 30);
      const b = await new Promise(r => c.toBlob(r, 'image/png'));
      files.push({
        name: `frame_${String(i + 1).padStart(4, '0')}.png`,
        data: new Uint8Array(await b.arrayBuffer())
      });
      if (i % 10 === 0) setState({ status: `Rendering ${Math.round((i / N) * 100)}%` });
    }
    downloadBlob(buildZipBlob(files), `${filenameBase}-frames.zip`);
    setState({ busy: false, status: `Saved ${N} PNG frames · 30 fps` });
  } catch (err) {
    setState({ busy: false, status: `Frame export failed: ${err && err.message ? err.message : 'unknown error'}` });
  }
}
