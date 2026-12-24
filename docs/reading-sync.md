# Private reading sync

The [migrations](../supabase/migrations/) define database calls for signed-in readers. Accounts and sync run only on Reading Stack Test.

## Run the database tests

Run `npm run check:db` with Docker running. The [script](../scripts/check-database.sh) starts a fresh PostgreSQL 17 container without network access or persistent storage. It supplies [local Auth roles and claims](../test/database/local-auth.sql), applies the migrations in filename order and runs the [contract tests](../test/database/reading-sync.sql). GitHub Actions runs this check alongside `npm run check`.

The same SQL tests run in the Supabase test project as a database administrator. Run only `test/database/reading-sync.sql` there, after applying the migrations. It creates two disposable readers in a transaction, switches to the Data API roles and rolls back. Never run the local Auth setup on Supabase.

## Access and ownership

Use the project's publishable key with the signed-in user's Supabase session. Call `supabase.rpc('can_sync')` before syncing. During the pilot every signed-in reader has free access. Guests and anonymous Auth sessions have none. A failed request means access is unknown. Keep local data intact.

The database checks access again on reads and writes. Row level security limits both public tables to the current reader. Clients can only read the tables. The public write function calls a private function that checks the session and owns the transaction. Keep `reading_private` outside the exposed schemas. Its receipts table has no client policy by design.

## Send edits from the test app

The [account store](../web/accounts.mjs) writes the connected reader's books, bookmarks, reward and pending requests to one local storage entry. A failed write leaves the previous entry intact. Guests and unconnected stacks keep their existing storage.

The [sender](../web/outbox.mjs) sends requests in order. Each accepted request advances the server by one revision. The next request uses that expected revision as its base. An acknowledgement removes only the matching first request and updates `sentRevision`. The separate `revision` still records the last library the device read.

The app retries temporary failures with increasing delays up to one minute. It resumes on startup, reconnection or sign-in to the same account. A permanent rejection stops the queue. A stale revision triggers a comparison with the account. The [phone checklist](google-login.md#check-offline-edits) covers these cases.

## Check other devices

The [sync code](../web/sync.mjs) checks the account on startup, when the reader returns and after reconnection. It retries an unacknowledged request with its original ID before reading newer copies. This lets the server identify a write that succeeded even if the device lost the reply.

For each pending request, the browser keeps the previous versions of the affected copies. After a stale write, the [comparison](../web/conflicts.mjs) checks each field against that common version. Independent changes combine automatically. A page number and a percentage describe the same bookmark. If both changed, the reader chooses. The app also asks before combining changes that would leave an invalid book.

The browser saves disputed copies separately from the send queue so other books can still sync. Older builds kept no common version. The first check of an older conflict reads the account library once and asks the reader about differences. A stale reset needs a [review of the finished stack](google-login.md#review-conflicting-changes).

A choice saves the new library and any outgoing requests in one local write. The app checks that the review still matches local storage before applying it. The server checks the revision again. A lost reply uses the same operation ID on retry.

The app waits for an open draft to close before updating the library. If a device saves another edit during a download, the app checks again. It shows "Up to date" only after it has applied the changes, emptied the queue and cleared every review.

## Read changes

Capture the reader ID when opening the library. Discard responses if the account changes. The first successful lookup with no library row means revision zero. Never interpret a network or permission error as an empty library.

```js
const { data: library, error } = await supabase.from('reading_libraries')
  .select('revision,milestone_cm').eq('reader_id', readerId).maybeSingle();
if (error) throw error;
const head = library?.revision ?? 0;
```

If the saved revision equals `head`, the device has no new changes to fetch. Otherwise, page through the copies in revision and ID order. Start at offset zero and continue until a short page.

```js
const { data: copies, error: readError } = await supabase.from('reading_copies')
  .select('id,state,position,book,revision').eq('reader_id', readerId)
  .gt('revision', savedRevision).lte('revision', head)
  .order('revision').order('id').range(offset, offset + 499);
if (readError) throw readError;
```

Read the library revision again after the last page. If it changed, retry from the original saved revision before applying the pages. Save the new revision with all changes and the milestone. A write acknowledgement alone cannot tell a device which other changes it has received.

Each [copy](../GLOSSARY.md) has a UUID unique within its reader's library. Group live rows by state and sort by zero-based position, then ID for ties. Position zero is the bottom of the finished stack. The app then applies its usual date ordering, including when two devices add books at the same position. Combine `book` with the row's `id` to recover the [browser format](../web/stack.mjs). A deleted row retains the ID and revision, with no position or book contents. Remove that ID locally unless it has pending edits to resolve.

## Write a batch

Store a fresh operation UUID with the exact request before sending it. Keep the reader ID from the original edit. The server rejects a request if the current session belongs to a different reader.

```js
const request = {
  p_reader: readerId,
  p_operation: crypto.randomUUID(),
  p_base_revision: savedRevision,
  p_changes: [{
    action: 'save', id: copyId, state: 'reading', position: 0,
    book: { title: 'Example', pages: null, percent: 32.75, startDate: '2026-01-02' }
  }]
};
const { data: revision, error: writeError } =
  await supabase.rpc('apply_reading_change', request);
if (writeError) throw writeError;
```

One batch changes each ID at most once. All changes commit together at one server revision. Use full book values for saves and include any copies whose positions changed.

| Action | Required fields besides `action` and `id` | Effect |
| --- | --- | --- |
| `save` | `state`, `position`, `book` | Create a new copy or replace a live copy in the same state. |
| `finish` | `position`, `endDate` | Move the existing reading copy to finished. Preserve metadata and design. Clear bookmark fields. |
| `resolve` | `state`, `position`, `book` | Move a live copy between reading and finished with the chosen details in one transaction. |
| `delete` | None | Remove the contents and retain the deletion record. |
| `restore` | `state`, `position`, `book` | Explicitly undo a deletion at the current revision. |

Use `reading` or `finished` for the state. A book needs a title and `pages`, which can be null for an unknown count. A bookmark needs exactly one of `currentPage` with a known page count or `percent` with up to two decimal places. Dates use `YYYY-MM-DD`. Keep the copy ID outside the book. Omit absent optional fields.

For example, to finish the copy, use a new operation UUID and the latest revision. Send the following array as `p_changes`, replacing the example ID with the existing copy ID.

```json
[{"action":"finish","id":"10000000-0000-4000-8000-000000000001","position":0,"endDate":"2026-01-05"}]
```

Include `p_milestone_cm` for the tallest earned object. Omit it to keep the current reward. A shorter reward cannot lower it. To reset, delete all finished copies in the same batch and pass zero. Leave bookmarks alone. A milestone-only change uses an empty array.

If the response is lost, retry the original request unchanged. The server keeps the request fingerprint and returns its original revision even after later edits. It never repeats the finish. A stale revision, a reused operation ID with different input or an invalid state transition returns HTTP 409 with code `PT409`. Keep the pending edit, fetch the latest changes and resolve the conflict before sending a new operation. Never retry a stale edit by changing only its revision.
