// Adaptadores de persistência. A interface é assíncrona para permitir trocar
// o LocalAdapter por um adaptador remoto (ex.: Supabase) sem alterar as telas.
//
// Interface esperada:
//   load(): Promise<object|null>
//   save(state): Promise<void>
//   clear(): Promise<void>

const KEY = 'essencia:v1';

export class StorageQuotaError extends Error {}

export const LocalAdapter = {
  async load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  async save(state) {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (err) {
      if (err && (err.name === 'QuotaExceededError' || err.code === 22)) {
        throw new StorageQuotaError('Espaço de armazenamento local esgotado.');
      }
      throw err;
    }
  },
  async clear() {
    localStorage.removeItem(KEY);
  },
};
