export const PRESET_THEMES = [
  {
    id: 'default',
    name: 'طلعاتي (الافتراضي)',
    primary: '#0F172A',
    bg: '#F8FAFC',
    accent: '#3B82F6',
    surface: '#FFFFFF',
  },
  {
    id: 'sea',
    name: 'ثيم البحر',
    primary: '#0284C7',
    bg: '#F0F9FF',
    accent: '#0EA5E9',
    surface: '#FFFFFF',
  },
  {
    id: 'hada',
    name: 'ثيم الهدا / الغروب',
    primary: '#EA580C',
    bg: '#FFF7ED',
    accent: '#F97316',
    surface: '#FFFFFF',
  },
  {
    id: 'desert',
    name: 'ثيم البر / الكشتات',
    primary: '#15803D',
    bg: '#F0FDF4',
    accent: '#22C55E',
    surface: '#FFFFFF',
  },
  {
    id: 'night',
    name: 'ثيم الطلعات الليلية',
    primary: '#7C3AED',
    bg: '#F5F3FF',
    accent: '#8B5CF6',
    surface: '#FFFFFF',
  },
];

export const DEFAULT_THEME = PRESET_THEMES[0];

/**
 * Validates and normalizes a 6-digit hex color string.
 */
export function normalizeHex(hex) {
  if (!hex) return null;
  const cleaned = hex.trim().replace(/^#/, '');
  if (!/^[0-9A-Fa-f]{6}$/.test(cleaned)) return null;
  return `#${cleaned.toUpperCase()}`;
}

/**
 * Generates a harmonious light background and accent from any primary hex color.
 */
export function buildThemeFromPrimary(primaryHex) {
  const normalized = normalizeHex(primaryHex);
  if (!normalized) return DEFAULT_THEME;

  const preset = PRESET_THEMES.find((t) => t.primary === normalized);
  if (preset) return preset;

  const r = parseInt(normalized.slice(1, 3), 16);
  const g = parseInt(normalized.slice(3, 5), 16);
  const b = parseInt(normalized.slice(5, 7), 16);

  // Mix 92% white with 8% primary for a soft, readable background
  const bgR = Math.round(255 * 0.92 + r * 0.08);
  const bgG = Math.round(255 * 0.92 + g * 0.08);
  const bgB = Math.round(255 * 0.92 + b * 0.08);

  // Lighten primary slightly for accent
  const accR = Math.min(255, Math.round(r + (255 - r) * 0.22));
  const accG = Math.min(255, Math.round(g + (255 - g) * 0.22));
  const accB = Math.min(255, Math.round(b + (255 - b) * 0.22));

  const toHex = (n) => n.toString(16).padStart(2, '0').toUpperCase();

  return {
    id: 'custom',
    name: 'مخصص',
    primary: normalized,
    bg: `#${toHex(bgR)}${toHex(bgG)}${toHex(bgB)}`,
    accent: `#${toHex(accR)}${toHex(accG)}${toHex(accB)}`,
    surface: '#FFFFFF',
  };
}

/**
 * Resolves the effective theme for a folder, walking up the parent chain
 * for Theme Inheritance when a folder does not specify its own color.
 */
export function resolveFolderTheme(folderId, foldersById) {
  let currentId = folderId;
  const visited = new Set();

  while (currentId && !visited.has(currentId)) {
    visited.add(currentId);
    const folder = foldersById[currentId];
    if (!folder) break;
    if (folder.themeColor) {
      return buildThemeFromPrimary(folder.themeColor);
    }
    currentId = folder.parentId;
  }

  return DEFAULT_THEME;
}

/**
 * Applies a theme object to CSS variables on :root.
 */
export function applyTheme(theme) {
  const root = document.documentElement;
  root.style.setProperty('--theme-primary', theme.primary);
  root.style.setProperty('--theme-bg', theme.bg);
  root.style.setProperty('--theme-accent', theme.accent);
  root.style.setProperty('--theme-surface', theme.surface || '#FFFFFF');
}
