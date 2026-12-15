import { defaultConfig, MAX_FILE_BYTES, parseProject, ProjectError } from '../state/config.js';
import { projectLibrary, projectMessage } from '../state/projects.js';
import { downloadBlob } from '../export/zip.js';

function button(label, action) {
  const el = document.createElement('button');
  el.type = 'button';
  el.textContent = label;
  el.addEventListener('click', action);
  return el;
}

export function mountProjects(engine) {
  const library = projectLibrary(engine.theme);
  const dialog = document.createElement('dialog');
  dialog.className = 'projects';
  dialog.setAttribute('aria-labelledby', 'projects-title');
  dialog.innerHTML = `
    <header>
      <h2 id="projects-title">Projects</h2>
      <button data-action="close" aria-label="Close projects" autofocus>×</button>
    </header>
    <div class="project-tools">
      <button data-action="undo" title="Ctrl or Cmd + Z">Undo</button>
      <button data-action="redo" title="Ctrl or Cmd + Shift + Z">Redo</button>
      <button data-action="reset">Reset to defaults</button>
    </div>
    <label class="project-style">Botanical style
      <select id="garden-version">
        <option value="1">V1 · Original</option>
        <option value="2">V2 · Default</option>
      </select>
    </label>
    <label class="project-style">Preview quality
      <select id="garden-quality">
        <option value="auto">Auto</option>
        <option value="low">Low</option>
        <option value="balanced">Balanced</option>
        <option value="high">High</option>
        <option value="ultra">Ultra</option>
      </select>
    </label>
    <form>
      <label for="project-name">Save a snapshot</label>
      <div class="project-tools">
        <input id="project-name" placeholder="Project name" maxlength="60" required>
        <button class="primary">Save project</button>
      </div>
    </form>
    <div class="project-tools">
      <button data-action="export">Export JSON</button>
      <button data-action="import">Import JSON</button>
      <button data-action="output">Export &amp; share</button>
      <input type="file" accept=".json,application/json" aria-label="Import project file" hidden>
    </div>
    <button data-action="offline" hidden>Save gardens offline</button>
    <p role="status" aria-live="polite"></p>
    <h3>Recent projects</h3>
    <p>Saved in this browser for this edition. Edits autosave as a separate draft.</p>
    <ul></ul>
    ${engine.theme.id === 'type-garden' ? '<p>Remake of <a href="https://type-garden.vercel.app/" target="_blank" rel="noopener">Type Garden by Akshat Agarwal</a>.</p>' : ''}`;
  const toast = document.createElement('div');
  toast.className = 'project-notice';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  document.body.append(dialog, toast);
  const find = selector => dialog.querySelector(selector);
  const action = name => find('[data-action="' + name + '"]');
  const list = find('ul');
  const file = find('[type=file]');
  const status = find('[role=status]');
  const nameInput = find('#project-name');
  const version = find('#garden-version');
  const quality = find('#garden-quality');
  quality.onchange = () => engine.setQuality(quality.value);
  version.onchange = () => {
    engine.upd({ genVersion: Number(version.value) });
    close();
  };
  const seasons = engine.theme.seasons;
  if (seasons) {
    const label = document.createElement('label');
    label.className = 'project-style';
    label.textContent = 'Season';
    const select = document.createElement('select');
    select.id = 'garden-season';
    for (const [key, {label}] of Object.entries(seasons)) select.add(new Option(label, key));
    select.onchange = () => engine.upd({ season: select.value, palette: seasons[select.value].palette });
    label.append(select);
    find('form').before(label);
  }
  let noticeTimer;
  let draftId;
  let timer;
  let queue = Promise.resolve();

  function notify(message) {
    status.textContent = message;
    if (!dialog.open) {
      clearTimeout(noticeTimer);
      toast.textContent = message;
      noticeTimer = setTimeout(() => { toast.textContent = ''; }, 5000);
    }
  }

  // Serialize autosave and explicit operations, including their list refreshes.
  function run(task) {
    queue = queue.then(task).catch(error => notify(projectMessage(error)));
    return queue;
  }

  function update() {
    version.value = engine.state.genVersion;
    quality.value = engine.quality.mode;
    if (seasons) find('#garden-season').value = engine.state.season;
    action('undo').disabled = !engine.history.past.length;
    action('redo').disabled = !engine.history.future.length;
  }

  function snapshot() {
    return { config: engine.state, thumbnail: engine.thumbnail() };
  }

  function flush(refreshList = true) {
    if (!timer) return;
    clearTimeout(timer);
    timer = null;
    let current;
    try {
      current = snapshot();
    } catch {
      notify('Could not create the preview. Export JSON to keep your work.');
      return;
    }
    run(async () => {
      const c = current.config;
      const words = (c.mode === 'type' ? c.liveText : c.text).trim().slice(0, 36);
      draftId = await library.save({
        ...current, id: draftId, draft: true, name: words ? 'Draft · ' + words : 'Untitled draft'
      });
      if (refreshList && dialog.open) await refresh();
    });
  }

  function changed() {
    clearTimeout(timer);
    timer = setTimeout(flush, 900);
  }

  function close() {
    dialog.close();
    engine.inputCtrl.refocus();
  }

  function restore(config, message, id) {
    clearTimeout(timer);
    timer = null;
    draftId = id;
    engine.restore(config);
    close();
    notify(message);
  }

  function nameOf(input) {
    const name = input.value.trim();
    if (!name) throw new ProjectError('Enter a project name.');
    return name;
  }

  // Replace only the selected row while confirming, so names remain plain text.
  function editRow(row, record, deleting) {
    const form = document.createElement('form');
    const label = document.createElement('label');
    label.textContent = deleting ? 'Delete “' + record.name + '”? This cannot be undone.' : 'New project name';
    const input = document.createElement('input');
    if (!deleting) {
      input.value = record.name;
      input.maxLength = 60;
      input.required = true;
      label.append(input);
    }
    const controls = document.createElement('div');
    controls.className = 'project-tools';
    const confirm = document.createElement('button');
    confirm.textContent = deleting ? 'Confirm delete' : 'Save name';
    confirm.className = deleting ? 'danger' : 'primary';
    controls.append(confirm, button('Cancel', () => row.replaceWith(projectRow(record))));
    form.append(label, controls);
    form.onsubmit = e => {
      e.preventDefault();
      run(async () => {
        if (deleting) await library.remove(record.id);
        else await library.rename(record.id, nameOf(input));
        if (record.id === draftId) draftId = undefined;
        notify(deleting ? 'Project deleted.' : 'Project renamed.');
        await refresh();
      });
    };
    row.replaceChildren(form);
    if (deleting) controls.lastChild.focus();
    else input.select();
  }

  function projectRow(record) {
    const row = document.createElement('li');
    const image = document.createElement('img');
    image.alt = '';
    if (typeof record.thumbnail === 'string' && record.thumbnail.startsWith('data:image/png;base64,')) {
      image.src = record.thumbnail;
    }
    const details = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = typeof record.name === 'string' ? record.name : 'Unreadable project';
    const date = document.createElement('small');
    date.textContent = new Date(record.updated).toLocaleString();
    const buttons = document.createElement('div');
    buttons.className = 'project-tools';
    buttons.append(
      button('Open', () => {
        flush();
        run(async () => {
          const saved = await library.load(record.id);
          restore(saved.config, 'Project opened.', saved.draft ? saved.id : undefined);
        });
      }),
      button('Rename', () => editRow(row, record, false)),
      button('Duplicate', () => run(async () => {
        await library.duplicate(record.id);
        notify('Project duplicated.');
        await refresh();
      })),
      button('Delete', () => editRow(row, record, true))
    );
    details.append(title, date, buttons);
    row.append(image, details);
    return row;
  }

  async function refresh() {
    const records = await library.recent();
    list.replaceChildren(...records.map(projectRow));
    if (!records.length) list.textContent = 'No projects yet.';
  }

  engine.shell.els.projects.onclick = () => {
    toast.textContent = '';
    status.textContent = '';
    nameInput.value = '';
    update();
    dialog.showModal();
    flush(false);
    run(refresh);
  };
  const offline = action('offline');
  offline.hidden = location.protocol === 'file:' || !('serviceWorker' in navigator && 'caches' in window);
  offline.onclick = async () => {
    offline.disabled = true;
    notify('Saving the gallery, editions and fonts…');
    try {
      const root = new URL('./',location.href);
      const response = await fetch('./offline.json',{ cache:'reload' });
      if (!response.ok) throw Error('No asset list');
      const files = await response.json();
      const cache = await caches.open('garden-offline-' + root.href);
      await cache.addAll(files.map(path => new Request(new URL(path,root),{cache:'reload'})));
      await navigator.serviceWorker.register('./sw.js');
      await navigator.serviceWorker.ready;
      offline.textContent = 'Refresh offline copy';
      notify('Gardens saved for offline use in this browser.');
    } catch {
      notify('Could not save gardens offline. Check your connection and browser storage.');
    } finally { offline.disabled = false; }
  };
  action('close').onclick = close;
  dialog.oncancel = e => {
    e.preventDefault();
    close();
  };
  action('undo').onclick = () => engine.undo();
  action('redo').onclick = () => engine.undo(true);
  action('reset').onclick = () => {
    flush();
    run(() => restore(defaultConfig(engine.theme), 'Defaults restored. You can undo this change.'));
  };
  find('form').onsubmit = e => {
    e.preventDefault();
    run(async () => {
      const name = nameOf(nameInput);
      const current = snapshot();
      await library.save({ ...current, name, id: draftId });
      draftId = undefined;
      if (current.config === engine.state) {
        clearTimeout(timer);
        timer = null;
      }
      nameInput.value = '';
      notify('Project saved.');
      await refresh();
    });
  };
  action('export').onclick = () => {
    const json = JSON.stringify(engine.state, null, 2);
    downloadBlob(new Blob([json], { type: 'application/json' }), engine.theme.id + '.garden.json');
    notify('Project JSON exported.');
  };
  action('output').onclick = () => engine.output.open();
  action('import').onclick = () => file.click();
  file.onchange = () => {
    const selected = file.files[0];
    file.value = '';
    if (!selected) return;
    flush();
    run(async () => {
      if (selected.size > MAX_FILE_BYTES) throw new ProjectError('Choose a project file of 64 KB or less.');
      let source;
      try {
        source = await selected.text();
      } catch {
        throw new ProjectError('Could not read the selected file.');
      }
      restore(parseProject(source, engine.theme), 'Project imported.');
      changed();
    });
  };

  const shortcut = e => {
    if (engine.presenting || document.querySelector('.output[open]')) return;
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.isComposing || engine.ui.busy) return;
    if (dialog.open && e.target.closest?.('input')) return;
    const key = e.key.toLowerCase();
    if (key !== 'z' && key !== 'y') return;
    e.preventDefault();
    engine.undo(key === 'y' || e.shiftKey);
  };
  const hide = () => { if (document.hidden) flush(); };
  window.addEventListener('keydown', shortcut);
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', hide);
  return {
    dialog, notify, update, changed,
    destroy() {
      flush();
      clearTimeout(noticeTimer);
      window.removeEventListener('keydown', shortcut);
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', hide);
      dialog.remove();
      toast.remove();
    }
  };
}
