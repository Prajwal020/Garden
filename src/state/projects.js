import { ProjectError, migrateConfig } from './config.js';

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('garden-projects', 1);
    let blocked = false;
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore('projects', { keyPath: 'id', autoIncrement: true });
      store.createIndex('edition', 'edition');
    };
    request.onblocked = () => {
      blocked = true;
      reject(new ProjectError('Close other Garden tabs and try again.'));
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      if (blocked) request.result.close();
      else resolve(request.result);
    };
  });
}

// A successful request can still be rolled back (for example when storage is full).
// Report success only after the transaction commits.
async function transaction(mode, run) {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('projects', mode);
      const store = tx.objectStore('projects');
      tx.onabort = () => reject(tx.error);
      let result;
      // Follow-up writes must be issued while the read transaction is active.
      function request(req, next) {
        req.onsuccess = () => {
          try {
            if (next) next(req.result);
            else result = req.result;
          } catch (error) {
            reject(error);
            tx.abort();
          }
        };
      }
      run(store, request);
      tx.oncomplete = () => resolve(result);
    });
  } finally {
    db.close();
  }
}

export function projectMessage(error) {
  if (error instanceof ProjectError) return error.message;
  if (error?.name === 'QuotaExceededError') {
    return 'Browser storage is full. Export JSON before clearing space.';
  }
  return 'Browser storage is unavailable. Check private browsing or site settings. You can still export JSON.';
}

export function projectLibrary(theme) {
  const recent = async () => {
    const rows = await transaction('readonly', (store, request) => request(store.index('edition').getAll(theme.id)));
    return rows.sort((a, b) => b.updated - a.updated || b.id - a.id);
  };
  const checked = row => {
    if (!row || row.edition !== theme.id) throw new ProjectError('Project no longer available.');
    if (typeof row.name !== 'string') throw new ProjectError('This project has a damaged name.');
    return { ...row, config: migrateConfig(row.config, theme) };
  };
  const load = async id => {
    return checked(await transaction('readonly', (store, request) => request(store.get(id))));
  };
  const save = ({ id, name, config, thumbnail, draft = false }) => {
    const row = { name, config, thumbnail, draft, edition: theme.id, updated: Date.now() };
    return transaction('readwrite', (store, request) => {
      if (id === undefined) return request(store.put(row));
      request(store.get(id), previous => {
        // Another tab may have promoted this draft to a named snapshot.
        // Never overwrite that snapshot or resurrect a deleted record.
        if (previous?.draft && previous.edition === theme.id) row.id = id;
        request(store.put(row));
      });
    });
  };
  return {
    recent, load, save,
    rename(id, name) {
      return transaction('readwrite', (store, request) => {
        request(store.get(id), row => request(store.put({
          ...checked(row), name, draft: false, updated: Date.now()
        })));
      });
    },
    async duplicate(id) {
      const { name, config, thumbnail } = await load(id);
      return save({ name: name.slice(0, 55) + ' copy', config, thumbnail });
    },
    remove: id => transaction('readwrite', (store, request) => request(store.delete(id)))
  };
}
