import { queueEdit } from './outbox.mjs';

// Keep the existing guest keys intact. A page keeps its original reader until
// reload so an old editor can never start saving to a newly selected account.
export function libraryStorage(device, readerId, activeReader, onEdit) {
  function scoped(key) {
    if (activeReader() !== readerId) throw new Error('Account changed. Reload this tab.');
    return readerId ? 'reader.' + readerId + '.' + key : key;
  }
  // A single storage write replaces a pending transfer with the verified
  // library and revision. Until then the existing device keys stay in use.
  const stored = () => readerId ? device.getItem(scoped('connection')) : null;
  const connection = () => JSON.parse(stored());
  function saveConnection(value) {
    if (!readerId) throw new Error('Sign in first.');
    device.setItem(scoped('connection'), JSON.stringify(value));
  }
  const separate = {
    getItem: key => device.getItem(scoped(key)),
    setItem: (key, value) => device.setItem(scoped(key), value),
    removeItem: key => device.removeItem(scoped(key))
  };
  function transaction(action, apply) {
    const original = stored();
    const saved = JSON.parse(original);
    if (!saved?.values) return apply(separate);
    const values = { ...saved.values };
    const draft = {
      values,
      getItem: key => values[key] ?? null,
      setItem: (key, value) => { values[key] = String(value); },
      removeItem: key => { delete values[key]; }
    };
    const result = apply(draft);
    queueEdit(readerId, saved, draft, action);
    if (stored() !== original) throw new Error('The saved library changed.');
    saveConnection(saved);
    if (onEdit) queueMicrotask(onEdit);
    return result;
  }
  return {
    readerId, connection, saveConnection, transaction,
    getItem(key) {
      const saved = connection();
      return saved?.values ? saved.values[key] ?? null : device.getItem(scoped(key));
    },
    setItem: (key, value) => transaction('save', store => store.setItem(key, value)),
    removeItem: key => transaction('remove', store => store.removeItem(key))
  };
}

export function currentReader(session, now = Date.now() / 1000) {
  const user = session?.user;
  if (!session?.access_token || !Number.isFinite(session.expires_at) || session.expires_at <= now ||
      !user || user.is_anonymous || typeof user.id !== 'string' || !user.id || !user.email) return null;
  return user;
}

export function sessionStorageFor(device, sessionKey) {
  return {
    getItem: key => device.getItem(key),
    removeItem: key => device.removeItem(key),
    setItem(key, value) {
      if (key === sessionKey) {
        const session = JSON.parse(value);
        delete session.provider_token;
        delete session.provider_refresh_token;
        value = JSON.stringify(session);
      }
      device.setItem(key, value);
    }
  };
}
