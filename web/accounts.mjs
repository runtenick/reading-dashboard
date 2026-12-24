// Keep the existing guest keys intact. A page keeps its original reader until
// reload so an old editor can never start saving to a newly selected account.
export function libraryStorage(device, readerId, activeReader) {
  function scoped(key) {
    if (activeReader() !== readerId) throw new Error('Account changed. Reload this tab.');
    return readerId ? 'reader.' + readerId + '.' + key : key;
  }
  // A single storage write replaces a pending transfer with the verified
  // library and revision. Until then the existing device keys stay in use.
  const connection = () => readerId ? JSON.parse(device.getItem(scoped('connection'))) : null;
  function saveConnection(value) {
    if (!readerId) throw new Error('Sign in first.');
    device.setItem(scoped('connection'), JSON.stringify(value));
  }
  function change(key, value) {
    const saved = connection();
    if (saved?.values) {
      if (value === null) delete saved.values[key];
      else saved.values[key] = value;
      saveConnection(saved);
    } else if (value === null) device.removeItem(scoped(key));
    else device.setItem(scoped(key), value);
  }
  return {
    connection, saveConnection,
    getItem(key) {
      const saved = connection();
      return saved?.values ? saved.values[key] ?? null : device.getItem(scoped(key));
    },
    setItem: change,
    removeItem: key => change(key, null)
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
