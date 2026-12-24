import { STORAGE_KEY, READING_KEY, REWARD_KEY, milestones, readStack, readBookmarks } from './stack.mjs';

function check(condition) {
  if (!condition) throw new Error('Could not verify the library.');
}

// JSONB can reorder object keys. Array order and every book field must agree.
export function same(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(key => Object.hasOwn(b, key) && same(a[key], b[key]));
}

function snapshot(storage) {
  // No sample fallback or writes (including ID migrations) during review.
  const source = {
    getItem: key => storage.getItem(key),
    setItem() { throw new Error('Open this stack first to assign copy IDs.'); }
  };
  const finished = readStack(source);
  const reading = readBookmarks(source);
  const milestone = Number(source.getItem(REWARD_KEY));
  check(milestone === 0 || milestones.some(object => object.cm === milestone));
  return { finished, reading, milestone };
}

function populated({ finished, reading, milestone }) {
  return Boolean(finished.length || reading.length || milestone);
}

export function changes(library) {
  return ['finished', 'reading'].flatMap(state => library[state].map(({ id, ...book }, position) =>
    ({ action: 'save', id, state, position, book })));
}

function valuesFor({ finished, reading, milestone }) {
  return {
    [STORAGE_KEY]: JSON.stringify(finished),
    [READING_KEY]: JSON.stringify(reading),
    [REWARD_KEY]: String(milestone)
  };
}

async function readCloud(reader, request) {
  const filter = 'reader_id=eq.' + encodeURIComponent(reader);
  async function head() {
    const rows = await request('reading_libraries?select=revision,milestone_cm&' + filter);
    check(Array.isArray(rows) && rows.length <= 1);
    if (!rows.length) return { revision: 0, milestone_cm: 0 };
    check(Number.isSafeInteger(rows[0].revision) && rows[0].revision > 0);
    return rows[0];
  }
  const start = await head();
  const library = { finished: [], reading: [], milestone: start.milestone_cm };
  if (start.revision) {
    const copies = [];
    const query = 'reading_copies?select=id,state,position,book,revision&' + filter +
      '&revision=gt.0&revision=lte.' + start.revision + '&order=revision,id&limit=500&offset=';
    while (true) {
      const page = await request(query + copies.length);
      check(Array.isArray(page));
      copies.push(...page);
      if (page.length < 500) break;
    }
    check(same(start, await head()));
    copies.sort((a, b) => a.position - b.position || a.id.localeCompare(b.id));
    for (const { state, position, id, book, revision } of copies) {
      check(Number.isInteger(revision) && revision > 0 && revision <= start.revision);
      if (state === 'deleted') continue;
      check((state === 'finished' || state === 'reading') && typeof id === 'string' &&
        Number.isInteger(position) && position >= 0 && book && !Object.hasOwn(book, 'id'));
      library[state].push({ ...book, id });
    }
    const values = valuesFor(library);
    check(same(snapshot({ getItem: key => values[key] }), library));
  }
  return { library, revision: start.revision };
}

export async function reviewTransfer(reader, guest, local, request) {
  const previous = local.connection();
  check(!previous?.revision);
  const signedIn = snapshot(local);
  const fromGuest = !populated(signedIn);
  const device = fromGuest ? snapshot(guest) : signedIn;
  function unchanged() {
    check(same(snapshot(local), signedIn) && (!fromGuest || same(snapshot(guest), device)));
  }

  check(await request('rpc/can_sync', {}) === true);
  const cloud = await readCloud(reader, request);
  unchanged();
  const review = { device, fromGuest, cloud: cloud.library };
  const pending = previous?.pending;
  const batch = {
    p_reader: reader, p_base_revision: 0, p_changes: changes(device),
    // Zero means reset, which the database rejects for a nonempty stack.
    p_milestone_cm: device.milestone || null,
    p_operation: pending?.p_operation
  };
  const retry = pending && same(batch, pending);
  let action;
  if (!populated(device)) {
    if (!populated(cloud.library)) return { ...review, action: 'empty' };
    action = 'download';
  } else if (cloud.revision && !(retry && cloud.revision === 1 && same(device, cloud.library))) {
    return { ...review, action: 'conflict' };
  } else {
    action = retry ? 'retry' : 'upload';
    if (!retry) batch.p_operation = crypto.randomUUID();
  }

  async function confirm() {
    unchanged();
    check(same(local.connection(), previous));
    let result;
    if (action === 'download') {
      result = await readCloud(reader, request);
      check(same(result, cloud));
    } else {
      local.saveConnection({ pending: batch });
      const revision = await request('rpc/apply_reading_change', batch);
      result = await readCloud(reader, request);
      check(revision === 1 && result.revision === revision && same(result.library, device));
    }
    unchanged();
    check(same(local.connection(), action === 'download' ? previous : { pending: batch }));
    local.saveConnection({ revision: result.revision, sendEdits: true, values: valuesFor(result.library) });
    check(same(snapshot(local), result.library));
  }
  return { ...review, action, confirm };
}
