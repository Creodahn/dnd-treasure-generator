import Service, { service } from '@ember/service';
import { waitFor } from '@ember/test-waiters';

const COLLECTION_PATHS = {
  'art-object': '/api/art-objects',
  coin: '/api/coins',
  die: '/api/dice',
  'dice-roll-event': '/api/dice-roll-events',
  gemstone: '/api/gemstones',
  'magic-item': '/api/magic-items',
  profile: '/api/profiles',
  race: '/api/races',
  'treasure-rule-set': '/api/treasure-rule-sets',
  user: '/api/users',
};

export default class StoreService extends Service {
  @service session;

  _cache = new Map();

  _headers() {
    const headers = { 'Content-Type': 'application/json' };
    if (this.session.isAuthenticated && this.session.data?.access_token) {
      headers.Authorization = `Bearer ${this.session.data.access_token}`;
    }
    return headers;
  }

  _pathFor(modelName) {
    const path = COLLECTION_PATHS[modelName];
    if (!path) {
      throw new Error(`Unknown model type: ${modelName}`);
    }
    return path;
  }

  peekAll(modelName) {
    return this._cache.get(modelName) ?? [];
  }

  @waitFor
  async findAll(modelName) {
    const res = await fetch(this._pathFor(modelName), {
      headers: this._headers(),
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch ${modelName} (${res.status})`);
    }
    const payload = await res.json();
    const records = payload.data ?? [];
    this._cache.set(modelName, records);
    return records;
  }

  @waitFor
  async query(modelName, params = {}) {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value && typeof value === 'object') {
        for (const [subKey, subVal] of Object.entries(value)) {
          search.set(`${key}[${subKey}]`, String(subVal));
        }
      } else if (value !== undefined && value !== null) {
        search.set(key, String(value));
      }
    }
    const qs = search.toString();
    const url = `${this._pathFor(modelName)}${qs ? `?${qs}` : ''}`;
    const res = await fetch(url, { headers: this._headers() });
    if (!res.ok) {
      throw new Error(`Failed to query ${modelName} (${res.status})`);
    }
    const payload = await res.json();
    return payload.data ?? [];
  }

  @waitFor
  async findRecord(modelName, id) {
    const res = await fetch(`${this._pathFor(modelName)}/${encodeURIComponent(id)}`, {
      headers: this._headers(),
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch ${modelName}/${id} (${res.status})`);
    }
    const payload = await res.json();
    return payload.data ?? null;
  }

  @waitFor
  async create(modelName, body) {
    const res = await fetch(this._pathFor(modelName), {
      method: 'POST',
      headers: this._headers(),
      body: JSON.stringify(body),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(payload.error || `Failed to create ${modelName} (${res.status})`);
    }
    return payload.data ?? payload;
  }
}
