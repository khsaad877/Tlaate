import {
  PRESET_THEMES,
  DEFAULT_THEME,
  normalizeHex,
  resolveFolderTheme,
  applyTheme,
} from './themes.js';

const EMOJI_OPTIONS = ['📁', '🌊', '⛰️', '🏕️', '🍽️', '🎣', '🏙️', '🚗', '☕', '🍲', '🌙', '🧭'];
const LS_KEY_CODE = 'tlaate_access_key';
const LS_MANAGER_SESSION = 'tlaate_manager_session';
const LS_PIN_ATTEMPTS = 'tlaate_pin_attempts';
const LS_PIN_LOCK_UNTIL = 'tlaate_pin_lock_until';
const MAX_PIN_ATTEMPTS = 5;
const LOCKOUT_MS = 5 * 60 * 1000;

export class UI {
  constructor(store) {
    this.store = store;
    this.selectedFolderColor = null;
    this.selectedItemType = 'checklist';
    this.pendingConfirmAction = null;

    this.initAuthFromUrlAndStorage();
    this.cacheElements();
    this.bindEvents();
    this.initEmojiPicker();
    this.initPresetColors();
  }

  initAuthFromUrlAndStorage() {
    const params = new URLSearchParams(window.location.search);
    const urlKey = params.get('key');
    if (urlKey) {
      const normalized = urlKey.trim().toLowerCase();
      localStorage.setItem(LS_KEY_CODE, normalized);
      this.savedAccessKey = normalized;
    } else {
      this.savedAccessKey = localStorage.getItem(LS_KEY_CODE) || null;
    }
    try {
      const raw = localStorage.getItem(LS_MANAGER_SESSION);
      this.savedManagerSession = raw ? JSON.parse(raw) : null;
    } catch {
      this.savedManagerSession = null;
    }
    this.lockoutTimerId = null;
  }

