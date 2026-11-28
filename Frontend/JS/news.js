const API_BASE = (window.location.origin && window.location.origin !== 'null' ? window.location.origin : 'http://localhost:4000') + '/api';
const newsGrid = document.getElementById('newsGrid');
const searchInput = document.getElementById('newsSearch');
const categoryButtons = Array.from(document.querySelectorAll('.category-btn'));
const newsModal = document.getElementById('newsModal');
const modalClose = document.getElementById('modalClose');
const modalContent = document.getElementById('modalContent');
const fullArticleLink = document.getElementById('openFullArticle');

let newsItems = [];
let activeCategory = 'Усі новини';
let activeSearch = '';
let modalRequestId = 0;
const pageTitle = document.title;

function formatDate(value) {
  const date = new Date(value);
  return date.toLocaleDateString('uk-UA', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Kyiv',
  });
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

async function loadNews() {
  try {
    const response = await fetch(`${API_BASE}/news?summary=1`);
    if (!response.ok) {
      throw new Error(`News request failed with status ${response.status}`);
    }
    const data = await response.json();
    newsItems = Array.isArray(data) ? data : [];
    renderNews();
  } catch (error) {
    console.error('Не вдалося завантажити новини:', error);
    newsGrid.innerHTML = `
      <div class="empty-state">
        <h3>Помилка завантаження новин</h3>
        <p>Перевірте сервер або спробуйте оновити сторінку.</p>
      </div>
    `;
  }
}

function filterNews() {
  const searchQuery = activeSearch.trim().toLowerCase();

  return newsItems.filter((item) => {
    const matchCategory = activeCategory === 'Усі новини' || item.category === activeCategory;
    const text = `${item.title} ${item.short_description}`.toLowerCase();
    const matchSearch = searchQuery === '' || text.includes(searchQuery);
    return matchCategory && matchSearch;
  });
}

function renderNews() {
  const items = filterNews();

  if (!items.length) {
    newsGrid.innerHTML = `
      <div class="empty-state">
        <h3>Нічого не знайдено</h3>
        <p>Спробуйте змінити категорію або пошуковий запит, щоб побачити більше новин.</p>
      </div>
    `;
    return;
  }

  newsGrid.innerHTML = items
    .map((item) => `
      <article class="news-card">
        <div class="news-card-media">
          <img src="${escapeHtml(item.cover_image)}" alt="${escapeHtml(item.title)}" loading="lazy" />
          <span class="news-card-badge">${escapeHtml(item.category)}</span>
        </div>
        <div class="news-card-body">
          <h3>${escapeHtml(item.title)}</h3>
          <p>${escapeHtml(item.short_description)}</p>
          <div class="news-card-meta">
            <time datetime="${item.news_date}">${formatDate(item.news_date)}</time>
            <a class="read-btn" href="${escapeHtml(item.url)}" data-id="${Number(item.id)}">Читати більше</a>
          </div>
        </div>
      </article>
    `)
    .join('');
}

function setActiveCategory(category) {
  activeCategory = category;
  categoryButtons.forEach((button) => {
    button.classList.toggle('active', button.dataset.category === category);
  });
  renderNews();
}

async function openModal(item) {
  if (!item) return;
  const requestId = ++modalRequestId;
  const image = item.cover_image || '';

  modalContent.querySelector('.modal-category').textContent = item.category;
  modalContent.querySelector('#modalTitle').textContent = item.title;
  modalContent.querySelector('#modalDate').textContent = formatDate(item.news_date);
  modalContent.querySelector('#modalDate').dateTime = item.news_date;
  modalContent.querySelector('#modalText').textContent = 'Завантаження статті…';
  fullArticleLink.href = item.url || `/news/${encodeURIComponent(item.id)}`;
  modalContent.parentElement.querySelector('.modal-image').src = image;
  modalContent.parentElement.querySelector('.modal-image').alt = item.title;

  newsModal.classList.add('active');
  newsModal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  document.title = `${item.title} — ${pageTitle}`;

  try {
    const response = await fetch(`${API_BASE}/news/${encodeURIComponent(item.id)}`);
    if (!response.ok) {
      throw new Error(`Article request failed with status ${response.status}`);
    }
    const article = await response.json();
    if (requestId === modalRequestId) {
      modalContent.querySelector('#modalText').innerHTML = article.content;
    }
  } catch (error) {
    if (requestId === modalRequestId) {
      console.error('Не вдалося завантажити статтю:', error);
      modalContent.querySelector('#modalText').textContent = 'Не вдалося завантажити статтю. Спробуйте відкрити її ще раз.';
    }
  }
}

function hideModal() {
  modalRequestId += 1;
  newsModal.classList.remove('active');
  newsModal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  document.title = pageTitle;
}

function closeModal() {
  if (/\/news\/\d+(?:\/[^/]+)?\/?$/i.test(window.location.pathname)) {
    window.history.back();
    return;
  }
  hideModal();
}

categoryButtons.forEach((button) => {
  button.addEventListener('click', () => {
    setActiveCategory(button.dataset.category);
  });
});

searchInput.addEventListener('input', (event) => {
  activeSearch = event.target.value;
  renderNews();
});

newsGrid.addEventListener('click', (event) => {
  const link = event.target.closest('.read-btn');
  if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const id = Number(link.dataset.id);
  const item = newsItems.find((news) => news.id === id);
  if (!item) return;
  event.preventDefault();
  window.history.pushState({ newsId: id }, '', link.href);
  openModal(item);
});

modalClose.addEventListener('click', closeModal);
newsModal.addEventListener('click', (event) => {
  if (event.target === newsModal) {
    closeModal();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && newsModal.classList.contains('active')) {
    closeModal();
  }
});

window.addEventListener('popstate', () => {
  const match = window.location.pathname.match(/\/news\/(\d+)(?:\/[^/]+)?\/?$/i);
  if (!match) {
    hideModal();
    return;
  }
  const item = newsItems.find((news) => news.id === Number(match[1]));
  if (item) {
    openModal(item);
  } else {
    window.location.reload();
  }
});

window.addEventListener('DOMContentLoaded', loadNews);
