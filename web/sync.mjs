import { sendPending } from './outbox.mjs';
import { changes, libraryFromRows, readChanges, same, snapshot, valuesFor } from './transfer.mjs';

// Pending requests describe the device's version, including deletes. Keep
// overlapping server rows separately so neither side wins by arriving last.
function merge(saved, delta) {
  const local = snapshot({ getItem: key => saved.values[key] ?? null });
  const copies = new Map(changes(local).map(row => [row.id, row]));
  const pending = saved.outbox ?? [];
  const edits = new Set(pending.flatMap(batch => batch.p_changes.map(change => change.id)));
  const reset = pending.some(batch => batch.p_milestone_cm === 0);
  const review = new Map(saved.review?.rows.map(row => [row.id, row]));
  const acknowledged = saved.sentRevision ?? saved.revision;
  for (const row of delta.rows) {
    if (edits.has(row.id) || (reset && row.state === 'finished')) {
      if (row.revision > acknowledged) review.set(row.id, row);
    } else if (row.state === 'deleted') copies.delete(row.id);
    else copies.set(row.id, row);
  }
  const reward = pending.reduce((cm, batch) => Math.max(cm, batch.p_milestone_cm ?? 0), 0);
  const milestone = reset ? local.milestone : Math.max(reward, delta.milestone);
  const library = libraryFromRows([...copies.values()], milestone);
  const next = { ...saved, revision: delta.revision, values: same(local, library) ? saved.values : valuesFor(library) };
  delete next.sentRevision;
  if (pending.length) {
    if (review.size || reset || saved.review || saved.blocked !== 'conflict') {
      next.review = { rows: [...review.values()], milestone: delta.milestone, revision: delta.revision };
    } else {
      // The stale write was refused and none of its copies changed remotely.
      // Issue new operations against the library we just checked.
      delete next.blocked;
      next.outbox = pending.map((batch, index) => ({
        ...batch, p_operation: crypto.randomUUID(), p_base_revision: delta.revision + index
      }));
    }
  }
  return next;
}

export async function syncLibrary(local, request, canApply = () => true, refresh = () => {}) {
  try {
    // Retry an unacknowledged request first, with its original ID. Otherwise
    // its own committed result could look like a competing edit.
    for (let pass = 0; pass < 2; pass++) {
      const start = local.connection();
      if (!start?.sendEdits) return 'local';
      if (start.outbox?.length && !start.blocked) {
        const result = await sendPending(local, request);
        if (!['sent', 'conflict', 'rejected'].includes(result)) return result;
      } else if (await request('rpc/can_sync', {}) !== true) return 'access';

      const saved = local.connection();
      if (saved.outbox?.length && !saved.blocked) return 'again';
      const delta = await readChanges(local.readerId, request, saved.revision);
      if (!same(saved, local.connection())) return 'again';
      if (delta.revision < (saved.sentRevision ?? saved.revision)) return 'retry';
      if (delta.revision === saved.revision) return saved.blocked ?? 'current';
      const next = merge(saved, delta);
      if (!same(saved.values, next.values) && !canApply()) return 'waiting';
      local.saveConnection(next);
      refresh();
      if (next.blocked) return next.blocked;
      if (!next.outbox?.length) return 'current';
    }
    return 'retry';
  } catch (error) {
    return error.status === 401 || error.status === 403 ? 'access' : 'retry';
  }
}