  getPermissions() {
    const isManager = Boolean(
      this.store.managerPin &&
      this.savedManagerSession &&
      this.savedManagerSession.pin === this.store.managerPin &&
      this.savedManagerSession.sessionVersion === this.store.managerSessionVersion
    );
    const activeKey = !isManager && this.savedAccessKey
      ? this.store.accessKeys.find((k) => k.code === this.savedAccessKey) || null
      : null;

    const isCoManager = activeKey?.role === 'co_manager';

    const canEditIn = (folderId) => {
      if (isManager || isCoManager) return true;
      if (!activeKey) return false;
      if (activeKey.role === 'edit_all') return true;
      if (activeKey.role === 'edit_folder') {
        return this.store.isFolderDescendantOrSelf(folderId, activeKey.allowedFolderId);
      }
      return false;
    };

    return {
      isManager,
      activeKey,
      canManagePermissions: isManager,
      canResetSeed: isManager,
      canAddFolderIn: (folderId) => canEditIn(folderId),
      canAddItemIn: (folderId) => Boolean(folderId) && canEditIn(folderId),
      canEditFolder: (folder) => {
        if (isManager || isCoManager) return true;
        if (!activeKey) return false;
        if (activeKey.role === 'edit_all') return true;
        if (activeKey.role === 'edit_folder') {
          return (
            folder.id !== activeKey.allowedFolderId &&
            this.store.isFolderDescendantOrSelf(folder.id, activeKey.allowedFolderId)
          );
        }
        return false;
      },
      canDeleteFolder: (folder) => {
        if (isManager || isCoManager) return true;
        if (!activeKey) return false;
        if (activeKey.role === 'edit_all') return folder.parentId !== null;
        if (activeKey.role === 'edit_folder') {
          return (
            folder.id !== activeKey.allowedFolderId &&
            this.store.isFolderDescendantOrSelf(folder.id, activeKey.allowedFolderId)
          );
        }
        return false;
      },
      canEditItemIn: (folderId) => Boolean(folderId) && canEditIn(folderId),
    };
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
    this.roleBadgeEl = document.getElementById('role-badge');
    this.roleBadgeTextEl = document.getElementById('role-badge-text');
    this.roleExitBtn = document.getElementById('role-exit-btn');
    this.openPermissionsBtn = document.getElementById('open-permissions-btn');
    this.managerModeBtn = document.getElementById('manager-mode-btn');

    // Manager Modal
    this.managerModalEl = document.getElementById('manager-modal');
    this.managerModalTitleEl = document.getElementById('manager-modal-title');
    this.managerModalDescEl = document.getElementById('manager-modal-desc');
    this.managerFormEl = document.getElementById('manager-form');
    this.managerPinInput = document.getElementById('manager-pin-input');
    this.managerPinErrorEl = document.getElementById('manager-pin-error');
    this.managerLockoutMsgEl = document.getElementById('manager-lockout-msg');
    this.managerSubmitBtn = document.getElementById('manager-submit-btn');
    this.appToastEl = document.getElementById('app-toast');

    // Permissions Modal
    this.permissionsModalEl = document.getElementById('permissions-modal');
    this.accessKeyFormEl = document.getElementById('access-key-form');
    this.keyIdInput = document.getElementById('key-id-input');
    this.keyNameInput = document.getElementById('key-name-input');
    this.keyCodeInput = document.getElementById('key-code-input');
    this.keyRoleSelect = document.getElementById('key-role-select');
    this.keyFolderGroup = document.getElementById('key-folder-group');
    this.keyFolderSelect = document.getElementById('key-folder-select');
    this.keyCancelEditBtn = document.getElementById('key-cancel-edit-btn');
    this.keySubmitBtn = document.getElementById('key-submit-btn');
    this.accessKeysListEl = document.getElementById('access-keys-list');
    this.sessionInfoBarEl = document.getElementById('session-info-bar');
    this.changePinFormEl = document.getElementById('change-pin-form');
    this.newManagerPinInput = document.getElementById('new-manager-pin-input');
    this.kickOtherDevicesBtn = document.getElementById('kick-other-devices-btn');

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

    this.managerModeBtn.addEventListener('click', () => this.openManagerModal());
    this.managerFormEl.addEventListener('submit', (e) => this.handleManagerSubmit(e));

    this.openPermissionsBtn.addEventListener('click', () => this.openPermissionsModal());
    this.keyRoleSelect.addEventListener('change', () => {
      this.keyFolderGroup.classList.toggle('hidden', this.keyRoleSelect.value !== 'edit_folder');
    });
    this.accessKeyFormEl.addEventListener('submit', (e) => this.handleAccessKeySubmit(e));
    this.keyCancelEditBtn.addEventListener('click', () => this.resetAccessKeyForm());

    this.roleExitBtn.addEventListener('click', () => {
      localStorage.removeItem(LS_MANAGER_SESSION);
      localStorage.removeItem(LS_KEY_CODE);
      this.savedManagerSession = null;
      this.savedAccessKey = null;
      if (window.location.search.includes('key=')) {
        const url = new URL(window.location.href);
        url.searchParams.delete('key');
        window.history.replaceState({}, '', url.toString());
      }
      this.render();
    });

    this.changePinFormEl.addEventListener('submit', (e) => this.handleChangePinSubmit(e));
    this.kickOtherDevicesBtn.addEventListener('click', () => this.handleKickOtherDevices());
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
    // Real-time session kick check if manager sessionVersion changed in Firestore
    if (
      this.savedManagerSession &&
      this.store.managerPin &&
      this.savedManagerSession.sessionVersion !== this.store.managerSessionVersion
    ) {
      localStorage.removeItem(LS_MANAGER_SESSION);
      this.savedManagerSession = null;
      this.closeModal('permissions-modal');
      this.showToast('تم إنهاء جلسة القائد من جهاز آخر');
    }

    const currentId = this.store.currentFolderId;
    const foldersById = this.store.getFoldersByIdMap();
    const perms = this.getPermissions();

    // Apply dynamic theme
    const theme = currentId
      ? resolveFolderTheme(currentId, foldersById)
      : DEFAULT_THEME;
    applyTheme(theme);

    this.renderRoleBadge(perms);

    // Show/hide FAB & its options based on permissions
    const canAddFolder = perms.canAddFolderIn(currentId);
    const canAddItem = perms.canAddItemIn(currentId);
    this.fabToggleBtn.classList.toggle('hidden', !canAddFolder && !canAddItem);
    this.fabAddFolderBtn.classList.toggle('hidden', !canAddFolder);
    this.fabAddItemBtn.classList.toggle('hidden', !canAddItem);
    this.resetDataBtn.classList.toggle('hidden', !perms.canResetSeed);

    this.renderBreadcrumbs(currentId);
    this.renderFolderBanner(currentId, perms);

    const childFolders = this.store.getChildFolders(currentId);
    const items = currentId ? this.store.getItems(currentId) : [];

    this.renderProgressBar(items);
    this.renderFolders(childFolders, foldersById, perms);
    this.renderItems(items, currentId, perms);

    const isEmpty = childFolders.length === 0 && items.length === 0;
    this.emptyStateEl.classList.toggle('hidden', !isEmpty);

    if (!this.permissionsModalEl.classList.contains('hidden')) {
      this.renderAccessKeysList();
      this.renderSessionInfoBar();
    }
  }

