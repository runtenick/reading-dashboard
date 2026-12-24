import { sendPending } from './outbox.mjs';
import { reconcile } from './conflicts.mjs';
import { readChanges, same } from './transfer.mjs';

export async function syncLibrary(local, request, canApply = () => true, refresh = () => {}) {
  try {
    // Retry an unacknowledged request first, with its original ID. Otherwise
    // its own committed result could look like a competing edit.
    for (let pass = 0; pass < 2; pass++) {
      const start = local.connection();
      if (!start?.sendEdits) return 'local';
      if (start.outbox?.length && !start.blocked) {
        const result = await sendPending(local, request);
        if (!['sent', 'conflict'].includes(result)) return result;
      } else if (await request('rpc/can_sync', {}) !== true) return 'access';

      const saved = local.connection();
      if (saved.blocked === 'rejected') return 'rejected';
      if (saved.outbox?.length && !saved.blocked && saved.outbox[0].p_operation !== saved.compareFrom) return 'again';
      // Earlier builds kept no pre-edit versions. Recover the full server
      // side once for those refused requests, including any previous reset.
      const legacy = saved.outbox?.some(batch => !saved.originals?.[batch.p_operation]);
      const delta = await readChanges(local.readerId, request, legacy ? 0 : saved.revision);
      if (!same(saved, local.connection())) return 'again';
      if (delta.revision < (saved.sentRevision ?? saved.revision)) return 'retry';
      if (delta.revision === saved.revision && !saved.outbox?.length) return saved.review ? 'conflict' : 'current';
      const next = reconcile(saved, delta, local.readerId);
      if (!same(saved.values, next.values) && !canApply()) return 'waiting';
      local.saveConnection(next);
      refresh();
      if (!next.outbox.length) return next.review ? 'conflict' : 'current';
    }
    return 'retry';
  } catch (error) {
    return error.status === 401 || error.status === 403 ? 'access' : 'retry';
  }
}
