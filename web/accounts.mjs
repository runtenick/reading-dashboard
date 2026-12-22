// Keep the existing guest keys intact. A page keeps its original reader until
// reload so an old editor can never start saving to a newly selected account.
export function libraryStorage(device, readerId, activeReader) {
  function scoped(key) {
    if (activeReader() !== readerId) throw new Error('Account changed. Reload this tab.');
    return readerId ? 'reader.' + readerId + '.' + key : key;
  }
  return {
    getItem: key => device.getItem(scoped(key)),
    setItem: (key, value) => device.setItem(scoped(key), value),
    removeItem: key => device.removeItem(scoped(key))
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
