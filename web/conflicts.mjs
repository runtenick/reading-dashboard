import { REWARD_KEY } from './stack.mjs';
import { enqueue } from './outbox.mjs';
import { changes, libraryFromRows, same, snapshot, valuesFor } from './transfer.mjs';

function localLibrary(saved) {
  return snapshot({ getItem: key => saved.values[key] ?? null });
}

function localRows(library) {
  return new Map(changes(library).map(row => [row.id, row]));
}

function missing(id) {
  return { id, state: 'absent' };
}

function equal(a, b) {
  return a.book || b.book ? a.state === b.state && a.position === b.position && same(a.book, b.book) : true;
}

// A page and a percentage are two representations of one bookmark. Treat
// linked fields together and validate the result before combining edits.
function compare(base, device, account) {
  if (equal(device, account) || account.state === 'absent') return { merged: device };
  if (base && equal(account, base) && (account.book || account.revision === base.revision)) return { merged: device };
  if (base && equal(device, base)) return { merged: account };
  if (!base?.book || !device.book || !account.book) return { device, account };

  const left = structuredClone(device), right = structuredClone(account);
  const fields = new Set([base, device, account].flatMap(row => Object.keys(row.book)));
  function combine(keys) {
    const part = row => keys.map(key => row.book[key]);
    const source = same(part(base), part(device)) ? account : same(part(base), part(account)) ? device : null;
    for (const key of keys) {
      fields.delete(key);
      if (!source) continue;
      if (Object.hasOwn(source.book, key)) left.book[key] = right.book[key] = source.book[key];
      else {
        delete left.book[key];
        delete right.book[key];
      }
    }
    return source;
  }
  const shelf = combine(device.state === account.state ? ['currentPage', 'percent'] :
    ['currentPage', 'percent', 'endDate', 'active', 'mark', 'manual']);
  if (device.state !== account.state && shelf) {
    left.state = right.state = shelf.state;
    left.position = right.position = shelf.position;
  } else if (device.state === account.state && device.state === base.state) {
    if (base.position === device.position) left.position = account.position;
    if (base.position === account.position) right.position = device.position;
  }
  combine(['series', 'volume']);
  for (const key of fields) combine([key]);
  try {
    libraryFromRows([left], 0);
    libraryFromRows([right], 0);
  } catch {
    // For example, a shorter page count could invalidate a newer bookmark.
    return { device, account };
  }
  return equal(left, right) ? { merged: left } : { device: left, account: right };
}

function change(from, to) {
  if (!to.book) return { id: to.id, action: 'delete' };
  const action = from.state === 'deleted' ? 'restore' :
    from.book && from.state !== to.state ? 'resolve' : 'save';
  return { action, id: to.id, state: to.state, position: to.position, book: to.book };
}

