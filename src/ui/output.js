import { creation, isLetter, pageSize } from '../state/creative.js';
import { encodeHash, decodeHash } from '../share/codec.js';
import { renderFile, motionFormats, projectFile } from '../export/output.js';
import { videoConfig } from '../export/video.js';
import { downloadBlob } from '../export/zip.js';

const types = {
  png: 'PNG', alpha: 'Transparent PNG', jpeg: 'JPEG', svg: 'SVG',
  zip: 'PNG frames (.zip)', json: 'Project JSON', webm: 'WebM', mp4: 'MP4'
};
const ext = { alpha:'png', json:'garden.json', jpeg:'jpg' };
const options = Object.entries(types).map(([key,label]) => `<option value="${key}">${label}</option>`).join('');
const markup = `
  <header><h2 id="output-title">Export &amp; share</h2><button type="button" aria-label="Close export" data-out="close">×</button></header>
  <form>
    <fieldset>
      <label>Format<select name="format">${options}</select></label>
      <div class="dimensions">
        <div class="output-pair">
          <label>Aspect<select name="aspect">
            <option value="original">Original</option><option>1:1</option><option>16:9</option>
            <option>9:16</option><option>4:5</option><option>3:2</option><option value="custom">Custom</option>
          </select></label>
          <label>Resolution<select name="resolution">
            <option value="original">Original</option><option value="720">720 px</option><option value="1080">1080 px</option>
            <option value="1920">1920 px</option><option value="3840">3840 px</option><option value="custom">Custom</option>
          </select></label>
        </div>
        <div class="output-pair">
          <label>Width (px)<input name="width" type="number" min="16" max="4096" required></label>
          <label>Height (px)<input name="height" type="number" min="16" max="4096" required></label>
        </div>
        <label class="quality">Quality (%)<input name="quality" type="number" value="90" min="1" max="100" required></label>
        <div class="output-pair animation">
          <label>Duration (s)<input name="duration" type="number" min="0.5" max="30" step="0.5" value="8" required></label>
          <label>Frame rate<select name="fps"><option>12</option><option>24</option><option selected>30</option><option>60</option></select></label>
        </div>
      </div>
      <p class="limitations"></p>
      <button class="primary" type="submit">Download</button>
    </fieldset>
    <progress max="1" value="0" hidden aria-label="Export progress"></progress>
    <button type="button" data-out="cancel" hidden>Cancel export</button>
  </form>
  <div class="sharing">
    <label><input type="checkbox" name="view"> Read-only presentation</label>
    <div class="project-tools"><button data-out="copy">Copy link</button><button data-out="share">Share</button></div>
    <input aria-label="Garden link" readonly hidden>
  </div>
  <p role="status" aria-live="polite"></p>`;

