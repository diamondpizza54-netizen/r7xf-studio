import { R7XFDataStore } from '../types';
import { createSeedData } from '../data/seed';

export const STORAGE_KEY = 'r7xf_studio_data_v1';

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatCurrency(amount: number, currency = '$'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(safe);
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: abs % 1 !== 0 ? 2 : 0,
    maximumFractionDigits: 2,
  });
  return safe < 0 ? `-${currency}${formatted}` : `${currency}${formatted}`;
}

export function formatDisplayDate(iso: string): string {
  if (!iso) return '—';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(iso: string): string {
  if (!iso) return '—';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function loadStudioData(): R7XFDataStore {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createSeedData();
    }
    const parsed = JSON.parse(raw) as Partial<R7XFDataStore>;
    if (!parsed || typeof parsed !== 'object' || !parsed.profile) {
      return createSeedData();
    }
    const seed = createSeedData();
    return {
      version: parsed.version ?? 1,
      lastSavedAt: parsed.lastSavedAt ?? new Date().toISOString(),
      profile: {
        ...seed.profile,
        ...parsed.profile,
        socialLinks: {
          ...seed.profile.socialLinks,
          ...(parsed.profile.socialLinks ?? {}),
        },
      },
      skills: Array.isArray(parsed.skills) ? parsed.skills : seed.skills,
      portfolio: Array.isArray(parsed.portfolio) ? parsed.portfolio : seed.portfolio,
      gear: Array.isArray(parsed.gear) ? parsed.gear : seed.gear,
      gearSession: parsed.gearSession ?? seed.gearSession,
      projects: Array.isArray(parsed.projects) ? parsed.projects : seed.projects,
      scripts: Array.isArray(parsed.scripts) ? parsed.scripts : seed.scripts,
      finances: Array.isArray(parsed.finances) ? parsed.finances : seed.finances,
      clientPayments: Array.isArray(parsed.clientPayments)
        ? parsed.clientPayments
        : seed.clientPayments,
      clients: Array.isArray(parsed.clients) ? parsed.clients : seed.clients,
    };
  } catch {
    return createSeedData();
  }
}

export function saveStudioData(data: R7XFDataStore): { ok: boolean; error?: string } {
  try {
    const serialized = JSON.stringify(data);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error && err.name === 'QuotaExceededError'
        ? 'Local storage is full. Export a backup and remove large uploaded images.'
        : 'Unable to save data locally in this browser.';
    return { ok: false, error: message };
  }
}

export function estimateStorageBytes(): number {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return 0;
    return new Blob([raw]).size;
  } catch {
    return 0;
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function validateBackupPayload(raw: unknown): {
  valid: boolean;
  data?: R7XFDataStore;
  error?: string;
} {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Backup file must be a valid JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  if (!obj.profile || typeof obj.profile !== 'object') {
    return { valid: false, error: 'Backup file is missing studio profile data.' };
  }
  const requiredArrays = [
    'skills',
    'portfolio',
    'gear',
    'projects',
    'scripts',
    'finances',
    'clientPayments',
    'clients',
  ];
  for (const key of requiredArrays) {
    if (key in obj && !Array.isArray(obj[key])) {
      return { valid: false, error: `Invalid backup format for "${key}".` };
    }
  }
  const seed = createSeedData();
  const parsed = obj as Partial<R7XFDataStore>;
  return {
    valid: true,
    data: {
      version: typeof parsed.version === 'number' ? parsed.version : 1,
      lastSavedAt: new Date().toISOString(),
      profile: {
        ...seed.profile,
        ...(parsed.profile as R7XFDataStore['profile']),
        socialLinks: {
          ...seed.profile.socialLinks,
          ...((parsed.profile as R7XFDataStore['profile'])?.socialLinks ?? {}),
        },
      },
      skills: Array.isArray(parsed.skills) ? parsed.skills : [],
      portfolio: Array.isArray(parsed.portfolio) ? parsed.portfolio : [],
      gear: Array.isArray(parsed.gear) ? parsed.gear : [],
      gearSession: parsed.gearSession ?? {
        activeProjectName: 'General Shoot Kit',
        lastUpdated: new Date().toISOString(),
      },
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      scripts: Array.isArray(parsed.scripts) ? parsed.scripts : [],
      finances: Array.isArray(parsed.finances) ? parsed.finances : [],
      clientPayments: Array.isArray(parsed.clientPayments) ? parsed.clientPayments : [],
      clients: Array.isArray(parsed.clients) ? parsed.clients : [],
    },
  };
}

export function downloadJsonFile(data: R7XFDataStore): string {
  const filename = `r7xf-backup-${getTodayISO()}.json`;
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
  return filename;
}

export function downloadFinanceCsv(data: R7XFDataStore): string {
  const filename = `r7xf-finance-${getTodayISO()}.csv`;
  const escape = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const header = ['Date', 'Category', 'Title', 'Amount', 'Account', 'Notes'];
  const rows = data.finances.map((entry) => [
    escape(entry.date),
    escape(entry.category),
    escape(entry.title),
    escape(entry.amount.toFixed(2)),
    escape(entry.account),
    escape(entry.notes),
  ]);
  const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
  return filename;
}

export function compressImageFile(
  file: File,
  maxWidth = 1000,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (PNG, JPG, WebP, or SVG).'));
      return;
    }
    // Keep crisp SVG logos intact if compact
    if (file.type === 'image/svg+xml' && file.size < 180 * 1024) {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.readAsDataURL(file);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const dataUrl =
          outputType === 'image/png'
            ? canvas.toDataURL('image/png')
            : canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error('Could not process the selected image.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function getEmptyDataStore(): R7XFDataStore {
  return {
    version: 1,
    lastSavedAt: new Date().toISOString(),
    profile: {
      brandName: 'R7XF',
      fullName: 'Your Name',
      title: 'Videographer, Editor & Creative Director',
      location: '',
      bio: 'Add your studio bio, specialty, and creative vision here.',
      profilePhoto: '',
      logoImage: '',
      currency: '$',
      socialLinks: {
        youtube: '',
        tiktok: '',
        instagram: '',
        facebook: '',
      },
    },
    skills: [],
    portfolio: [],
    gear: [],
    gearSession: {
      activeProjectName: 'General Shoot Kit',
      lastUpdated: new Date().toISOString(),
    },
    projects: [],
    scripts: [],
    finances: [],
    clientPayments: [],
    clients: [],
  };
}
