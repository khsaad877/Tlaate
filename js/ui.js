import {
  PRESET_THEMES,
  DEFAULT_THEME,
  normalizeHex,
  resolveFolderTheme,
  applyTheme,
} from './themes.js';

const EMOJI_OPTIONS = ['📁', '🌊', '⛰️', '🏕️', '🍽️', '🎣', '🏙️', '🚗', '☕', '🍲', '🌙', '🧭'];

export class UI {
  constructor(store) {
    this.store = store;
    this.selectedFolderColor = null;
    this.selectedItemType = 'checklist';
    this.pendingConfirmAction = null;

    this.cacheElements();
    this.bindEvents();
    this.initEmojiPicker();
    this.initPresetColors();
  }

  cacheElements() {
    this.logoHomeBtn = document.getElementById('logo-home-btn');
    this.breadcrumbsEl = document.getElementById('breadcrumbs');
    this.folderBannerEl = document.getElementById('folder-banner');
    this.progressSectionEl = document.getElementById('progress-section');
    this.progressStatsEl = document.getElementById('progress-stats');
    this.progressFillEl = document.getElementById('progress-fill');
    this.foldersSectionEl = document.getElementById('folders-section');
    this.foldersGridEl = document.getElementById('folders-grid');
    this.itemsSectionEl = document.getElementById('items-section');
    this.itemsListEl = document.getElementById('items-list');
    this.emptyStateEl = document.getElementById('empty-state');
    this.resetDataBtn = document.getElementById('reset-data-btn');
    this.cloudStatusEl = document.getElementById('cloud-status');
    this.cloudStatusTextEl = document.getElementById('cloud-status-text');

    // FAB
    this.fabToggleBtn = document.getElementById('fab-toggle');
    this.fabMenuEl = document.getElementById('fab-menu');
    this.fabAddFolderBtn = document.getElementById('fab-add-folder');
    this.fabAddItemBtn = document.getElementById('fab-add-item');

    // Folder Modal
    this.folderModalEl = document.getElementById('folder-modal');
    this.folderModalTitleEl = document.getElementById('folder-modal-title');
    this.folderFormEl = document.getElementById('folder-form');
    this.folderIdInput = document.getElementById('folder-id-input');
    this.folderNameInput = document.getElementById('folder-name-input');
    this.folderEmojiInput = document.getElementById('folder-emoji-input');
    this.emojiPickerEl = document.getElementById('emoji-picker');
    this.presetColorsEl = document.getElementById('preset-colors');
    this.customColorPicker = document.getElementById('custom-color-picker');
    this.customHexInput = document.getElementById('custom-hex-input');
    this.themeInheritHint = document.getElementById('theme-inherit-hint');

    // Item Modal
    this.itemModalEl = document.getElementById('item-modal');
    this.itemModalTitleEl = document.getElementById('item-modal-title');
    this.itemFormEl = document.getElementById('item-form');
    this.itemIdInput = document.getElementById('item-id-input');
    this.itemTypeTabsEl = document.getElementById('item-type-tabs');
    this.itemTitleLabel = document.getElementById('item-title-label');
    this.itemTitleInput = document.getElementById('item-title-input');
    this.itemUrlGroup = document.getElementById('item-url-group');
    this.itemUrlInput = document.getElementById('item-url-input');
    this.itemDetailsGroup = document.getElementById('item-details-group');
    this.itemDetailsLabel = document.getElementById('item-details-label');
    this.itemDetailsInput = document.getElementById('item-details-input');

    // Confirm Modal
    this.confirmModalEl = document.getElementById('confirm-modal');
    this.confirmMessageEl = document.getElementById('confirm-modal-message');
    this.confirmOkBtn = document.getElementById('confirm-modal-ok');
  }

