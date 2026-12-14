import { shallowRef } from 'vue';
import { defineStore } from 'pinia';
import { useAuthStore } from '../auth/stores/auth';

type SnapshotRow = [string, string, string, string, string, string, string, string, string, string, string, string[]];

export interface Regulation {
  id: string;
  region: string;
  jurisdiction: string;
  number: string;
  title: string;
  originalTitle: string;
  originalLanguage?: string;
  translationLanguage?: string;
  modules: string;
  vehicles: string;
  published: string;
  effective: string;
  updated?: string;
  status: string;
  versions: string[];
}

export function hasTranslation(item: Regulation) {
  return Boolean(item.title && item.title !== item.originalTitle);
}

export const sourceDetailId = '1470249812877312';

// The list export omits language metadata. Local examples supplement the verified SAE detail.
const previewLanguages: Record<string, Pick<Regulation, 'originalLanguage' | 'translationLanguage'>> = {
  [sourceDetailId]: { originalLanguage: '英语', translationLanguage: '中文' },
  'demo-reg-001': { originalLanguage: '英语', translationLanguage: '中文' },
  'snapshot-1': { originalLanguage: '英语', translationLanguage: '中文' },
  'snapshot-2': { originalLanguage: '西班牙语', translationLanguage: '中文' },
  'snapshot-3': { originalLanguage: '西班牙语', translationLanguage: '中文' },
  'snapshot-4': { originalLanguage: '德语', translationLanguage: '中文' },
  'snapshot-5': { originalLanguage: '越南语', translationLanguage: '中文' },
};

// The authenticated site's unfiltered export on 2026-12-10 contains 15 columns.
// It supplies neither internal IDs nor update timestamps. The verified detail URL is mapped separately.
let snapshot: Promise<Regulation[]> | undefined;
export function loadRegulations() {
  snapshot ??= import('./data/regulations-20261210.json')
    .then(({ default: rows }) => (rows as SnapshotRow[]).map(
      ([id, region, jurisdiction, number, title, originalTitle, modules, vehicles, published, effective, status, versions]) =>
        ({ id, region, jurisdiction, number, title, originalTitle, modules, vehicles, published, effective, status, versions, ...previewLanguages[id] }),
    ))
    .catch((error: unknown) => {
      snapshot = undefined;
      throw error;
    });
  return snapshot;
}

export function splitOptions(value: string) {
  return value.split('、').map((entry) => entry.trim()).filter(Boolean);
}

export function versionLabel(version: string) {
  return /^\d{4}$/.test(version) ? version + ' 年版' : version;
}

export function displayDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : '—';
}

export const statuses = ['即将生效', '现行', '草案', '废止'];
export const statusColors: Record<string, string> = { 现行: 'green', 草案: 'gray', 即将生效: 'arcoblue', 废止: 'red' };

export const useRegulationFavorites = defineStore('regulation-favorites', () => {
  const auth = useAuthStore();
  const favorites = shallowRef<string[]>([]);
  const key = () => 'legal-library-favorites:' + auth.currentUser?.id;

  function refresh() {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(key()) ?? '[]');
      favorites.value = Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : [];
    } catch {
      favorites.value = [];
    }
  }

  function toggle(id: string) {
    refresh();
    const next = favorites.value.includes(id) ? favorites.value.filter((item) => item !== id) : [...favorites.value, id];
    localStorage.setItem(key(), JSON.stringify(next));
    favorites.value = next;
  }

  return { favorites, refresh, toggle };
});
