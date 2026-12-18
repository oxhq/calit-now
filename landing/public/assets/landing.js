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
const states = {
  created: ['17', 'THURSDAY', 'Scheduled', '6:00 PM · Tijuana', 'REV 01'],
  moved: ['18', 'FRIDAY', 'Rescheduled', '6:00 PM · Tijuana', 'REV 02'],
  cancelled: ['18', 'FRIDAY', 'Cancelled', 'No longer scheduled', 'REV 03']
};
const controls = document.querySelector('.stages');
if (controls) {
  const buttons = [...controls.querySelectorAll('button')];
  const fields = ['day', 'weekday', 'status', 'slot', 'revision'].map(id => document.getElementById(id));
  for (const button of buttons) button.addEventListener('click', () => {
    const stage = button.dataset.step;
    if (!states[stage]) return;
    for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
    document.querySelector('.sheet').dataset.stage = stage;
    fields.forEach((node, index) => { node.textContent = states[stage][index]; });
  });
  controls.hidden = false;
  document.querySelector('.proof-label').textContent = 'Interactive example';
}
