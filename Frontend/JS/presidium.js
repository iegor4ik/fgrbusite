let presidiumMembers = [];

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

function createCard(member, president = false) {
  return `
    <button class="presidium-card${president ? ' presidium-card-president' : ''} fade-in-up" type="button"
      data-id="${member.id}" aria-label="Відкрити профіль ${escapeHtml(member.name)}">
      <img src="${escapeHtml(member.image)}" alt="${escapeHtml(member.name)}" loading="lazy" decoding="async">
      <div class="presidium-card-body"><h4>${escapeHtml(member.name)}</h4><p>${escapeHtml(member.role)}</p></div>
    </button>`;
}

function renderHierarchy() {
  const presidentContainer = document.getElementById('level-0');
  const presidiumContainer = document.getElementById('level-1');
  const presidents = presidiumMembers.filter((member) => Number(member.level) === 0);
  const members = presidiumMembers.filter((member) => Number(member.level) !== 0);
  presidentContainer.innerHTML = presidents.map((member) => createCard(member, true)).join('');
  presidiumContainer.innerHTML = members.map((member) => createCard(member)).join('');
}

function openProfile(member) {
  profileImage.src = member.image;
  profileImage.alt = member.name;
  profileCategory.textContent = member.category || member.role;
  profileName.textContent = member.name;
  profilePosition.textContent = member.role;
  profileDetails.innerHTML = `
    <div><span>Дата народження</span><strong>${escapeHtml(formatDate(member.dob))}</strong></div>
    <div><span>Місто</span><strong>${escapeHtml(member.city || 'Не вказане')}</strong></div>
    <div><span>Рік призначення</span><strong>${escapeHtml(member.appointed || 'Не вказано')}</strong></div>`;
  profileExtra.textContent = member.description || '';
  profileExtra.style.display = member.description ? 'block' : 'none';
  profileModal.classList.add('active');
  profileModal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  profileClose?.focus();
}

function closeProfile() {
  profileModal.classList.remove('active');
  profileModal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

async function loadPresidium() {
  try {
    const response = await fetch('/api/federation-people?section=presidium');
    if (!response.ok) throw new Error();
    presidiumMembers = await response.json();
    renderHierarchy();
  } catch (error) {
    document.getElementById('level-1').innerHTML = '<p>Не вдалося завантажити склад президії.</p>';
  }
}

document.addEventListener('click', (event) => {
  const card = event.target.closest('.presidium-card');
  if (card) {
    const member = presidiumMembers.find((item) => String(item.id) === card.dataset.id);
    if (member) openProfile(member);
  }
  if (event.target === profileModal) closeProfile();
});
profileClose?.addEventListener('click', closeProfile);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && profileModal?.classList.contains('active')) closeProfile();
});

loadPresidium();
