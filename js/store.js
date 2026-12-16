import {
  collection,
  onSnapshot,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  getDocs,
} from 'firebase/firestore';
import { db } from './firebase.js';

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
    this.data = { folders: [], items: [] };
    this.accessKeys = [];
    this.managerPin = null;
    this.managerSessionVersion = 1;
    this.managerUpdatedAt = null;
    this.currentFolderId = null;
    this.foldersCol = collection(db, 'folders');
    this.itemsCol = collection(db, 'items');
    this.accessKeysCol = collection(db, 'access_keys');
    this.managerDocRef = doc(db, 'settings', 'manager');
    this.unsubscribers = [];
  }

  subscribe(onUpdate, onStatusChange) {
    let foldersReady = false;
    let itemsReady = false;

    const notifyIfReady = () => {
      if (foldersReady && itemsReady) {
        onStatusChange?.('connected');
      }
      onUpdate?.();
    };

    const unsubFolders = onSnapshot(
      this.foldersCol,
      (snapshot) => {
        this.data.folders = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        foldersReady = true;
        notifyIfReady();
      },
      (error) => {
        console.error('Firestore folders listener error:', error);
        onStatusChange?.('error');
      }
    );

    const unsubItems = onSnapshot(
      this.itemsCol,
      (snapshot) => {
        this.data.items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        itemsReady = true;
        notifyIfReady();
      },
      (error) => {
        console.error('Firestore items listener error:', error);
        onStatusChange?.('error');
      }
    );

    const unsubManager = onSnapshot(
      this.managerDocRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const d = snapshot.data();
          this.managerPin = d.pin || null;
          this.managerSessionVersion = typeof d.sessionVersion === 'number' ? d.sessionVersion : 1;
          this.managerUpdatedAt = d.updatedAt || null;
        } else {
          this.managerPin = null;
          this.managerSessionVersion = 1;
          this.managerUpdatedAt = null;
        }
        onUpdate?.();
      },
      (error) => {
        console.error('Firestore manager listener error:', error);
      }
    );

    const unsubKeys = onSnapshot(
      this.accessKeysCol,
      (snapshot) => {
        this.accessKeys = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        onUpdate?.();
      },
      (error) => {
        console.error('Firestore access_keys listener error:', error);
      }
    );

    this.unsubscribers = [unsubFolders, unsubItems, unsubManager, unsubKeys];
  }

  async resetToSeed() {
    const batch = writeBatch(db);

    const [foldersSnap, itemsSnap] = await Promise.all([
      getDocs(this.foldersCol),
      getDocs(this.itemsCol),
    ]);

    foldersSnap.forEach((d) => batch.delete(d.ref));
    itemsSnap.forEach((d) => batch.delete(d.ref));

    const seed = getSeedData();
    for (const f of seed.folders) {
      const { id, ...rest } = f;
      batch.set(doc(this.foldersCol, id), rest);
    }
    for (const i of seed.items) {
      const { id, ...rest } = i;
      batch.set(doc(this.itemsCol, id), rest);
    }

    this.currentFolderId = null;
    await batch.commit();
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
    return this.data.folders.filter((f) => (f.parentId || null) === (parentId || null));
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

  async addFolder({ parentId, name, emoji, themeColor }) {
    const id = createId('f');
    const folder = {
      parentId: parentId || null,
      name: name.trim(),
      emoji: (emoji || '📁').trim(),
      themeColor: themeColor || null,
    };
    await setDoc(doc(this.foldersCol, id), folder);
    return { id, ...folder };
  }

  async updateFolder(id, { name, emoji, themeColor }) {
    await updateDoc(doc(this.foldersCol, id), {
      name: name.trim(),
      emoji: (emoji || '📁').trim(),
      themeColor: themeColor || null,
    });
  }

  async deleteFolder(id) {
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

    const batch = writeBatch(db);
    for (const folderId of toDelete) {
      batch.delete(doc(this.foldersCol, folderId));
    }
    for (const item of this.data.items) {
      if (toDelete.has(item.folderId)) {
        batch.delete(doc(this.itemsCol, item.id));
      }
    }

    if (this.currentFolderId && toDelete.has(this.currentFolderId)) {
      this.currentFolderId = null;
    }
    await batch.commit();
  }

  async addItem({ folderId, type, title, details, url }) {
    const id = createId('i');
    const item = {
      folderId,
      type,
      title: title.trim(),
      details: (details || '').trim(),
      url: (url || '').trim(),
      checked: false,
    };
    await setDoc(doc(this.itemsCol, id), item);
    return { id, ...item };
  }

  async updateItem(id, { type, title, details, url }) {
    await updateDoc(doc(this.itemsCol, id), {
      type,
      title: title.trim(),
      details: (details || '').trim(),
      url: (url || '').trim(),
    });
  }

  async toggleItem(id) {
    const item = this.data.items.find((i) => i.id === id);
    if (!item) return;
    await updateDoc(doc(this.itemsCol, id), {
      checked: !item.checked,
    });
  }

  async deleteItem(id) {
    await deleteDoc(doc(this.itemsCol, id));
  }

  async setManagerPin(pin) {
    const now = new Date().toISOString();
    await setDoc(this.managerDocRef, {
      pin,
      sessionVersion: 1,
      updatedAt: now,
    });
    return 1;
  }

  async updateManagerPinAndBumpSession(newPin) {
    const nextVersion = (this.managerSessionVersion || 1) + 1;
    const now = new Date().toISOString();
    await setDoc(this.managerDocRef, {
      pin: newPin,
      sessionVersion: nextVersion,
      updatedAt: now,
    });
    return nextVersion;
  }

  async bumpManagerSessionVersion() {
    const nextVersion = (this.managerSessionVersion || 1) + 1;
    const now = new Date().toISOString();
    await updateDoc(this.managerDocRef, {
      sessionVersion: nextVersion,
      updatedAt: now,
    });
    return nextVersion;
  }

  async addAccessKey({ name, code, role, allowedFolderId }) {
    const id = createId('k');
    const payload = {
      name: name.trim(),
      code: code.trim().toLowerCase(),
      role,
      allowedFolderId: role === 'edit_folder' ? allowedFolderId || null : null,
    };
    await setDoc(doc(this.accessKeysCol, id), payload);
    return { id, ...payload };
  }

  async updateAccessKey(id, { name, code, role, allowedFolderId }) {
    await updateDoc(doc(this.accessKeysCol, id), {
      name: name.trim(),
      code: code.trim().toLowerCase(),
      role,
      allowedFolderId: role === 'edit_folder' ? allowedFolderId || null : null,
    });
  }

  async deleteAccessKey(id) {
    await deleteDoc(doc(this.accessKeysCol, id));
  }

  isFolderDescendantOrSelf(folderId, targetRootId) {
    if (!folderId || !targetRootId) return false;
    const map = this.getFoldersByIdMap();
    let current = map[folderId];
    const visited = new Set();
    while (current && !visited.has(current.id)) {
      if (current.id === targetRootId) return true;
      visited.add(current.id);
      current = current.parentId ? map[current.parentId] : null;
    }
    return false;
  }
}
