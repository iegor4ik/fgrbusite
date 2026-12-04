let judgeProfiles = {};
let previousBodyOverflow = '';

const profileModal = document.getElementById('profileModal');
const profileClose = document.getElementById('profileClose');
const profileImage = document.getElementById('profileImage');
const profileCategory = document.getElementById('profileCategory');
const profileName = document.getElementById('profileName');
const profilePosition = document.getElementById('profilePosition');
const profileDetails = document.getElementById('profileDetails');
const profileExtra = document.getElementById('profileExtra');

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[character]));
}

function formatDate(value) {
  if (!value) return 'Не вказана';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Не вказана';
  return date.toLocaleDateString('uk-UA', { day: '2-digit', month: 'long', year: 'numeric' });
}

function openJudgeModal(profile) {
  if (!profileModal.classList.contains('active')) {
    previousBodyOverflow = document.body.style.overflow;
  }
  profileImage.src = profile.image;
  profileImage.alt = profile.name;
  profileCategory.textContent = profile.category || profile.role;
  profileName.textContent = profile.name;
  profilePosition.textContent = profile.role;
  profileDetails.innerHTML = `
    <div><span>Місто</span><strong>${escapeHtml(profile.city || 'Не вказано')}</strong></div>
    <div><span>Дата народження</span><strong>${escapeHtml(formatDate(profile.dob))}</strong></div>
    <div><span>Рік призначення</span><strong>${escapeHtml(profile.appointed || 'Не вказано')}</strong></div>`;
  profileExtra.textContent = profile.description || '';
  profileExtra.style.display = profile.description ? 'block' : 'none';
  profileModal.classList.add('active');
  profileModal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closeJudgeModal() {
  profileModal.classList.remove('active');
  profileModal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = previousBodyOverflow;
  previousBodyOverflow = '';
}

function renderJudgeCards(judges) {
  const levels = [
    { level: 0, label: 'Голова суддівського комітету федерації греко-римської боротьби України' },
    { level: 1, label: 'Судді міжнародної категорії' },
    { level: 2, label: 'Судді національної категорії' },
  ];
  const wrapper = document.querySelector('.hierarchy-wrapper');
  wrapper.innerHTML = levels.map(({ level, label }) => {
    const items = judges.filter((judge) => Number(judge.level) === level);
    return `
      <div class="hierarchy-level" data-level="${level}">
        <div class="level-label">${escapeHtml(label)}</div>
        <div class="hierarchy-grid">
          ${items.map((judge) => `
            <button class="presidium-card${level === 0 ? ' presidium-card-president' : ''}" type="button" data-id="${judge.id}" aria-label="Відкрити профіль ${escapeHtml(judge.name)}">
              <img src="${escapeHtml(judge.image)}" alt="${escapeHtml(judge.name)}" loading="lazy" decoding="async">
              <div class="presidium-card-body"><h4>${escapeHtml(judge.name)}</h4><p>${escapeHtml(judge.role)}</p></div>
            </button>`).join('')}
        </div>
      </div>
      ${level < 2 ? '<div class="hierarchy-connector"></div>' : ''}`;
  }).join('');
  judgeProfiles = Object.fromEntries(judges.map((judge) => [String(judge.id), judge]));
}

async function loadJudges() {
  try {
    const response = await fetch('/api/federation-people?section=judges');
    if (!response.ok) throw new Error();
    const judges = await response.json();
    renderJudgeCards(judges);
  } catch (error) {
    document.querySelector('.hierarchy-wrapper').innerHTML = '<p>Не вдалося завантажити список суддів.</p>';
  }
}

document.addEventListener('click', (event) => {
  const card = event.target.closest('.presidium-card');
  if (card) {
    const profile = judgeProfiles[card.dataset.id];
    if (profile) openJudgeModal(profile);
  }
  if (event.target === profileModal) closeJudgeModal();
});
profileClose?.addEventListener('click', closeJudgeModal);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && profileModal.classList.contains('active')) closeJudgeModal();
});

loadJudges();
