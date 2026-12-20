const cleanMessage = value => String(value ?? '').normalize('NFKC')
  .replace(/[\u200c\u200f\u202a-\u202e]/g, ' ')
  .replace(/\r\n?/g, '\n')
  .split('\n')
  .map(line => line.replace(/[\t ]+/g, ' ').trim())
  .join('\n')
  .trim();

const DEFAULT_LIMIT = 80;
export class ConversationMemory {
  constructor({ storage = globalThis.localStorage, key = 'aura_jarvis_memory_v1', limit = DEFAULT_LIMIT } = {}) {
    this.storage = storage;
    this.key = key;
    this.limit = Math.max(10, Math.min(300, limit));
    this.items = [];
    this.load();
  }
  load() {
    try {
      const raw = this.storage?.getItem(this.key);
      const parsed = raw ? JSON.parse(raw) : [];
      this.items = Array.isArray(parsed) ? parsed.filter(x => x && ['user','assistant','system'].includes(x.role) && typeof x.content === 'string').slice(-this.limit) : [];
    } catch { this.items = []; }
    return this.getAll();
  }
  add(role, content, metadata = {}) {
    if (!['user','assistant','system'].includes(role)) throw new TypeError('Invalid conversation role');
    const text = cleanMessage(content).slice(0, 4000);
    if (!text) return null;
    const item = { id: `${Date.now()}-${Math.random().toString(36).slice(2,7)}`, role, content: text, at: new Date().toISOString(), metadata: this.safeMetadata(metadata) };
    this.items.push(item);
    this.items = this.items.slice(-this.limit);
    this.save();
    return { ...item };
  }
  safeMetadata(value) {
    if (!value || typeof value !== 'object') return {};
    return Object.fromEntries(Object.entries(value).filter(([k,v]) => /^(intent|action|status|source)$/.test(k) && ['string','number','boolean'].includes(typeof v)));
  }
  getAll() { return this.items.map(x => ({ ...x, metadata: { ...x.metadata } })); }
  recent(count = 12) { return this.getAll().slice(-Math.max(1, Math.min(40, count))); }
  clear() { this.items = []; this.save(); }
  save() { try { this.storage?.setItem(this.key, JSON.stringify(this.items)); } catch { /* private mode/quota: in-memory still works */ } }
}