  renderRoleBadge(perms) {
    this.roleBadgeEl.classList.remove('manager', 'editor');
    this.openPermissionsBtn.classList.toggle('hidden', !perms.canManagePermissions);

    if (perms.isManager) {
      this.roleBadgeEl.classList.add('manager');
      this.roleBadgeTextEl.textContent = 'قائد 👑';
      this.roleExitBtn.classList.remove('hidden');
    } else if (perms.activeKey) {
      if (perms.activeKey.role !== 'view') {
        this.roleBadgeEl.classList.add('editor');
      }
      this.roleBadgeTextEl.textContent = `صلاحية: ${perms.activeKey.name}`;
      this.roleExitBtn.classList.remove('hidden');
    } else {
      this.roleBadgeTextEl.textContent = 'مشاهدة فقط';
      this.roleExitBtn.classList.add('hidden');
    }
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

  renderFolderBanner(currentId, perms) {
    if (!currentId) {
      this.folderBannerEl.classList.add('hidden');
      this.folderBannerEl.innerHTML = '';
      return;
    }

    const folder = this.store.getFolder(currentId);
    if (!folder) return;

    const canEdit = perms.canEditFolder(folder);
    const canDelete = perms.canDeleteFolder(folder);

    this.folderBannerEl.classList.remove('hidden');
    this.folderBannerEl.innerHTML = `
      <div class="folder-banner-info">
        <span class="folder-banner-emoji">${folder.emoji}</span>
        <h2 class="folder-banner-title">${this.escapeHtml(folder.name)}</h2>
      </div>
      <div class="folder-banner-actions">
        ${canEdit ? '<button type="button" class="icon-btn" title="تعديل المجلد" id="banner-edit-folder">✏️</button>' : ''}
        ${canDelete ? '<button type="button" class="icon-btn danger" title="حذف المجلد" id="banner-delete-folder">🗑️</button>' : ''}
      </div>
    `;

    document.getElementById('banner-edit-folder')?.addEventListener('click', () => {
      this.openFolderModal(folder);
    });
    document.getElementById('banner-delete-folder')?.addEventListener('click', () => {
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

  renderFolders(folders, foldersById, perms) {
    this.foldersSectionEl.classList.toggle('hidden', folders.length === 0);
    this.foldersGridEl.innerHTML = '';

    for (const folder of folders) {
      const folderTheme = resolveFolderTheme(folder.id, foldersById);
      const count = this.store.getFolderDirectCount(folder.id);
      const canEdit = perms.canEditFolder(folder);
      const canDelete = perms.canDeleteFolder(folder);

      const card = document.createElement('div');
      card.className = 'folder-card';
      card.style.setProperty('--card-primary', folderTheme.primary);
      card.style.setProperty('--card-accent', folderTheme.accent);

      card.innerHTML = `
        <div class="folder-card-bar"></div>
        <div class="folder-card-top">
          <span class="folder-emoji">${folder.emoji}</span>
          <div class="folder-card-actions">
            ${canEdit ? '<button type="button" class="icon-btn edit-folder-btn" title="تعديل">✏️</button>' : ''}
            ${canDelete ? '<button type="button" class="icon-btn danger delete-folder-btn" title="حذف">🗑️</button>' : ''}
          </div>
        </div>
        <h3 class="folder-name">${this.escapeHtml(folder.name)}</h3>
        <div class="folder-meta">${count} ${count === 1 ? 'عنصر' : 'عناصر'}</div>
      `;

      card.addEventListener('click', (e) => {
        if (e.target.closest('.folder-card-actions')) return;
        this.navigateTo(folder.id);
      });

      card.querySelector('.edit-folder-btn')?.addEventListener('click', () => {
        this.openFolderModal(folder);
      });

      card.querySelector('.delete-folder-btn')?.addEventListener('click', () => {
        this.confirmDeleteFolder(folder);
      });

      this.foldersGridEl.appendChild(card);
    }
  }

  renderItems(items, currentId, perms) {
    this.itemsSectionEl.classList.toggle('hidden', items.length === 0);
    this.itemsListEl.innerHTML = '';
    const canEdit = perms.canEditItemIn(currentId);

    for (const item of items) {
      const card = document.createElement('div');
      card.className = 'item-card';

      let bodyHtml = '';
      if (item.type === 'checklist') {
        bodyHtml = `
          <label class="item-checklist-row">
            <input type="checkbox" class="item-checkbox" ${item.checked ? 'checked' : ''} ${canEdit ? '' : 'disabled'} />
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
        ${canEdit ? `
        <div class="item-actions">
          <button type="button" class="icon-btn edit-item-btn" title="تعديل">✏️</button>
          <button type="button" class="icon-btn danger delete-item-btn" title="حذف">🗑️</button>
        </div>` : ''}
      `;

      const checkbox = card.querySelector('.item-checkbox');
      if (checkbox && canEdit) {
        checkbox.addEventListener('change', () => {
          this.store.toggleItem(item.id);
        });
      }

      card.querySelector('.edit-item-btn')?.addEventListener('click', () => {
        this.openItemModal(item);
      });

      card.querySelector('.delete-item-btn')?.addEventListener('click', () => {
        this.store.deleteItem(item.id);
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

  showToast(message) {
    if (!this.appToastEl) return;
    this.appToastEl.textContent = message;
    this.appToastEl.classList.remove('hidden');
    clearTimeout(this.toastTimeoutId);
    this.toastTimeoutId = setTimeout(() => {
      this.appToastEl.classList.add('hidden');
    }, 4500);
  }

  saveManagerSessionLocal(pin, sessionVersion) {
    const session = { pin, sessionVersion };
    this.savedManagerSession = session;
    localStorage.setItem(LS_MANAGER_SESSION, JSON.stringify(session));
  }

  updateLockoutUI() {
    const lockUntil = Number(localStorage.getItem(LS_PIN_LOCK_UNTIL) || 0);
    const remaining = lockUntil - Date.now();
    if (remaining > 0) {
      const mins = Math.floor(remaining / 60000);
      const secs = Math.floor((remaining % 60000) / 1000);
      const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      this.managerLockoutMsgEl.textContent = `تم قفل الدخول مؤقتاً بسبب كثرة المحاولات الخاطئة. المتبقي: ${formatted}`;
      this.managerLockoutMsgEl.classList.remove('hidden');
      this.managerSubmitBtn.disabled = true;
      return true;
    } else {
      localStorage.removeItem(LS_PIN_LOCK_UNTIL);
      this.managerLockoutMsgEl.classList.add('hidden');
      this.managerSubmitBtn.disabled = false;
      if (this.lockoutTimerId) {
        clearInterval(this.lockoutTimerId);
        this.lockoutTimerId = null;
      }
      return false;
    }
  }

  openManagerModal() {
    this.managerPinInput.value = '';
    this.managerPinErrorEl.classList.add('hidden');
    if (!this.store.managerPin) {
      this.managerModalTitleEl.textContent = 'تعيين رمز القائد السري';
      this.managerModalDescEl.textContent = 'لم يتم تعيين رمز القائد بعد. أدخل رمزاً سرياً جديداً لحفظه في السحابة.';
    } else {
      this.managerModalTitleEl.textContent = 'تفعيل وضع القائد';
      this.managerModalDescEl.textContent = 'أدخل رمز القائد السري للحصول على كامل الصلاحيات وإدارة مفاتيح الوصول.';
    }
    this.managerModalEl.classList.remove('hidden');
    if (this.updateLockoutUI() && !this.lockoutTimerId) {
      this.lockoutTimerId = setInterval(() => this.updateLockoutUI(), 1000);
    }
    this.managerPinInput.focus();
  }

  async handleManagerSubmit(e) {
    e.preventDefault();
    if (this.updateLockoutUI()) return;

    const pin = this.managerPinInput.value.trim();
    if (!pin) return;

    if (!this.store.managerPin) {
      const version = await this.store.setManagerPin(pin);
      localStorage.removeItem(LS_PIN_ATTEMPTS);
      this.saveManagerSessionLocal(pin, version);
      this.closeModal('manager-modal');
      this.render();
    } else if (pin === this.store.managerPin) {
      localStorage.removeItem(LS_PIN_ATTEMPTS);
      this.saveManagerSessionLocal(pin, this.store.managerSessionVersion);
      this.closeModal('manager-modal');
      this.render();
    } else {
      const attempts = Number(localStorage.getItem(LS_PIN_ATTEMPTS) || 0) + 1;
      localStorage.setItem(LS_PIN_ATTEMPTS, String(attempts));
      this.managerPinErrorEl.classList.remove('hidden');
      if (attempts >= MAX_PIN_ATTEMPTS) {
        localStorage.setItem(LS_PIN_LOCK_UNTIL, String(Date.now() + LOCKOUT_MS));
        localStorage.removeItem(LS_PIN_ATTEMPTS);
        this.updateLockoutUI();
        if (!this.lockoutTimerId) {
          this.lockoutTimerId = setInterval(() => this.updateLockoutUI(), 1000);
        }
      }
    }
  }

  openPermissionsModal() {
    this.resetAccessKeyForm();
    this.populateFolderSelect();
    this.renderAccessKeysList();
    this.renderSessionInfoBar();
    this.permissionsModalEl.classList.remove('hidden');
  }

  renderSessionInfoBar() {
    if (!this.sessionInfoBarEl) return;
    const version = this.store.managerSessionVersion || 1;
    const updatedStr = this.store.managerUpdatedAt
      ? new Date(this.store.managerUpdatedAt).toLocaleString('ar-SA')
      : 'غير متوفر';
    this.sessionInfoBarEl.innerHTML = `
      <div><strong>الجلسة الحالية:</strong> #${version}</div>
      <div><strong>آخر تحديث للرمز:</strong> ${this.escapeHtml(updatedStr)}</div>
    `;
  }

  async handleChangePinSubmit(e) {
    e.preventDefault();
    const newPin = this.newManagerPinInput.value.trim();
    if (!newPin) return;
    const nextVersion = await this.store.updateManagerPinAndBumpSession(newPin);
    this.saveManagerSessionLocal(newPin, nextVersion);
    this.newManagerPinInput.value = '';
    this.showToast('تم حفظ الرمز الجديد وطرد باقي الأجهزة');
    this.render();
  }

  async handleKickOtherDevices() {
    const nextVersion = await this.store.bumpManagerSessionVersion();
    this.saveManagerSessionLocal(this.store.managerPin, nextVersion);
    this.showToast('تم طرد باقي الأجهزة فوراً');
    this.render();
  }

  populateFolderSelect() {
    this.keyFolderSelect.innerHTML = '';
    for (const f of this.store.data.folders) {
      const opt = document.createElement('option');
      opt.value = f.id;
      opt.textContent = `${f.emoji} ${f.name}`;
      this.keyFolderSelect.appendChild(opt);
    }
  }

  resetAccessKeyForm() {
    this.keyIdInput.value = '';
    this.keyNameInput.value = '';
    this.keyCodeInput.value = '';
    this.keyRoleSelect.value = 'view';
    this.keyFolderGroup.classList.add('hidden');
    this.keySubmitBtn.textContent = 'إضافة مفتاح';
    this.keyCancelEditBtn.classList.add('hidden');
  }

  async handleAccessKeySubmit(e) {
    e.preventDefault();
    const id = this.keyIdInput.value;
    const payload = {
      name: this.keyNameInput.value,
      code: this.keyCodeInput.value,
      role: this.keyRoleSelect.value,
      allowedFolderId: this.keyFolderSelect.value,
    };

    if (id) {
      await this.store.updateAccessKey(id, payload);
    } else {
      await this.store.addAccessKey(payload);
    }
    this.resetAccessKeyForm();
  }

  renderAccessKeysList() {
    this.accessKeysListEl.innerHTML = '';
    if (this.store.accessKeys.length === 0) {
      this.accessKeysListEl.innerHTML = '<p class="form-hint">لا توجد مفاتيح وصول مضافة حالياً.</p>';
      return;
    }

    const foldersById = this.store.getFoldersByIdMap();
    const roleLabels = {
      view: 'مشاهدة فقط',
      edit_all: 'تعديل الكل',
      edit_folder: 'تعديل مجلد محدد',
      co_manager: 'مساعد قائد',
    };

    for (const k of this.store.accessKeys) {
      const folderName = k.role === 'edit_folder' && k.allowedFolderId && foldersById[k.allowedFolderId]
        ? ` (${foldersById[k.allowedFolderId].name})`
        : '';

      const card = document.createElement('div');
      card.className = 'access-key-card';
      card.innerHTML = `
        <div class="access-key-info">
          <div class="access-key-name">${this.escapeHtml(k.name)}</div>
          <div class="access-key-meta">الرمز: <code>${this.escapeHtml(k.code)}</code> • ${roleLabels[k.role] || k.role}${this.escapeHtml(folderName)}</div>
        </div>
        <div class="access-key-actions">
          <button type="button" class="copy-link-btn">نسخ الرابط المباشر</button>
          <button type="button" class="icon-btn edit-key-btn" title="تعديل">✏️</button>
          <button type="button" class="icon-btn danger delete-key-btn" title="حذف">🗑️</button>
        </div>
      `;

      const copyBtn = card.querySelector('.copy-link-btn');
      copyBtn.addEventListener('click', async () => {
        const link = `${window.location.origin}/?key=${encodeURIComponent(k.code)}`;
        try {
          await navigator.clipboard.writeText(link);
          copyBtn.textContent = 'تم النسخ ✓';
          setTimeout(() => {
            copyBtn.textContent = 'نسخ الرابط المباشر';
          }, 1500);
        } catch {
          prompt('انسخ الرابط المباشر:', link);
        }
      });

      card.querySelector('.edit-key-btn').addEventListener('click', () => {
        this.keyIdInput.value = k.id;
        this.keyNameInput.value = k.name;
        this.keyCodeInput.value = k.code;
        this.keyRoleSelect.value = k.role;
        this.keyFolderGroup.classList.toggle('hidden', k.role !== 'edit_folder');
        if (k.allowedFolderId) {
          this.keyFolderSelect.value = k.allowedFolderId;
        }
        this.keySubmitBtn.textContent = 'حفظ التعديل';
        this.keyCancelEditBtn.classList.remove('hidden');
      });

      card.querySelector('.delete-key-btn').addEventListener('click', () => {
        this.store.deleteAccessKey(k.id);
      });

      this.accessKeysListEl.appendChild(card);
    }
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
