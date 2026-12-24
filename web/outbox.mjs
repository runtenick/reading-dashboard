import { STORAGE_KEY, READING_KEY, REWARD_KEY, stackHeightMm, recordMilestone, milestoneIndex } from './stack.mjs';
import { same, changes } from './transfer.mjs';

// Keep the common version beside the request, never in the RPC payload.
// Only copies touched by an unacknowledged write need this history.
export function enqueue(reader, saved, batch, milestone, before) {
  const queue = saved.outbox ??= [];
  const operation = crypto.randomUUID();
  const originals = saved.originals ??= {};
  originals[operation] = batch.map(({ id, action }) => before.get(id) ??
    { id, state: action === 'restore' ? 'deleted' : 'absent' });
  queue.push({
    p_reader: reader, p_operation: operation,
    p_base_revision: (saved.sentRevision ?? saved.revision) + queue.length,
    p_changes: batch, p_milestone_cm: milestone
  });
}

// Prepare the exact requests before committing the local edit. The server
// advances one revision per accepted batch and refuses a stale base.
export function queueEdit(reader, saved, draft, action) {
  const before = saved.values;
  const after = draft.values;
  if (before[STORAGE_KEY] !== after[STORAGE_KEY] && action !== 'reset') {
    const height = stackHeightMm(JSON.parse(after[STORAGE_KEY])) / 10;
    recordMilestone(draft, milestoneIndex(height));
  }
  // A progress update need only compare the reading shelf. A finish
  // changes both lists, so match the moving copy by ID across them.
  function copies(values) {
    return changes({
      finished: before[STORAGE_KEY] === after[STORAGE_KEY] ? [] : JSON.parse(values[STORAGE_KEY]),
      reading: before[READING_KEY] === after[READING_KEY] ? [] : JSON.parse(values[READING_KEY])
    });
  }
  const previous = new Map(copies(before).map(copy => [copy.id, copy]));
  const base = new Map(previous);
  function stage(batch, milestone = null) {
    enqueue(reader, saved, batch, milestone, base);
    // Edits made during a review must go through comparison first. Earlier
    // requests may still need their original operation ID for a lost reply.
    if (saved.review) saved.compareFrom ??= saved.outbox.at(-1).p_operation;
  }
  const batch = [];
  for (const copy of copies(after)) {
    const { id, book, position } = copy;
    const old = previous.get(id);
    previous.delete(id);
    if (same(old, copy)) continue;
    if (old?.state === 'reading' && copy.state === 'finished') {
      // The finish RPC keeps the saved metadata. An editor can change the
      // details and finish in one submit, so persist those details first.
      const { currentPage, percent, mark, active, manual, ...original } = old.book;
      const { endDate, ...details } = book;
      if (!same(original, details)) {
        const edited = { ...old, book: { ...details, percent: 100 } };
        stage([edited]);
        base.set(id, edited);
      }
      batch.push({ id, action: 'finish', position, endDate });
    } else {
      if (!old && action === 'undo') copy.action = 'restore';
      batch.push(copy);
    }
  }
  for (const id of previous.keys()) batch.push({ id, action: 'delete' });
  const milestone = action === 'reset' ? 0 :
    before[REWARD_KEY] !== after[REWARD_KEY] ? Number(after[REWARD_KEY]) : null;
  if (batch.length || milestone !== null) stage(batch, milestone);
  saved.values = after;
}

// Never put a pre-request snapshot back into storage. Another edit or another
// tab's acknowledgement can arrive while the request is in flight.
export async function sendPending(local, request) {
  try {
    let checked = false;
    while (true) {
      const saved = local.connection();
      if (saved?.blocked) return saved.blocked;
      const head = saved?.outbox?.[0];
      if (!head) return 'sent';
      if (!saved.sendEdits || head.p_reader !== local.readerId) return 'local';
      if (!checked) {
        if (await request('rpc/can_sync', {}) !== true) return 'access';
        checked = true;
        continue;
      }
      if (head.p_operation === saved.compareFrom) return 'conflict';
      let revision, blocked;
      try {
        revision = await request('rpc/apply_reading_change', head);
        if (revision !== head.p_base_revision + 1) return 'retry';
      } catch (error) {
        const status = error.status;
        if (status === 401 || status === 403) return 'access';
        if (!(status >= 400 && status < 500) || [408, 425, 429].includes(status)) return 'retry';
        blocked = status === 409 ? 'conflict' : 'rejected';
      }
      const current = local.connection();
      if (current.outbox[0]?.p_operation !== head.p_operation) continue;
      if (blocked) {
        current.blocked = blocked;
        local.saveConnection(current);
        return blocked;
      }
      current.outbox.shift();
      delete current.originals?.[head.p_operation];
      current.sentRevision = revision;
      local.saveConnection(current);
    }
  } catch (error) {
    // A network failure, a storage error or a changed session leaves the
    // durable request intact, including its original operation ID.
    return error.status === 401 || error.status === 403 ? 'access' : 'retry';
  }
}
