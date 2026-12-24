import { STORAGE_KEY, READING_KEY, REWARD_KEY, stackHeightMm, recordMilestone, milestoneIndex } from './stack.mjs';
import { same, changes } from './transfer.mjs';

// Prepare the exact requests before committing the local edit. The server
// advances one revision per accepted batch and refuses a stale base.
export function queueEdit(reader, saved, draft, action) {
  const before = saved.values;
  const after = draft.values;
  if (before[STORAGE_KEY] !== after[STORAGE_KEY] && action !== 'reset') {
    const height = stackHeightMm(JSON.parse(after[STORAGE_KEY])) / 10;
    recordMilestone(draft, milestoneIndex(height));
  }
  const queue = saved.outbox ??= [];
  function enqueue(batch, milestone = null) {
    queue.push({
      p_reader: reader, p_operation: crypto.randomUUID(),
      p_base_revision: (saved.sentRevision ?? saved.revision) + queue.length,
      p_changes: batch, p_milestone_cm: milestone
    });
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
      if (!same(original, details)) enqueue([{ ...old, book: { ...details, percent: 100 } }]);
      batch.push({ id, action: 'finish', position, endDate });
    } else {
      if (!old && action === 'undo') copy.action = 'restore';
      batch.push(copy);
    }
  }
  for (const id of previous.keys()) batch.push({ id, action: 'delete' });
  const milestone = action === 'reset' ? 0 :
    before[REWARD_KEY] !== after[REWARD_KEY] ? Number(after[REWARD_KEY]) : null;
  if (batch.length || milestone !== null) enqueue(batch, milestone);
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
      current.sentRevision = revision;
      local.saveConnection(current);
    }
  } catch (error) {
    // A network failure, a storage error or a changed session leaves the
    // durable request intact, including its original operation ID.
    return error.status === 401 || error.status === 403 ? 'access' : 'retry';
  }
}
