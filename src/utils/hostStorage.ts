import { HOSTS_STORAGE_KEY } from '../constants/listingRules';

/** Host data is stored in localStorage under HOSTS_STORAGE_KEY ('listing-dashboard-hosts'). */

export interface Host {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  bio?: string;
  avatar?: string;
  /** City or province (e.g. Ulaanbaatar, Arkhangai) */
  locationCityOrProvince?: string;
  /** District (e.g. Khan-Uul, Sukhbaatar) */
  locationDistrict?: string;
  /** Languages spoken (e.g. ["English", "Mongolian"]) */
  languages?: string[];
  /** Identity/document verified */
  verified?: boolean;
  /** Host status */
  status?: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
}

function loadHostsRaw(): Host[] {
  try {
    const raw = localStorage.getItem(HOSTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Host[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

export function loadHosts(): Host[] {
  return loadHostsRaw();
}

export function getHostById(id: string): Host | null {
  return loadHostsRaw().find((h) => h.id === id) ?? null;
}

/** Persist hosts to localStorage (key: listing-dashboard-hosts). */
export function saveHosts(hosts: Host[]): void {
  try {
    localStorage.setItem(HOSTS_STORAGE_KEY, JSON.stringify(hosts));
  } catch (e) {
    if (e instanceof DOMException && e.name === 'QuotaExceededError') {
      throw new Error('STORAGE_QUOTA_EXCEEDED');
    }
    throw e;
  }
}

export function addHost(host: Omit<Host, 'createdAt' | 'updatedAt'>): Host {
  const now = new Date().toISOString();
  const full: Host = {
    ...host,
    createdAt: now,
    updatedAt: now,
  };
  const list = loadHostsRaw();
  list.push(full);
  saveHosts(list);
  return full;
}

export function updateHost(updated: Host): Host {
  const list = loadHostsRaw();
  const idx = list.findIndex((h) => h.id === updated.id);
  if (idx < 0) return updated;
  const now = new Date().toISOString();
  list[idx] = { ...updated, updatedAt: now };
  saveHosts(list);
  return list[idx];
}

export function deleteHost(id: string): void {
  saveHosts(loadHostsRaw().filter((h) => h.id !== id));
}

function generateId(): string {
  return 'H' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function generateHostId(): string {
  const existing = loadHostsRaw().map((h) => h.id);
  let id = generateId();
  while (existing.includes(id)) id = generateId();
  return id;
}
