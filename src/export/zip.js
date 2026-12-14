let crcTable = null;

function getCrcTable() {
  if (crcTable) return crcTable;
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  crcTable = t;
  return t;
}

function crc32(data) {
  const table = getCrcTable();
  let c = 0xFFFFFFFF;
  for (let i = 0; i < data.length; i++) c = table[(c ^ data[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

/** Triggers a browser download for a generated Blob and cleans up the object URL. */
export function downloadBlob(blob, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/** Packs `{ name, data: Uint8Array }[]` into an uncompressed store-only ZIP Blob. */
export function buildZipBlob(files) {
  const enc = new TextEncoder();
  const parts = [];
  const central = [];
  let offset = 0;

  for (const f of files) {
    const nm = enc.encode(f.name);
    const cr = crc32(f.data);
    const sz = f.data.length;

    const hdr = new DataView(new ArrayBuffer(30));
    hdr.setUint32(0, 0x04034b50, true);
    hdr.setUint16(4, 20, true);
    hdr.setUint16(8, 0, true);
    hdr.setUint16(12, 33, true);
    hdr.setUint32(14, cr, true);
    hdr.setUint32(18, sz, true);
    hdr.setUint32(22, sz, true);
    hdr.setUint16(26, nm.length, true);
    parts.push(hdr.buffer, nm, f.data);

    const cd = new DataView(new ArrayBuffer(46));
    cd.setUint32(0, 0x02014b50, true);
    cd.setUint16(4, 20, true);
    cd.setUint16(6, 20, true);
    cd.setUint16(14, 33, true);
    cd.setUint32(16, cr, true);
    cd.setUint32(20, sz, true);
    cd.setUint32(24, sz, true);
    cd.setUint16(28, nm.length, true);
    cd.setUint32(42, offset, true);
    central.push(cd.buffer, nm);

    offset += 30 + nm.length + sz;
  }

  const cdSize = central.reduce((s, b) => s + (b.byteLength || b.length), 0);
  const eocd = new DataView(new ArrayBuffer(22));
  eocd.setUint32(0, 0x06054b50, true);
  eocd.setUint16(8, files.length, true);
  eocd.setUint16(10, files.length, true);
  eocd.setUint32(12, cdSize, true);
  eocd.setUint32(16, offset, true);

  return new Blob([...parts, ...central, eocd.buffer], { type: 'application/zip' });
}
