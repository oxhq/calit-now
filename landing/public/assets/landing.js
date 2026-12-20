// The homepage is public and static. The example never creates or sends an event.
const theme = document.querySelector('.theme');
const root = document.documentElement;
const systemDark = matchMedia('(prefers-color-scheme: dark)');
const storageKey = 'calit.marketing.theme';
try {
  const stored = localStorage.getItem(storageKey);
  if (stored === 'dark' || stored === 'light') root.dataset.mode = stored;
} catch { /* Mode controls remain usable when storage is unavailable. */ }
function refreshThemeLabel() {
  const dark = root.dataset.mode ? root.dataset.mode === 'dark' : systemDark.matches;
  theme.setAttribute('aria-label', dark ? 'Use light mode' : 'Use dark mode');
  theme.title = theme.getAttribute('aria-label');
  return dark;
}
theme.hidden = false;
refreshThemeLabel();
systemDark.addEventListener('change', refreshThemeLabel);
theme.addEventListener('click', () => {
  root.dataset.mode = refreshThemeLabel() ? 'light' : 'dark';
  try { localStorage.setItem(storageKey, root.dataset.mode); } catch { /* optional */ }
  refreshThemeLabel();
});
const demo = document.querySelector('.change-demo');
if (demo) {
  const find = selector => demo.querySelector(selector);
  const tabs = [...demo.querySelectorAll('[data-demo-tab]')];
  const panels = [...demo.querySelectorAll('[data-demo-panel]')];
  const replies = find('[data-replies]');
  const switchButton = find('[data-guest-choice="switch"]');
  const dates = find('#other-dates');
  const result = find('.demo-result');
  const summary = find('.demo-outcome');
  const initialMessage = summary.textContent;
  const seeTotals = find('[data-outcome]');
  const next = find('[data-demo-next]');
  const show = (index, focus = true) => {
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
    if (focus) tabs[index].focus();
  };
  tabs.forEach((tab, index) => {
    const panel = panels[index];
    tab.id = 'demo-tab-' + tab.dataset.demoTab;
    panel.id = 'demo-panel-' + tab.dataset.demoTab;
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    tab.addEventListener('click', () => show(index));
    tab.addEventListener('keydown', e => {
      const destination = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0, End: tabs.length - 1
      }[e.key];
      if (destination !== undefined) {
        e.preventDefault();
        show(destination);
      }
    });
  });
  const renderTotals = values => {
    for (const selector of ['.mini-stats b', '.outcome-list b']) {
      demo.querySelectorAll(selector).forEach((node, i) => { node.textContent = values[i]; });
    }
  };
  const choose = (outcome, message) => {
    const counts = [42, 8, 5, 4];
    counts[outcome]++;
    renderTotals(counts);
    replies.hidden = dates.hidden = true;
    result.hidden = seeTotals.hidden = false;
    summary.textContent = result.textContent = message;
    seeTotals.focus();
  };
  find('[data-guest-choice="yes"]').addEventListener('click', () =>
    choose(0, 'Maya confirmed the new date. Five guests still need to reply.'));
  find('[data-guest-choice="no"]').addEventListener('click', () =>
    choose(3, 'Maya declined the change. The organizer can follow up about another date.'));
  switchButton.addEventListener('click', () => {
    dates.hidden = !dates.hidden;
    switchButton.setAttribute('aria-expanded', String(!dates.hidden));
    if (!dates.hidden) dates.querySelector('button').focus();
  });
  dates.querySelectorAll('button').forEach(button => button.addEventListener('click', () =>
    choose(1, 'Maya moved to ' + button.dataset.date + '. ' +
      (button === dates.querySelector('button') ? 'One seat left.' : 'That session is now full.') +
      ' Calit would send a cancellation and a new invitation.')));
  next.addEventListener('click', () => show(1));
  seeTotals.addEventListener('click', () => show(2));
  find('[data-demo-reset]').addEventListener('click', () => {
    renderTotals([42, 8, 6, 4]);
    summary.textContent = initialMessage;
    replies.hidden = false;
    result.hidden = dates.hidden = seeTotals.hidden = true;
    switchButton.setAttribute('aria-expanded', 'false');
    show(0);
  });
  find('.demo-tabs').hidden = next.hidden = false;
  show(0, false);
}