export function mountOutput(app) {
  const dialog = document.createElement('dialog');
  dialog.className = 'projects output';
  dialog.setAttribute('aria-labelledby','output-title');
  dialog.innerHTML = markup;
  document.body.append(dialog);
  const q = s => dialog.querySelector(s);
  const btn = id => q('[data-out="' + id + '"]');
  const fields = q('form').elements;
  const status = message => { q('[role=status]').textContent = message; };
  const options = () => Object.fromEntries(['format','width','height','fps','quality','duration'].map(key =>
    [key,key === 'format' ? fields[key].value : Number(fields[key].value)]));
  const progress = q('progress');
  const shareLink = q('input[readonly]');
  const view = q('[name=view]');
  const fileName = format => (app.state.mode === 'poster' && format !== 'json' ? app.fname() : app.theme.id)
    + (format === 'alpha' ? '-transparent' : '') + '.' + (ext[format] || format);
  let original, controller, revision = 0;

  function update() {
    const { format } = options();
    const video = format === 'mp4' || format === 'webm';
    q('.dimensions').hidden = format === 'json';
    q('.quality').hidden = !video && format !== 'jpeg';
    q('.animation').hidden = !motionFormats.includes(format);
    for (const input of q('.dimensions').querySelectorAll('input,select')) input.disabled = !!input.closest('[hidden]');
    const notes = [];
    if (format === 'svg') notes.push('Font embedded online. Some editors substitute it. Gradient, grain and lighting use a raster background. Interactive effects are omitted.');
    if (format !== 'json' && app.state.mode === 'poster') notes.push('Poster artwork stays square and centred.');
    if (format === 'json') notes.push('Includes the seed and settings. No thumbnails or undo history.');
    if (format === 'alpha') notes.push('All background layers are removed.');
    if (motionFormats.includes(format)) notes.push('Silent, fixed frame rate. Up to 192 MB.');
    else if (creation(app.state) === 'art') notes.push('Complete artwork. Screen guides are excluded.');
    else if (isLetter(app.state) && format !== 'json') notes.push('Stills show the complete message.');
    else if (format !== 'json' && app.state.mode === 'type') notes.push('Uses the Studio playhead or the settled garden.');
    if (format !== 'json') notes.push('Video needs a supported encoder and even dimensions.');
    q('.limitations').textContent = notes.join(' ');
  }
  async function detect() {
    const id = ++revision;
    const settings = options();
    const kinds = ['webm','mp4'];
    const available = await Promise.all(kinds.map(k => videoConfig(k,settings)));
    if (id !== revision) return;
    kinds.forEach((k,i) => {
      const opt = fields.format.querySelector('[value=' + k + ']');
      opt.hidden = opt.disabled = !available[i];
      if (!available[i] && fields.format.value === k) {
        fields.format.value = 'zip';
        status('Video unavailable for these settings. PNG frames selected.');
      }
    });
    update();
  }
  function dimensions() {
    const aspect = fields.aspect.value;
    const size = fields.resolution.value;
    if (aspect === 'custom' || size === 'custom') return;
    const [w,h] = aspect === 'original' ? original : aspect.split(':').map(Number);
    const edge = size === 'original' ? Math.max(...original) : Number(size);
    const side = v => Math.max(16,2*Math.round(edge*v/Math.max(w,h)/2));
    fields.width.value = side(w);
    fields.height.value = side(h);
    detect();
  }
  fields.aspect.onchange = () => {
    if (fields.resolution.value === 'custom') fields.resolution.value = 'original';
    dimensions();
  };
  fields.resolution.onchange = () => {
    if (fields.aspect.value === 'custom') fields.aspect.value = 'original';
    dimensions();
  };
  fields.width.oninput = fields.height.oninput = () => {
    fields.aspect.value = fields.resolution.value = 'custom';
    detect();
  };
  fields.fps.onchange = fields.quality.onchange = detect;
  fields.format.onchange = update;
  function open(format = 'png') {
    if (controller) return;
    status('');
    shareLink.hidden = true;
    const poster = app.state.mode === 'poster';
    view.checked = creation(app.state) !== 'garden';
    original = poster ? [1080,1080] : pageSize(app.state) || [app.W,app.H];
    fields.width.value = original[0];
    fields.height.value = original[1];
    fields.aspect.value = fields.resolution.value = 'original';
    fields.format.value = format;
    fields.duration.value = poster ? app.preset().T / 1000 : app.state.design?.duration ?? 8;
    for (const k of ['webm','mp4']) {
      const opt = fields.format.querySelector('[value=' + k + ']');
      opt.hidden = opt.disabled = true;
    }
    q('.sharing').hidden = location.protocol === 'file:';
    if (q('.sharing').hidden) status('Use project JSON to share a garden opened from disk.');
    update();
    detect();
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  function busy(active) {
    q('fieldset').disabled = active;
    btn('cancel').hidden = progress.hidden = !active;
    btn('close').disabled = active;
    if (active) btn('cancel').focus();
    btn('copy').disabled = btn('share').disabled = active;
    app.setUI({ busy: active });
  }
  async function save(quick = false) {
    if (controller) return;
    const settings = options();
    const filename = fileName(settings.format);
    controller = new AbortController();
    const { signal } = controller;
    busy(true);
    progress.value = 0;
    status('Preparing file…');
    try {
      const file = await renderFile(app,settings,signal, fraction => {
        progress.value = fraction;
        status('Rendering ' + Math.round(100*fraction) + '%');
      });
      signal.throwIfAborted();
      downloadBlob(file,filename);
      status('Download ready · ' + filename);
      if (quick) {
        dialog.close();
        app.projects.notify('Download ready · ' + filename);
      }
    } catch (error) {
      status(signal.aborted ? 'Export cancelled.' : error.message);
    } finally {
      controller = null;
      busy(false);
    }
  }
  q('form').onsubmit = e => { e.preventDefault(); save(); };
  btn('cancel').onclick = () => controller?.abort();
  btn('close').onclick = () => dialog.close();
  dialog.oncancel = e => { if (controller) { e.preventDefault(); controller.abort(); } };

  async function share(native) {
    const config = app.state;
    shareLink.hidden = true;
    try {
      const hash = await encodeHash(config,view.checked);
      if (!hash) {
        downloadBlob(projectFile(config), fileName('json'));
        status('Too large for a link. Downloaded the project file instead.');
        return;
      }
      const url = location.origin + location.pathname + hash;
      if (native && navigator.share) {
        try {
          await navigator.share({ title: app.theme.title, url });
          status('Shared.');
          return;
        } catch (error) {
          if (error.name === 'AbortError') { status('Sharing cancelled.'); return; }
        }
      }
      try {
        await navigator.clipboard.writeText(url);
        status('Link copied.');
      } catch {
        shareLink.value = url;
        shareLink.hidden = false;
        shareLink.select();
        status('Copy the selected link.');
      }
    } catch (error) { status(error.message); }
  }
  view.onchange = () => { shareLink.hidden = true; status(''); };
  btn('copy').onclick = () => share(false);
  btn('share').onclick = () => share(true);

  // Presentation content is inert. A separate full-page button works with
  // taps, mouse, Enter and Space without reopening the keyboard or editor.
  const replay = document.createElement('button');
  replay.className = 'recipient-replay';
  replay.hidden = true;
  replay.onclick = () => app.replay();
  document.body.append(replay);
  const description = document.createElement('span');
  description.className = 'presentation-description';
  description.setAttribute('role','img');
  description.hidden = true;
  document.body.append(description);
  let returnHash = null;
  async function preview() {
    const hash = await encodeHash(app.state,true);
    if (!hash) {
      downloadBlob(projectFile(app.state), fileName('json'));
      return false;
    }
    returnHash = location.hash;
    location.hash = hash;
    return true;
  }
  const escapePreview = e => {
    if (e.key === 'Escape' && returnHash !== null && app.presenting) history.back();
  };
  window.addEventListener('keydown',escapePreview);
  let revisionHash = 0;
  async function load() {
    const id = ++revisionHash;
    const hash = location.hash;
    if (hash && !/^#(view|c=)/.test(hash) && !app.presenting) return;
    try {
      // Returning to an editable link must keep changes made since it loaded.
      const returning = hash === returnHash;
      const { config, view } = !returning && /^#(view|c=)/.test(hash) ? await decodeHash(hash,app.theme) : {};
      if (id !== revisionHash) return;
      app.presenting = false;
      if (config) app.restore(config);
      app.presenting = !!view;
      app.rootEl.classList.toggle('presenting', !!view);
      app.rootEl.inert = !!view;
      description.hidden = !view;
      description.setAttribute('aria-label', (app.state.mode === 'poster' ? app.pcv : app.cv).getAttribute('aria-label'));
      if (view) {
        document.querySelectorAll('dialog[open]').forEach(d => d.close());
        app.rootEl.classList.remove('editing');
        document.activeElement?.blur();
      }
      replay.hidden = !(view && isLetter(app.state));
      if (!replay.hidden) {
        replay.setAttribute('aria-label',app.state.liveText + '. Replay message');
        replay.focus({preventScroll:true});
      }
      if (creation(app.state) === 'art') app.seek(app.state.design.duration * 1000);
      else if (isLetter(app.state)) app.replay();
      else if (config?.design && config.mode === 'type') app.seek(0,true);
      if (returning) {
        returnHash = null;
        app.editor.open();
      }
      if (config) app.frame();
      app.loop.invalidate();
    } catch (error) { app.projects.notify(error.message); }
  }
  window.addEventListener('hashchange',load);
  load();
  return {
    open, preview,
    quick(format) { if (!controller) { open(format); save(true); } },
    destroy() {
      controller?.abort();
      window.removeEventListener('hashchange',load);
      window.removeEventListener('keydown',escapePreview);
      description.remove();
      replay.remove();
      dialog.remove();
    }
  };
}
