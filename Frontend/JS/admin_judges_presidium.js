document.addEventListener('DOMContentLoaded', () => {
  const list = document.getElementById('peopleList');
  const modal = document.getElementById('personModal');
  const form = document.getElementById('personForm');
  const preview = document.getElementById('personPreview');
  const sectionButtons = document.querySelectorAll('[data-section]');
  let activeSection = 'judges';
  let editingId = null;
  let people = [];
  let previewObjectUrl = null;

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[character]));
  }

  function setPreview(source) {
    const nextObjectUrl = typeof source === 'string' && source.startsWith('blob:') ? source : null;
    if (previewObjectUrl && previewObjectUrl !== nextObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
    }
    previewObjectUrl = nextObjectUrl;
    if (source) { preview.src = source; preview.hidden = false; }
    else { preview.removeAttribute('src'); preview.hidden = true; }
  }

  function resetForm() {
    form.reset();
    editingId = null;
    form.section.value = activeSection;
    form.level.value = activeSection === 'judges' ? 1 : 3;
    form.sort_order.value = 0;
    setPreview(null);
  }

  function closeModal() {
    modal.hidden = true;
    modal.classList.remove('active');
    resetForm();
  }

  function openModal(person = null) {
    resetForm();
    editingId = person?.id || null;
    document.getElementById('personModalTitle').textContent = person ? 'Редагувати особу' : 'Додати особу';
    if (person) {
      form.section.value = person.section;
      form.name.value = person.name || '';
      form.role.value = person.role || '';
      form.category.value = person.category || '';
      form.level.value = person.level ?? 0;
      form.sort_order.value = person.sort_order ?? 0;
      form.dob.value = person.dob || '';
      form.city.value = person.city || '';
      form.appointed.value = person.appointed || '';
      form.description.value = person.description || '';
      setPreview(person.image);
    }
    modal.hidden = false;
    modal.classList.add('active');
  }

  async function loadPeople() {
    list.innerHTML = '<p>Завантаження...</p>';
    try {
      const response = await fetch(`/api/federation-people?section=${activeSection}`);
      if (!response.ok) throw new Error('Не вдалося завантажити дані.');
      people = await response.json();
      if (!people.length) {
        list.innerHTML = '<p>Записів ще немає.</p>';
        return;
      }
      list.innerHTML = '';
      people.forEach((person) => {
        const card = document.createElement('article');
        card.className = 'dashboard-card';
        card.innerHTML = `
          <img src="${escapeHtml(person.image)}" alt="${escapeHtml(person.name)}" style="width:100%;height:180px;object-fit:cover;border-radius:10px;margin-bottom:1rem;">
          <h3>${escapeHtml(person.name)}</h3>
          <p style="margin:.25rem 0;font-size:.95rem;">${escapeHtml(person.role)}</p>
          <p style="margin:.25rem 0;font-size:.85rem;">Рівень: ${escapeHtml(person.level)} · Порядок: ${escapeHtml(person.sort_order)}</p>
          <div style="display:flex;gap:.5rem;margin-top:1rem;">
            <button class="edit-btn" type="button">Редагувати</button>
            <button class="delete-btn" type="button">Видалити</button>
          </div>`;
        card.querySelector('.edit-btn').addEventListener('click', () => openModal(person));
        card.querySelector('.delete-btn').addEventListener('click', () => deletePerson(person.id));
        list.appendChild(card);
      });
    } catch (error) {
      list.innerHTML = `<p>${escapeHtml(error.message)}</p>`;
    }
  }

  async function deletePerson(id) {
    if (!window.confirm('Видалити запис?')) return;
    const response = await fetch(`/api/federation-people/${id}`, { method: 'DELETE' });
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      alert(payload.message || 'Не вдалося видалити запис.');
      return;
    }
    await loadPeople();
  }

  sectionButtons.forEach((button) => button.addEventListener('click', () => {
    activeSection = button.dataset.section;
    sectionButtons.forEach((item) => {
      item.className = item === button ? 'accent-btn' : 'cancel-btn';
    });
    loadPeople();
  }));

  document.getElementById('newPersonBtn').addEventListener('click', () => openModal());
  document.getElementById('cancelPersonBtn').addEventListener('click', closeModal);
  modal.addEventListener('click', (event) => {
    if (event.target.classList.contains('modal-overlay')) closeModal();
  });
  form.image.addEventListener('change', () => {
    const file = form.image.files?.[0];
    if (file) setPreview(URL.createObjectURL(file));
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!editingId && !form.image.files?.[0]) {
      alert('Додайте фото.');
      return;
    }
    const data = new FormData();
    data.append('section', form.section.value);
    data.append('name', form.name.value.trim());
    data.append('role', form.role.value.trim());
    data.append('category', form.category.value.trim());
    data.append('level', form.level.value);
    data.append('sort_order', form.sort_order.value);
    data.append('dob', form.dob.value);
    data.append('city', form.city.value.trim());
    data.append('appointed', form.appointed.value.trim());
    data.append('description', form.description.value.trim());
    if (form.image.files?.[0]) data.append('image', form.image.files[0]);
    const url = editingId ? `/api/federation-people/${editingId}` : '/api/federation-people';
    const response = await fetch(url, {
      method: editingId ? 'PUT' : 'POST',
      body: data,
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      alert(payload.message || 'Не вдалося зберегти запис.');
      return;
    }
    closeModal();
    await loadPeople();
  });
});
