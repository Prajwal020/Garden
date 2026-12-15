// Single, silent video track. Native WebCodecs supplies compressed samples.
// Container offsets are bounded by the in-memory export limit.
const bytes = (...values) => Uint8Array.from(values);
const ascii = str => new TextEncoder().encode(str);
const u16 = n => bytes(n >>> 8, n);
const u32 = n => bytes(n >>> 24, n >>> 16, n >>> 8, n);
const zeros = n => new Uint8Array(n);
const join = (...parts) => {
  const out = zeros(parts.reduce((length, part) => length + part.length, 0));
  let offset = 0;
  for (const part of parts) { out.set(part, offset); offset += part.length; }
  return out;
};

function element(id, ...parts) {
  const tag = id > 0xffffff ? u32(id) : id > 65535 ? u32(id).slice(1) : id > 255 ? u16(id) : bytes(id);
  const payload = join(...parts);
  if (payload.length >= 0x0fffffff) throw Error('WebM segment is too large.');
  return join(tag, u32(0x10000000 + payload.length), payload);
}

export function webm({ width, height, fps }, frames) {
  const e = element;
  const header = e(0x1a45dfa3, e(0x4286,bytes(1)), e(0x42f7,bytes(1)), e(0x42f2,bytes(4)),
    e(0x42f3,bytes(8)), e(0x4282,ascii('webm')), e(0x4287,bytes(2)), e(0x4285,bytes(2)));
  const duration = new DataView(new ArrayBuffer(8));
  duration.setFloat64(0,frames.length * 1000 / fps);
  const info = e(0x1549a966, e(0x2ad7b1,u32(1000000)), e(0x4489,new Uint8Array(duration.buffer)),
    e(0x4d80,ascii('Garden')), e(0x5741,ascii('Garden')));
  const track = e(0x1654ae6b, e(0xae, e(0xd7,bytes(1)), e(0x73c5,bytes(1)), e(0x83,bytes(1)),
    e(0x86,ascii('V_VP8')), e(0x23e383,u32(Math.round(1e9/fps))),
    e(0xe0,e(0xb0,u16(width)),e(0xba,u16(height)))));
  const clusters = [];
  let start = 0, blocks = [];
  function finish() {
    if (blocks.length) clusters.push(e(0x1f43b675, e(0xe7,u32(start)), ...blocks));
    blocks = [];
  }
  frames.forEach(({key,data}, i) => {
    const ms = Math.round(i * 1000 / fps);
    if (key) { finish(); start = ms; }
    blocks.push(e(0xa3, bytes(0x81),u16(ms-start),bytes(key ? 0x80 : 0),data));
  });
  finish();
  // An unknown-size Segment can be streamed without duplicating its payload.
  return new Blob([header, u32(0x18538067), bytes(0xff), info, track, ...clusters], { type: 'video/webm' });
}

const box = (type,...parts) => join(u32(8 + parts.reduce((n,p) => n+p.length,0)),ascii(type),...parts);
const full = (type,flags,...parts) => box(type,u32(flags),...parts);
const matrix = join(u32(65536),zeros(12),u32(65536),zeros(12),u32(0x40000000));
export function mp4({width,height,fps},frames,description) {
  if (!description) throw Error('Native H.264 encoder did not supply an AVC configuration.');
  const file = box('ftyp',ascii('isom'),u32(512),ascii('isomiso2avc1mp41'));
  const count = frames.length;
  const times = join(zeros(8),u32(fps * 1000),u32(count * 1000));
  const movie = full('mvhd',0,times,u32(65536),u16(256),zeros(10),matrix,zeros(24),u32(2));
  const track = full('tkhd',7,zeros(8),u32(1),zeros(4),u32(count * 1000),zeros(16),matrix,u32(width*65536),u32(height*65536));
  const media = full('mdhd',0,times,u16(0x55c4),u16(0));
  const handler = full('hdlr',0,zeros(4),ascii('vide'),zeros(12),ascii('Garden\0'));
  const refs = box('dinf',full('dref',0,u32(1),full('url ',1)));
  const entry = box('avc1',zeros(6),u16(1),zeros(16),u16(width),u16(height),
    u32(72*65536),u32(72*65536),zeros(4),u16(1),zeros(32),u16(24),u16(65535),
    box('avcC',new Uint8Array(description)));
  const sync = frames.flatMap((f,i) => f.key ? [u32(i+1)] : []);
  // One contiguous mdat chunk in decode order. Baseline AVC has no B frames.
  const table = box('stbl',full('stsd',0,u32(1),entry),full('stts',0,u32(1),u32(count),u32(1000)),
    full('stss',0,u32(sync.length),...sync),full('stsc',0,u32(1),u32(1),u32(count),u32(1)),
    full('stsz',0,u32(0),u32(count),...frames.map(f => u32(f.data.length))),
    full('stco',0,u32(1),u32(file.length+8)));
  const info = box('minf',full('vmhd',1,zeros(8)),refs,table);
  const moov = box('moov',movie,box('trak',track,box('mdia',media,handler,info)));
  const size = frames.reduce((n,f) => n + f.data.length,8);
  return new Blob([file,u32(size),ascii('mdat'),...frames.map(f=>f.data),moov],{type:'video/mp4'});
}