// Recover the server side of a refused write from the first pre-edit copy
// plus subsequent server changes. Keep only disputed rows outside the queue.
export function reconcile(saved, delta, reader) {
  const local = localLibrary(saved);
  const device = localRows(local);
  const pending = saved.outbox ?? [];
  const bases = new Map();
  for (const batch of pending) {
    for (const row of saved.originals?.[batch.p_operation] ?? []) {
      if (!bases.has(row.id)) bases.set(row.id, row);
    }
  }
  const account = new Map(device);
  for (const row of bases.values()) account.set(row.id, row);
  const disputed = new Set();
  for (const row of saved.review?.rows ?? []) {
    disputed.add(row.id);
    bases.delete(row.id);
    account.set(row.id, row);
  }
  for (const row of saved.review?.bases ?? []) bases.set(row.id, row);
  const reset = saved.review?.reset || pending.some(batch => batch.p_milestone_cm === 0);
  for (const batch of pending) {
    for (const { id } of batch.p_changes) {
      if (!disputed.has(id) && !bases.has(id)) account.set(id, missing(id));
      disputed.add(id);
    }
  }
  for (const row of delta.rows) {
    account.set(row.id, row);
    if (!disputed.has(row.id) && !(reset && row.state === 'finished')) device.set(row.id, row);
  }

  const held = [], writes = [];
  const localReward = pending.reduce((cm, batch) => Math.max(cm, batch.p_milestone_cm ?? 0), 0);
  const milestone = reset ? local.milestone : Math.max(delta.milestone, localReward);
  for (const [id, remote] of account) {
    const here = device.get(id) ?? missing(id);
    if (reset && (remote.state === 'finished' || here.state === 'finished')) {
      held.push(remote);
      continue;
    }
    if (!disputed.has(id)) continue;
    const { merged } = compare(bases.get(id), here, remote);
    if (!merged) held.push(remote);
    else {
      device.set(id, merged);
      if (!equal(remote, merged)) writes.push(change(remote, merged));
    }
  }

  const library = libraryFromRows([...device.values()].filter(row => row.book), milestone);
  const values = same(local, library) ? saved.values : valuesFor(library);
  const next = { revision: delta.revision, sendEdits: true, outbox: [], values };
  if (held.length || reset) {
    next.review = { rows: held, bases: held.map(row => bases.get(row.id)).filter(Boolean),
      milestone: delta.milestone, reset };
  }
  const reward = milestone > delta.milestone && !reset ? milestone : null;
  if (writes.length || reward !== null) enqueue(reader, next, writes, reward, account);
  return next;
}

// A choice is one local commit, including the exact requests to retry.
// Another tab or a newer account revision invalidates the displayed choice.
export function reviewConflict(local) {
  const saved = local.connection();
  const review = saved.review;
  if (!review || saved.outbox?.length) return null;
  const device = localRows(localLibrary(saved));
  const before = new Map(review.rows.map(row => [row.id, row]));
  const reset = review.reset;
  const rows = reset ? review.rows.filter(row =>
    row.state === 'finished' || device.get(row.id)?.state === 'finished') : review.rows.slice(0, 1);
  const selected = new Set(rows.map(row => row.id));
  const plan = {
    device: [], account: [], reset,
    localMilestone: Number(saved.values[REWARD_KEY] ?? 0), milestone: review.milestone
  };
  for (const remote of rows) {
    const here = device.get(remote.id) ?? missing(remote.id);
    // New local books added after a reset survive either decision.
    const pair = reset ? { device: here, account: remote.state === 'absent' ? here : remote } :
      compare(review.bases.find(row => row.id === remote.id), here, remote);
    plan.device.push(pair.device ?? here);
    plan.account.push(pair.account ?? remote);
  }
  plan.choose = side => {
    if (!['device', 'account'].includes(side) || !same(saved, local.connection())) {
      throw new Error('The library changed. Review the latest copies.');
    }
    const next = structuredClone(saved);
    const writes = [], additions = [];
    const clearing = reset && side === 'device';
    for (const row of plan[side]) {
      const original = before.get(row.id);
      device.set(row.id, row);
      if (clearing && row.state === 'finished') {
        // A book added locally after the reset belongs in the next batch.
        if (original.book) writes.push(change(original, missing(row.id)));
        const source = original.book ? { id: row.id, state: 'deleted' } : original;
        before.set(row.id, source);
        additions.push(change(source, row));
      } else if (!equal(original, row)) writes.push(change(original, row));
    }
    const milestone = clearing ? plan.localMilestone : Math.max(plan.localMilestone, review.milestone);
    next.values = valuesFor(libraryFromRows([...device.values()].filter(row => row.book), milestone));
    next.review.rows = review.rows.filter(row => !selected.has(row.id));
    next.review.bases = review.bases.filter(row => !selected.has(row.id));
    next.review.reset = false;
    if (!next.review.rows.length) delete next.review;
    const reward = clearing ? 0 : milestone > review.milestone ? milestone : null;
    if (writes.length || reward !== null) {
      enqueue(local.readerId, next, writes, reward, new Map(rows.map(row => [row.id, row])));
    }
    if (additions.length || (clearing && milestone)) enqueue(local.readerId, next, additions, milestone || null, before);
    local.saveConnection(next);
  };
  return plan;
}
