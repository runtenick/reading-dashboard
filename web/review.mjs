import { reviewConflict } from './conflicts.mjs';

const $ = id => document.getElementById(id);

function describe({ book, position, state }) {
  if (!book) return 'Deleted';
  const progress = book.percent !== undefined ? book.percent + '% read' : 'Page ' + book.currentPage;
  const status = state === 'reading' ? progress : 'Finished' + (book.endDate ? ' on ' + book.endDate : '');
  const details = [
    book.author, book.pages && book.pages + ' pages', book.startDate && 'Started ' + book.startDate,
    book.series, book.volume && 'Vol. ' + book.volume, book.rating && book.rating + '/5',
    book.isbn && 'ISBN ' + book.isbn, book.goodreadsTitle, book.goodreadsId && 'Goodreads ' + book.goodreadsId,
    book.active && 'Active bookmark', book.manual && 'Manually placed', 'Position ' + (position + 1)
  ];
  return [book.title, status, details.filter(Boolean).join(' · '),
    book.design && Object.values(book.design).join(' · ')].filter(Boolean).join('\n');
}

function describeReset(rows, reward) {
  const books = rows.filter(row => row.state === 'finished');
  const titles = books.map(row => row.book.title);
  const bookmarks = rows.filter(row => row.state === 'reading').map(describe);
  const count = books.length + (books.length === 1 ? ' finished book' : ' finished books');
  return [count, reward ? 'Comparisons up to ' + reward + ' cm' : 'No unlocked comparisons', ...titles, ...bookmarks].join('\n');
}

export function setupReview(local, updated) {
  const dialog = $('sync-review'), form = $('choose-version'), apply = $('apply-version');
  $('review-later').onclick = () => dialog.close();
  $('review-edits').onclick = () => {
    const plan = reviewConflict(local);
    if (!plan) return;
    form.reset();
    apply.disabled = true;
    apply.textContent = 'Apply choice';
    $('review-error').hidden = true;
    $('review-heading').textContent = plan.reset ? 'Review stack reset' : 'Review changes';
    $('review-scope').textContent = plan.reset ?
      'Resetting removes all finished books and unlocked comparisons from the account. Books added here after the reset stay. Only listed bookmarks can change.' :
      'Choose which version of this copy to keep on all connected devices. Other copies stay unchanged.';
    const reward = Math.max(plan.localMilestone, plan.milestone);
    for (const side of ['device', 'account']) {
      $(side + '-version').textContent = plan.reset ?
        describeReset(plan[side], side === 'device' ? plan.localMilestone : reward) : describe(plan[side][0]);
    }
    form.onchange = () => {
      const side = form.elements.version.value;
      const here = plan[side][0], other = plan[side === 'device' ? 'account' : 'device'][0];
      apply.disabled = false;
      if (plan.reset) apply.textContent = side === 'device' ? 'Reset finished stack on all devices' : 'Cancel reset and keep account stack';
      else if (!here.book) apply.textContent = 'Delete this copy on all devices';
      else if (!other.book) apply.textContent = 'Keep this copy on all devices';
      else if (here.state !== other.state) apply.textContent = here.state === 'reading' ? 'Keep reading and remove finish' : 'Keep finish and remove bookmark';
      else apply.textContent = side === 'device' ? 'Use this device\'s version' : 'Keep account version';
    };
    form.onsubmit = event => {
      event.preventDefault();
      try {
        plan.choose(form.elements.version.value);
      } catch {
        $('review-error').textContent = 'Could not save this choice. Check browser storage and reopen the review for the latest changes.';
        $('review-error').hidden = false;
        return;
      }
      dialog.close();
      updated();
    };
    dialog.showModal();
  };
}