  bindEvents() {
    this.logoHomeBtn.addEventListener('click', (e) => {
      e.preventDefault();
      this.navigateTo(null);
    });

    this.fabToggleBtn.addEventListener('click', () => this.toggleFabMenu());

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.fab-container')) {
        this.closeFabMenu();
      }
    });

    this.fabAddFolderBtn.addEventListener('click', () => {
      this.closeFabMenu();
      this.openFolderModal();
    });

    this.fabAddItemBtn.addEventListener('click', () => {
      this.closeFabMenu();
      this.openItemModal();
    });

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.closeModal(btn.dataset.closeModal);
      });
    });

    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) {
          this.closeModal(backdrop.id);
        }
      });
    });

    this.folderFormEl.addEventListener('submit', (e) => this.handleFolderSubmit(e));
    this.itemFormEl.addEventListener('submit', (e) => this.handleItemSubmit(e));

    this.customColorPicker.addEventListener('input', (e) => {
      const hex = e.target.value.toUpperCase();
      this.customHexInput.value = hex;
      this.selectFolderColor(hex);
    });

    this.customHexInput.addEventListener('input', (e) => {
      const hex = normalizeHex(e.target.value);
      if (hex) {
        this.customColorPicker.value = hex;
        this.selectFolderColor(hex);
      }
    });

    this.itemTypeTabsEl.querySelectorAll('.type-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        this.setItemType(tab.dataset.type);
      });
    });

    this.resetDataBtn.addEventListener('click', () => {
      this.openConfirmModal(
        'هل أنت متأكد من استعادة البيانات الافتراضية؟ سيتم مسح جميع التعديلات الحالية.',
        () => {
          this.store.resetToSeed();
          this.render();
        }
      );
    });

    this.confirmOkBtn.addEventListener('click', () => {
      if (this.pendingConfirmAction) {
        this.pendingConfirmAction();
        this.pendingConfirmAction = null;
      }
      this.closeModal('confirm-modal');
    });
  }

  initEmojiPicker() {
    this.emojiPickerEl.innerHTML = '';
    for (const emoji of EMOJI_OPTIONS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'emoji-btn';
      btn.textContent = emoji;
      btn.addEventListener('click', () => {
        this.folderEmojiInput.value = emoji;
        this.updateActiveEmoji(emoji);
      });
      this.emojiPickerEl.appendChild(btn);
    }

    this.folderEmojiInput.addEventListener('input', () => {
      this.updateActiveEmoji(this.folderEmojiInput.value.trim());
    });
  }

  updateActiveEmoji(emoji) {
    this.emojiPickerEl.querySelectorAll('.emoji-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.textContent === emoji);
    });
  }

  initPresetColors() {
    this.presetColorsEl.innerHTML = '';
    for (const theme of PRESET_THEMES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'color-swatch';
      btn.style.backgroundColor = theme.primary;
      btn.title = theme.name;
      btn.dataset.color = theme.primary;
      btn.addEventListener('click', () => {
        this.customColorPicker.value = theme.primary;
        this.customHexInput.value = theme.primary;
        this.selectFolderColor(theme.primary);
      });
      this.presetColorsEl.appendChild(btn);
    }
  }

  selectFolderColor(hex) {
    this.selectedFolderColor = hex;
    this.presetColorsEl.querySelectorAll('.color-swatch').forEach((swatch) => {
      swatch.classList.toggle('active', swatch.dataset.color === hex);
    });
  }

  navigateTo(folderId) {
    this.store.currentFolderId = folderId;
    this.closeFabMenu();
    this.render();
  }

  render() {
    const currentId = this.store.currentFolderId;
    const foldersById = this.store.getFoldersByIdMap();

    // Apply dynamic theme
    const theme = currentId
      ? resolveFolderTheme(currentId, foldersById)
      : DEFAULT_THEME;
    applyTheme(theme);

    // Show/hide "Add Item" in FAB (items belong inside folders)
    this.fabAddItemBtn.classList.toggle('hidden', !currentId);

    this.renderBreadcrumbs(currentId);
    this.renderFolderBanner(currentId);

    const childFolders = this.store.getChildFolders(currentId);
    const items = currentId ? this.store.getItems(currentId) : [];

    this.renderProgressBar(items);
    this.renderFolders(childFolders, foldersById);
    this.renderItems(items);

    const isEmpty = childFolders.length === 0 && items.length === 0;
    this.emptyStateEl.classList.toggle('hidden', !isEmpty);
  }

  renderBreadcrumbs(currentId) {
    const trail = this.store.getBreadcrumbs(currentId);
    this.breadcrumbsEl.innerHTML = '';

    const homeBtn = document.createElement('button');
    homeBtn.type = 'button';
    homeBtn.className = `crumb-btn ${!currentId ? 'active' : ''}`;
    homeBtn.textContent = '🏠 الرئيسية';
    homeBtn.addEventListener('click', () => this.navigateTo(null));
    this.breadcrumbsEl.appendChild(homeBtn);

    trail.forEach((folder, idx) => {
      const sep = document.createElement('span');
      sep.className = 'crumb-sep';
      sep.textContent = '/';
      this.breadcrumbsEl.appendChild(sep);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `crumb-btn ${idx === trail.length - 1 ? 'active' : ''}`;
      btn.textContent = `${folder.emoji} ${folder.name}`;
      btn.addEventListener('click', () => this.navigateTo(folder.id));
      this.breadcrumbsEl.appendChild(btn);
    });
  }

  renderFolderBanner(currentId) {
    if (!currentId) {
      this.folderBannerEl.classList.add('hidden');
      this.folderBannerEl.innerHTML = '';
      return;
    }

    const folder = this.store.getFolder(currentId);
    if (!folder) return;

    this.folderBannerEl.classList.remove('hidden');
    this.folderBannerEl.innerHTML = `
      <div class="folder-banner-info">
        <span class="folder-banner-emoji">${folder.emoji}</span>
        <h2 class="folder-banner-title">${this.escapeHtml(folder.name)}</h2>
      </div>
      <div class="folder-banner-actions">
        <button type="button" class="icon-btn" title="تعديل المجلد" id="banner-edit-folder">✏️</button>
        <button type="button" class="icon-btn danger" title="حذف المجلد" id="banner-delete-folder">🗑️</button>
      </div>
    `;

    document.getElementById('banner-edit-folder').addEventListener('click', () => {
      this.openFolderModal(folder);
    });
    document.getElementById('banner-delete-folder').addEventListener('click', () => {
      this.confirmDeleteFolder(folder);
    });
  }

  renderProgressBar(items) {
    const checklistItems = items.filter((i) => i.type === 'checklist');
    if (checklistItems.length === 0) {
      this.progressSectionEl.classList.add('hidden');
      return;
    }

    const done = checklistItems.filter((i) => i.checked).length;
    const total = checklistItems.length;
    const pct = Math.round((done / total) * 100);

    this.progressSectionEl.classList.remove('hidden');
    this.progressStatsEl.textContent = `${done} / ${total} (${pct}%)`;
    this.progressFillEl.style.width = `${pct}%`;
  }

  renderFolders(folders, foldersById) {
    this.foldersSectionEl.classList.toggle('hidden', folders.length === 0);
    this.foldersGridEl.innerHTML = '';

    for (const folder of folders) {
      const folderTheme = resolveFolderTheme(folder.id, foldersById);
      const count = this.store.getFolderDirectCount(folder.id);

      const card = document.createElement('div');
      card.className = 'folder-card';
      card.style.setProperty('--card-primary', folderTheme.primary);
      card.style.setProperty('--card-accent', folderTheme.accent);

      card.innerHTML = `
        <div class="folder-card-bar"></div>
        <div class="folder-card-top">
          <span class="folder-emoji">${folder.emoji}</span>
          <div class="folder-card-actions">
            <button type="button" class="icon-btn edit-folder-btn" title="تعديل">✏️</button>
            <button type="button" class="icon-btn danger delete-folder-btn" title="حذف">🗑️</button>
          </div>
        </div>
        <h3 class="folder-name">${this.escapeHtml(folder.name)}</h3>
        <div class="folder-meta">${count} ${count === 1 ? 'عنصر' : 'عناصر'}</div>
      `;

      card.addEventListener('click', (e) => {
        if (e.target.closest('.folder-card-actions')) return;
        this.navigateTo(folder.id);
      });

      card.querySelector('.edit-folder-btn').addEventListener('click', () => {
        this.openFolderModal(folder);
      });

      card.querySelector('.delete-folder-btn').addEventListener('click', () => {
        this.confirmDeleteFolder(folder);
      });

      this.foldersGridEl.appendChild(card);
    }
  }

  renderItems(items) {
    this.itemsSectionEl.classList.toggle('hidden', items.length === 0);
    this.itemsListEl.innerHTML = '';

    for (const item of items) {
      const card = document.createElement('div');
      card.className = 'item-card';

      let bodyHtml = '';
      if (item.type === 'checklist') {
        bodyHtml = `
          <label class="item-checklist-row">
            <input type="checkbox" class="item-checkbox" ${item.checked ? 'checked' : ''} />
            <span class="item-title ${item.checked ? 'checked' : ''}">${this.escapeHtml(item.title)}</span>
          </label>
        `;
      } else if (item.type === 'place') {
        const mapBtn = item.url
          ? `<a href="${this.escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" class="item-map-link">📍 فتح في الخرائط</a>`
          : '';
        bodyHtml = `
          <span class="item-badge">📍 مطعم / مكان</span>
          <h4 class="item-title">${this.escapeHtml(item.title)}</h4>
          ${item.details ? `<p class="item-details">${this.escapeHtml(item.details)}</p>` : ''}
          ${mapBtn}
        `;
      } else {
        bodyHtml = `
          <span class="item-badge">📝 ملاحظة / طبخة</span>
          <h4 class="item-title">${this.escapeHtml(item.title)}</h4>
          ${item.details ? `<p class="item-details">${this.escapeHtml(item.details)}</p>` : ''}
        `;
      }

      card.innerHTML = `
        <div class="item-main">${bodyHtml}</div>
        <div class="item-actions">
          <button type="button" class="icon-btn edit-item-btn" title="تعديل">✏️</button>
          <button type="button" class="icon-btn danger delete-item-btn" title="حذف">🗑️</button>
        </div>
      `;

      const checkbox = card.querySelector('.item-checkbox');
      if (checkbox) {
        checkbox.addEventListener('change', () => {
          this.store.toggleItem(item.id);
          this.render();
        });
      }

      card.querySelector('.edit-item-btn').addEventListener('click', () => {
        this.openItemModal(item);
      });

      card.querySelector('.delete-item-btn').addEventListener('click', () => {
        this.store.deleteItem(item.id);
        this.render();
      });

      this.itemsListEl.appendChild(card);
    }
  }

  setCloudStatus(status) {
    if (!this.cloudStatusEl || !this.cloudStatusTextEl) return;
    this.cloudStatusEl.classList.remove('connecting', 'connected', 'error');
    this.cloudStatusEl.classList.add(status);

    if (status === 'connected') {
      this.cloudStatusTextEl.textContent = 'متصل بالسحابة';
    } else if (status === 'error') {
      this.cloudStatusTextEl.textContent = 'تعذر الاتصال';
    } else {
      this.cloudStatusTextEl.textContent = 'جاري الاتصال...';
    }
  }

  toggleFabMenu() {
    const isHidden = this.fabMenuEl.classList.contains('hidden');
    this.fabMenuEl.classList.toggle('hidden', !isHidden);
    this.fabToggleBtn.setAttribute('aria-expanded', String(isHidden));
  }

  closeFabMenu() {
    this.fabMenuEl.classList.add('hidden');
    this.fabToggleBtn.setAttribute('aria-expanded', 'false');
  }

  openFolderModal(folder = null) {
    this.folderIdInput.value = folder ? folder.id : '';
    this.folderModalTitleEl.textContent = folder ? 'تعديل المجلد' : 'مجلد جديد';
    this.folderNameInput.value = folder ? folder.name : '';
    const emoji = folder ? folder.emoji : '📁';
    this.folderEmojiInput.value = emoji;
    this.updateActiveEmoji(emoji);

    const hasParent = folder ? Boolean(folder.parentId) : Boolean(this.store.currentFolderId);
    this.themeInheritHint.classList.toggle('hidden', !hasParent);

    const color = folder ? folder.themeColor : null;
    this.selectFolderColor(color);
    const displayHex = color || DEFAULT_THEME.primary;
    this.customColorPicker.value = displayHex;
    this.customHexInput.value = color || '';

    this.folderModalEl.classList.remove('hidden');
    this.folderNameInput.focus();
  }

  handleFolderSubmit(e) {
    e.preventDefault();
    const id = this.folderIdInput.value;
    const name = this.folderNameInput.value.trim();
    if (!name) return;

    const emoji = this.folderEmojiInput.value.trim() || '📁';
    const themeColor = this.selectedFolderColor;

    if (id) {
      this.store.updateFolder(id, { name, emoji, themeColor });
    } else {
      this.store.addFolder({
        parentId: this.store.currentFolderId,
        name,
        emoji,
        themeColor,
      });
    }

    this.closeModal('folder-modal');
    this.render();
  }

  confirmDeleteFolder(folder) {
    this.openConfirmModal(
      `هل أنت متأكد من حذف مجلد "${folder.name}" وجميع المجلدات والعناصر بداخله؟`,
      () => {
        this.store.deleteFolder(folder.id);
        this.render();
      }
    );
  }

  openItemModal(item = null) {
    this.itemIdInput.value = item ? item.id : '';
    this.itemModalTitleEl.textContent = item ? 'تعديل العنصر' : 'عنصر جديد';
    this.setItemType(item ? item.type : 'checklist');
    this.itemTitleInput.value = item ? item.title : '';
    this.itemUrlInput.value = item ? item.url || '' : '';
    this.itemDetailsInput.value = item ? item.details || '' : '';

    this.itemModalEl.classList.remove('hidden');
    this.itemTitleInput.focus();
  }

  setItemType(type) {
    this.selectedItemType = type;
    this.itemTypeTabsEl.querySelectorAll('.type-tab').forEach((tab) => {
      tab.classList.toggle('active', tab.dataset.type === type);
    });

    if (type === 'checklist') {
      this.itemTitleLabel.textContent = 'اسم الغرض';
      this.itemUrlGroup.classList.add('hidden');
      this.itemDetailsGroup.classList.add('hidden');
    } else if (type === 'place') {
      this.itemTitleLabel.textContent = 'اسم المطعم أو المكان';
      this.itemUrlGroup.classList.remove('hidden');
      this.itemDetailsGroup.classList.remove('hidden');
      this.itemDetailsLabel.textContent = 'ملاحظة قصيرة (مثل: وش نطلب منه)';
    } else {
      this.itemTitleLabel.textContent = 'عنوان الملاحظة أو الطبخة';
      this.itemUrlGroup.classList.add('hidden');
      this.itemDetailsGroup.classList.remove('hidden');
      this.itemDetailsLabel.textContent = 'التفاصيل';
    }
  }

  handleItemSubmit(e) {
    e.preventDefault();
    const id = this.itemIdInput.value;
    const title = this.itemTitleInput.value.trim();
    if (!title) return;

    const payload = {
      type: this.selectedItemType,
      title,
      details: this.itemDetailsInput.value,
      url: this.itemUrlInput.value,
    };

    if (id) {
      this.store.updateItem(id, payload);
    } else {
      this.store.addItem({
        folderId: this.store.currentFolderId,
        ...payload,
      });
    }

    this.closeModal('item-modal');
    this.render();
  }

  openConfirmModal(message, onConfirm) {
    this.confirmMessageEl.textContent = message;
    this.pendingConfirmAction = onConfirm;
    this.confirmModalEl.classList.remove('hidden');
  }

  closeModal(modalId) {
    document.getElementById(modalId)?.classList.add('hidden');
  }

  escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}
