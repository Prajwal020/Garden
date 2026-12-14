// Only explicitly opted-in tabs share pointer positions and planted blooms.
export function connectLocalTabs(root, channel, plant) {
  if (!new URLSearchParams(location.search).has('tglocal') || !window.BroadcastChannel) return;
  const bc = new BroadcastChannel(channel);
  const id = crypto.getRandomValues(new Uint32Array(2)).join('-');
  const names = ['iris', 'fern', 'poppy', 'tulip', 'violet', 'clover', 'daisy', 'lilac'];
  const colors = ['#FF8A00', '#E63CFF', '#7FD18B', '#9FB4FF', '#FFB7C5', '#FFE2B8', '#2FB8A6', '#FFD23F'];
  const n = names[parseInt(id, 10) % names.length];
  const c = colors[parseInt(id.split('-')[1], 10) % colors.length];
  const peers = new Map();
  const layer = document.createElement('div');
  layer.dataset.tg = 'peers';
  root.append(layer);
  const count = document.createElement('span');
  root.querySelector('[data-tg="hints"]').append(count);
  const send = (k, payload) => bc.postMessage({ k, id, n, c, payload });
  const remove = key => {
    peers.get(key)?.el.remove();
    peers.delete(key);
    count.textContent = peers.size ? (peers.size + 1) + ' gardeners here' : '';
  };
  const beat = () => {
    for (const [key, p] of peers) if (Date.now() - p.seen > 3500) remove(key);
    send('hello');
  };
  bc.onmessage = ({ data }) => {
    const key = data?.id ?? data?.payload?.i;
    if (typeof key !== 'string' || key === id) return;
    if (data.k === 'bye') return remove(key);
    if (data.k === 'r') return plant(data.payload);
    if (!peers.has(key)) {
      if (peers.size >= 40) return;
      const el = document.createElement('div');
      el.className = 'tg-peer';
      el.hidden = true;
      el.textContent = '➤ ' + (data.n || 'visitor');
      el.style.background = data.c || '#FFB7C5';
      layer.append(el);
      peers.set(key, { el });
      count.textContent = (peers.size + 1) + ' gardeners here';
      send('hello');
    }
    const peer = peers.get(key);
    peer.seen = Date.now();
    if (data.k !== 'p') return;
    const { x, y, h } = data.payload;
    peer.el.hidden = !!h || !Number.isFinite(x) || !Number.isFinite(y);
    if (!peer.el.hidden) {
      peer.x = x;
      peer.y = y;
      peer.el.style.left = x * 100 + '%';
      peer.el.style.top = y * 100 + '%';
    }
  };
  beat();
  const timer = setInterval(beat, 1000);
  return {
    layer,
    plant: point => send('r', point),
    pointer: (x, y) => send('p', x == null ? { i: id, h: 1 } : { i: id, x, y }),
    nearest(x, y, pointer) {
      let best = pointer;
      let distance = best ? Math.hypot(best[0] - x, best[1] - y) : Infinity;
      for (const p of peers.values()) {
        if (p.el.hidden) continue;
        const px = p.x * root.clientWidth;
        const py = p.y * root.clientHeight;
        const d = Math.hypot(px - x, py - y);
        if (d < distance) {
          best = [px, py];
          distance = d;
        }
      }
      return best;
    },
    close() {
      clearInterval(timer);
      send('bye');
      bc.close();
      layer.remove();
      count.remove();
    }
  };
}
