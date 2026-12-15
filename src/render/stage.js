// A fixed-size page is composed in output pixels. Fit it uniformly inside
// the portion of the viewport left by the editor. Never resize its geometry.
export function beginPage(app) {
  const {g, W, H, scene, editor, rootEl} = app;
  const full = app.presenting || rootEl.classList.contains('focused');
  let x = 0, y = 0, w = W, h = H;
  if (!full) {
    if (editor.visible && editor.compact.matches) {
      const panel = editor.bounds();
      if (panel.left > 40) w = panel.left;
      else h = panel.top - rootEl.getBoundingClientRect().top;
    } else {
      if (editor.visible) { x = editor.bounds().right; w -= x; }
      y = 68;
      h -= W < 640 ? 158 : 144;
    }
    const pad = Math.min(22, Math.max(4, Math.min(w,h)*.04));
    x += pad; y += pad;
    w -= pad*2; h -= pad*2;
  }
  const scale = Math.max(.001,Math.min(w/scene.width,h/scene.height));
  g.fillStyle = '#0b0e0e';
  g.fillRect(0,0,W,H);
  g.translate(x+(w-scene.width*scale)/2,y+(h-scene.height*scale)/2);
  g.scale(scale,scale);
  g.beginPath();
  g.rect(0,0,scene.width,scene.height);
  g.clip();
}

// Guides belong exclusively to the editor viewport, never the artwork backend.
export function drawGuide(g, {width, height}, guide) {
  if (guide === 'none') return;
  const unit = Math.min(width,height)/400;
  const clock = guide === 'clock';
  const w = clock ? width : width*.18, h = clock ? height*.27 : height;
  g.fillStyle = 'rgba(8,18,24,.52)';
  g.fillRect(0,0,w,h);
  g.lineWidth = 1.8*unit;
  g.strokeStyle = '#edf4f2';
  g.setLineDash([6*unit,6*unit]);
  g.beginPath();
  g.moveTo(clock ? 0 : w,clock ? h : 0);
  g.lineTo(w,h);
  g.stroke();
  g.setLineDash([]);
  g.translate(w/2,h/2);
  if (!clock) g.rotate(-Math.PI/2);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold ' + 15*unit + 'px monospace';
  g.fillStyle = '#ffffff';
  g.fillText(clock ? 'LOCK SCREEN CLOCK' : 'DESKTOP ICONS',0,0);
}
