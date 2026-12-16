const STORAGE_KEY = 'tlaate_app_data_v1';

function createId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getSeedData() {
  return {
    folders: [
      { id: 'f_sea', parentId: null, name: 'رحلة البحر', emoji: '🌊', themeColor: '#0284C7' },
      { id: 'f_jeddah', parentId: 'f_sea', name: 'جدة', emoji: '🏙️', themeColor: null },
      { id: 'f_jeddah_food', parentId: 'f_jeddah', name: 'مطاعم وكافيهات', emoji: '🍽️', themeColor: null },
      { id: 'f_jeddah_fish', parentId: 'f_jeddah', name: 'أغراض الصيد', emoji: '🎣', themeColor: null },

      { id: 'f_hada', parentId: null, name: 'رحلة الهدا', emoji: '⛰️', themeColor: '#EA580C' },
      { id: 'f_hada_cook', parentId: 'f_hada', name: 'طبخات ومقاضي', emoji: '🍲', themeColor: null },
      { id: 'f_hada_camp', parentId: 'f_hada', name: 'معدات الخيمة', emoji: '⛺', themeColor: null },
    ],
    items: [
      {
        id: 'i_1',
        folderId: 'f_jeddah_food',
        type: 'place',
        title: 'مطعم ومقهى شاطئ أبحر',
        details: 'نطلب سمك حريد مشوي، جمبري، وعصير ليمون بالنعناع وقت الغروب.',
        url: 'https://maps.google.com/?q=Obhur+Jeddah',
        checked: false,
      },
      {
        id: 'i_2',
        folderId: 'f_jeddah_food',
        type: 'note',
        title: 'أوقات الزيارة المناسبة',
        details: 'يفضل الوصول قبل الساعة 5:00 عصراً لحجز جلسة مطلة على البحر مباشرة.',
        url: '',
        checked: false,
      },
      {
        id: 'i_3',
        folderId: 'f_jeddah_fish',
        type: 'checklist',
        title: 'سنارة',
        details: '',
        url: '',
        checked: true,
      },
      {
        id: 'i_4',
        folderId: 'f_jeddah_fish',
        type: 'checklist',
        title: 'طعم',
        details: '',
        url: '',
        checked: false,
      },
      {
        id: 'i_5',
        folderId: 'f_jeddah_fish',
        type: 'checklist',
        title: 'فرشة',
        details: '',
        url: '',
        checked: true,
      },
      {
        id: 'i_6',
        folderId: 'f_jeddah_fish',
        type: 'checklist',
        title: 'ملابس بحر',
        details: '',
        url: '',
        checked: false,
      },
      {
        id: 'i_7',
        folderId: 'f_jeddah_fish',
        type: 'checklist',
        title: 'غاز',
        details: '',
        url: '',
        checked: false,
      },
      {
        id: 'i_8',
        folderId: 'f_jeddah_fish',
        type: 'checklist',
        title: 'علبة موية',
        details: '',
        url: '',
        checked: true,
      },
      {
        id: 'i_9',
        folderId: 'f_hada_cook',
        type: 'note',
        title: 'كبسة حاشي على الحطب',
        details: 'المقادير: لحم حاشي، رز بسمتي، بصل، طماطم، بهارات صحيحة، لومي، فلفل حار.\nالطريقة: نحمس البصل والبهارات، نضيف اللحم 35 دقيقة، ثم نكبس الرز على نار هادئة 20 دقيقة.',
        url: '',
        checked: false,
      },
      {
        id: 'i_10',
        folderId: 'f_hada_camp',
        type: 'checklist',
        title: 'خيمة',
        details: '',
        url: '',
        checked: true,
      },
      {
        id: 'i_11',
        folderId: 'f_hada_camp',
        type: 'checklist',
        title: 'حطب',
        details: '',
        url: '',
        checked: false,
      },
      {
        id: 'i_12',
        folderId: 'f_hada_camp',
        type: 'checklist',
        title: 'عدة شاي وقهوة',
        details: '',
        url: '',
        checked: true,
      },
    ],
  };
}

export class Store {
  constructor() {
    this.data = this.load();
    this.currentFolderId = null;
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.folders) && Array.isArray(parsed.items)) {
          return parsed;
        }
      }
    } catch {
      // Fallback to seed data if storage is corrupted or unavailable
    }
    const seed = getSeedData();
    this.save(seed);
    return seed;
  }

  save(data = this.data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors
    }
  }

  resetToSeed() {
    this.data = getSeedData();
    this.currentFolderId = null;
    this.save();
  }

  getFoldersByIdMap() {
    const map = {};
    for (const f of this.data.folders) {
      map[f.id] = f;
    }
    return map;
  }

  getFolder(id) {
    return this.data.folders.find((f) => f.id === id) || null;
  }

  getChildFolders(parentId) {
    return this.data.folders.filter((f) => f.parentId === parentId);
  }

  getItems(folderId) {
    return this.data.items.filter((i) => i.folderId === folderId);
  }

  getFolderDirectCount(folderId) {
    const childFolders = this.getChildFolders(folderId).length;
    const childItems = this.getItems(folderId).length;
    return childFolders + childItems;
  }

  getBreadcrumbs(folderId) {
    const map = this.getFoldersByIdMap();
    const trail = [];
    let current = folderId ? map[folderId] : null;
    const visited = new Set();

    while (current && !visited.has(current.id)) {
      visited.add(current.id);
      trail.unshift(current);
      current = current.parentId ? map[current.parentId] : null;
    }
    return trail;
  }

  addFolder({ parentId, name, emoji, themeColor }) {
    const folder = {
      id: createId('f'),
      parentId: parentId || null,
      name: name.trim(),
      emoji: (emoji || '📁').trim(),
      themeColor: themeColor || null,
    };
    this.data.folders.push(folder);
    this.save();
    return folder;
  }

  updateFolder(id, { name, emoji, themeColor }) {
    const folder = this.getFolder(id);
    if (!folder) return null;
    folder.name = name.trim();
    folder.emoji = (emoji || '📁').trim();
    folder.themeColor = themeColor || null;
    this.save();
    return folder;
  }

  deleteFolder(id) {
    const toDelete = new Set([id]);
    let added = true;
    while (added) {
      added = false;
      for (const f of this.data.folders) {
        if (f.parentId && toDelete.has(f.parentId) && !toDelete.has(f.id)) {
          toDelete.add(f.id);
          added = true;
        }
      }
    }

    this.data.folders = this.data.folders.filter((f) => !toDelete.has(f.id));
    this.data.items = this.data.items.filter((i) => !toDelete.has(i.folderId));
    if (this.currentFolderId && toDelete.has(this.currentFolderId)) {
      this.currentFolderId = null;
    }
    this.save();
  }

  addItem({ folderId, type, title, details, url }) {
    const item = {
      id: createId('i'),
      folderId,
      type,
      title: title.trim(),
      details: (details || '').trim(),
      url: (url || '').trim(),
      checked: false,
    };
    this.data.items.push(item);
    this.save();
    return item;
  }

  updateItem(id, { type, title, details, url }) {
    const item = this.data.items.find((i) => i.id === id);
    if (!item) return null;
    item.type = type;
    item.title = title.trim();
    item.details = (details || '').trim();
    item.url = (url || '').trim();
    this.save();
    return item;
  }

  toggleItem(id) {
    const item = this.data.items.find((i) => i.id === id);
    if (!item) return null;
    item.checked = !item.checked;
    this.save();
    return item;
  }

  deleteItem(id) {
    this.data.items = this.data.items.filter((i) => i.id !== id);
    this.save();
  }
}
