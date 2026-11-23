document.addEventListener('DOMContentLoaded', () => {
  const listEl = document.getElementById('documentsList');
  const federationFoldersListEl = document.getElementById('federationFoldersList');
  const ministryFoldersListEl = document.getElementById('ministryFoldersList');
  const createBtn = document.getElementById('createBtn');
  const createFolderBtn = document.getElementById('createFolderBtn');
  const modal = document.getElementById('docModal');
  const modalTitle = document.getElementById('modalTitle');
  const form = document.getElementById('docForm');
  const filesContainer = document.getElementById('filesContainer');
  const addFileBtn = document.getElementById('addFileBtn');
  const cancelBtn = document.getElementById('cancelBtn');
  const folderModal = document.getElementById('folderModal');
  const folderForm = document.getElementById('folderForm');
  const folderModalTitle = document.getElementById('folderModalTitle');
  const cancelFolderBtn = document.getElementById('cancelFolderBtn');
  const categorySelect = form.elements.category;
  const folderSelect = form.elements.folderId;
  let editingId = null;
  let editingFolderId = null;
  let folders = [];
  const documentFileAccept = '.pdf,.xls,.xlsx,application/pdf,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  const previewFileAccept = '.pdf,application/pdf';

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (s) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"}[s]));
  }

  function openModal(edit = false) {
    if (!edit) {
      renderFolderOptions('');
      editingId = null;
      filesContainer.innerHTML = '';
      filesContainer.appendChild(createNewFileRow());
    }
    modal.hidden = false;
    modal.classList.add('active');
    modalTitle.textContent = edit ? 'Редагувати документ' : 'Додати документ';
  }

  function closeModal() {
    modal.hidden = true;
    modal.classList.remove('active');
    form.reset();
    editingId = null;
    filesContainer.innerHTML = '';
    filesContainer.appendChild(createNewFileRow());
  }

  function isExcelFileName(fileName) {
    return /\.(xls|xlsx)$/i.test(fileName || '');
  }

  function createNewFileRow() {
    const row = document.createElement('div');
    row.className = 'document-upload-row';
    row.innerHTML = `
      <label>Файл PDF або Excel
        <input type="file" name="files" accept="${documentFileAccept}">
      </label>
      <label class="preview-file-label" hidden>PDF для попереднього перегляду Excel (обов’язково для Excel)
        <input type="file" name="previewFiles" accept="${previewFileAccept}" disabled>
      </label>
    `;
    const fileInput = row.querySelector('input[name="files"]');
    const previewLabel = row.querySelector('.preview-file-label');
    const previewInput = row.querySelector('input[name="previewFiles"]');
    fileInput.addEventListener('change', () => {
      const needsPreview = isExcelFileName(fileInput.files[0]?.name);
      previewLabel.hidden = !needsPreview;
      previewInput.disabled = !needsPreview;
      previewInput.required = needsPreview;
      if (!needsPreview) previewInput.value = '';
    });
    return row;
  }

  function openFolderModal(folder = null) {
    editingFolderId = folder ? folder.id : null;
    folderForm.reset();
    folderForm.title.value = folder ? folder.title : '';
    folderForm.category.value = folder ? folder.category : 'федерація';
    folderForm.category.disabled = Boolean(folder);
    folderModalTitle.textContent = folder ? 'Редагувати папку' : 'Створити папку';
    folderModal.hidden = false;
    folderModal.classList.add('active');
  }

  function closeFolderModal() {
    folderModal.hidden = true;
    folderModal.classList.remove('active');
    folderForm.reset();
    editingFolderId = null;
  }

  function renderFolders() {
    federationFoldersListEl.innerHTML = '';
    ministryFoldersListEl.innerHTML = '';
    folders.forEach((folder) => {
      const card = document.createElement('article');
      card.className = 'dashboard-card';
      card.innerHTML = `
        <h3>${escapeHtml(folder.title)}</h3>
        <p>Документів: ${Number(folder.document_count) || 0}</p>
        <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
          <a href="${folder.category === 'міністерство' ? 'documents_mistry.html' : 'documents_federation.html'}?folder=${encodeURIComponent(folder.id)}" target="_blank" rel="noopener">Переглянути на сайті</a>
          <button type="button" class="edit-folder-btn">Перейменувати</button>
          <button type="button" class="delete-folder-btn">Видалити</button>
        </div>`;
      card.querySelector('.edit-folder-btn').addEventListener('click', () => openFolderModal(folder));
      card.querySelector('.delete-folder-btn').addEventListener('click', () => deleteFolder(folder));
      (folder.category === 'міністерство' ? ministryFoldersListEl : federationFoldersListEl).appendChild(card);
    });
    if (!federationFoldersListEl.children.length) federationFoldersListEl.innerHTML = '<p>Папок федерації ще немає.</p>';
    if (!ministryFoldersListEl.children.length) ministryFoldersListEl.innerHTML = '<p>Папок міністерства ще немає.</p>';
    renderFolderOptions();
  }

  function renderFolderOptions(selectedId = folderSelect.value) {
    folderSelect.innerHTML = '<option value="">Без папки</option>';
    folders
      .filter((folder) => folder.category === categorySelect.value)
      .forEach((folder) => {
        const option = document.createElement('option');
        option.value = folder.id;
        option.textContent = folder.title;
        folderSelect.appendChild(option);
      });
    folderSelect.value = selectedId;
  }

  addFileBtn.addEventListener('click', () => {
    filesContainer.appendChild(createNewFileRow());
  });

  cancelBtn.addEventListener('click', closeModal);
  cancelFolderBtn.addEventListener('click', closeFolderModal);
  createBtn.addEventListener('click', () => openModal(false));
  createFolderBtn.addEventListener('click', () => openFolderModal());
  categorySelect.addEventListener('change', () => renderFolderOptions(''));

  async function fetchFolders() {
    const res = await fetch('/api/document-folders');
    if (!res.ok) throw new Error('Не вдалося завантажити папки документів.');
    folders = await res.json();
    renderFolders();
  }

  async function fetchDocuments() {
    listEl.innerHTML = '<p>Завантаження...</p>';
    const res = await fetch('/api/documents');
    if (!res.ok) throw new Error('Не вдалося завантажити документи.');
    const data = await res.json();
    renderList(data);
  }

  function renderList(docs) {
    listEl.innerHTML = '';
    if (!docs.length) {
      listEl.innerHTML = '<p>Документів ще немає.</p>';
      return;
    }
    docs.forEach((doc) => {
      const card = document.createElement('article');
      const folder = folders.find((item) => Number(item.id) === Number(doc.folder_id));
      card.className = 'dashboard-card';
      card.innerHTML = `
        <h3>${escapeHtml(doc.title)}</h3>
        <p style="margin:0.25rem 0">Категорія: ${escapeHtml(doc.category)}</p>
        <p style="margin:0.25rem 0">Папка: ${folder ? escapeHtml(folder.title) : 'без папки'}</p>
        <p style="margin:0.25rem 0">Файлів: ${doc.files.length}</p>
        <div style="display:flex; gap:0.5rem; margin-top:0.5rem;">
          <button class="edit-btn" type="button">Редагувати</button>
          <button class="delete-btn" type="button">Видалити</button>
        </div>`;
      card.querySelector('.edit-btn').addEventListener('click', () => openEdit(doc.id));
      card.querySelector('.delete-btn').addEventListener('click', () => doDelete(doc.id));
      listEl.appendChild(card);
    });
  }

  async function openEdit(id) {
    const res = await fetch(`/api/documents/${id}`);
    if (!res.ok) return alert('Не вдалося завантажити документ');
    const doc = await res.json();
    editingId = id;
    form.title.value = doc.title;
    form.category.value = doc.category;
    renderFolderOptions(doc.folder_id || '');
    folderSelect.value = doc.folder_id || '';
    const existing = document.createElement('div');
    existing.innerHTML = '<strong>Існуючі файли</strong>';
    doc.files.forEach((f) => {
      const row = document.createElement('div');
      row.className = 'existing-document-file';
      row.style.margin = '0.75rem 0';
      row.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem;">
          <a href="${escapeHtml(f.file_path)}" target="_blank" rel="noopener">${escapeHtml(f.original_name)}</a>
          <label><input type="checkbox" name="deleteFile" value="${Number(f.id)}"> Видалити</label>
        </div>
        ${isExcelFileName(f.original_name) ? `
          <div>${f.preview_file_path
            ? `PDF для перегляду: <a href="${escapeHtml(f.preview_file_path)}" target="_blank" rel="noopener">${escapeHtml(f.preview_original_name || 'відкрити')}</a>`
            : 'PDF для попереднього перегляду не додано'}</div>
          <label>Завантажити або замінити PDF попереднього перегляду
            <input type="file" name="previewFiles" accept="${previewFileAccept}" data-preview-for-existing="${Number(f.id)}">
          </label>
        ` : ''}
      `;
      const deleteCheckbox = row.querySelector('input[name="deleteFile"]');
      const previewInput = row.querySelector('input[data-preview-for-existing]');
      deleteCheckbox.addEventListener('change', () => {
        if (previewInput) previewInput.disabled = deleteCheckbox.checked;
      });
      existing.appendChild(row);
    });
    filesContainer.innerHTML = '';
    filesContainer.appendChild(existing);
    filesContainer.appendChild(createNewFileRow());
    openModal(true);
  }

  async function doDelete(id) {
    if (!confirm('Видалити документ?')) return;
    const res = await fetch(`/api/documents/${id}`, { method: 'DELETE' });
    if (res.status === 204) {
      await fetchFolders();
      await fetchDocuments();
    } else {
      alert('Не вдалося видалити документ.');
    }
  }

  async function deleteFolder(folder) {
    if (!confirm(`Видалити папку «${folder.title}»? Документи залишаться без папки.`)) return;
    const res = await fetch(`/api/document-folders/${folder.id}`, { method: 'DELETE' });
    if (res.ok) {
      await fetchFolders();
      await fetchDocuments();
    } else {
      alert('Не вдалося видалити папку.');
    }
  }

  folderForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const title = folderForm.title.value.trim();
    try {
      const response = await fetch(editingFolderId ? `/api/document-folders/${editingFolderId}` : '/api/document-folders', {
        method: editingFolderId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, category: folderForm.category.value }),
      });
      if (!response.ok) {
        const error = await response.json();
        return alert(error.message || 'Не вдалося зберегти папку.');
      }
      closeFolderModal();
      await fetchFolders();
      await fetchDocuments();
    } catch (error) {
      alert('Помилка мережі під час збереження папки.');
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('title', form.title.value);
    fd.append('category', form.category.value);
    fd.append('folderId', folderSelect.value);
    const deletes = Array.from(form.querySelectorAll('input[name="deleteFile"]:checked')).map((i) => Number(i.value));
    if (deletes.length) fd.append('deleteFileIds', JSON.stringify(deletes));
    let newFileIndex = 0;
    for (const row of filesContainer.querySelectorAll('.document-upload-row')) {
      const fileInput = row.querySelector('input[name="files"]');
      const file = fileInput.files[0];
      if (!file) continue;

      fd.append('files', file);
      const previewInput = row.querySelector('input[name="previewFiles"]');
      const previewFile = previewInput.files[0];
      if (isExcelFileName(file.name) && !previewFile) {
        return alert('Для кожного Excel-файлу додайте PDF для попереднього перегляду.');
      }
      if (previewFile) {
        fd.append('previewFiles', previewFile);
        fd.append('previewFor', `new:${newFileIndex}`);
      }
      newFileIndex += 1;
    }

    for (const input of filesContainer.querySelectorAll('input[data-preview-for-existing]')) {
      if (input.disabled || !input.files[0]) continue;
      fd.append('previewFiles', input.files[0]);
      fd.append('previewFor', `existing:${input.dataset.previewForExisting}`);
    }

    const saveButton = form.querySelector('button[type="submit"]');
    saveButton.disabled = true;
    try {
      const res = editingId
        ? await fetch(`/api/documents/${editingId}`, { method: 'PUT', body: fd })
        : await fetch('/api/documents', { method: 'POST', body: fd });
      if (res.ok) {
        closeModal();
        await fetchFolders();
        await fetchDocuments();
      } else {
        const err = await res.json();
        alert(err.message || 'Помилка');
      }
    } catch (err) {
      alert('Помилка мережі');
    } finally {
      saveButton.disabled = false;
    }
  });

  [modal, folderModal].forEach((currentModal) => {
    currentModal.addEventListener('click', (event) => {
      if (!event.target.classList.contains('modal-overlay')) return;
      if (currentModal === modal) closeModal();
      else closeFolderModal();
    });
  });

  (async () => {
    await fetchFolders();
    await fetchDocuments();
  })().catch((error) => {
    listEl.innerHTML = `<p>${escapeHtml(error.message)}</p>`;
  });
});
