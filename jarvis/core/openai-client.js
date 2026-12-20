export class OpenAIJarvisClient {
  constructor({ endpoint, getIdToken, fetchImpl = globalThis.fetch, timeoutMs = 30000, shareContext = false } = {}) {
    if (!endpoint || typeof endpoint !== 'string') throw new TypeError('Jarvis API endpoint is required');
    if (typeof getIdToken !== 'function') throw new TypeError('A Firebase ID-token provider is required');
    if (typeof fetchImpl !== 'function') throw new TypeError('Fetch is unavailable');
    this.endpoint = endpoint;
    this.getIdToken = getIdToken;
    this.fetchImpl = fetchImpl;
    this.timeoutMs = Math.max(5000, Math.min(60000, timeoutMs));
    this.shareContext = !!shareContext;
  }

  async interpret({ message, history = [], workspace = {}, now = new Date().toISOString(), timezone = 'UTC' } = {}) {
    const token = await this.getIdToken();
    if (!token || typeof token !== 'string') throw new Error('برای استفاده از جارویس هوشمند، ورود معتبر لازم است.');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const body = {
        message: String(message || '').slice(0, 1500),
        now: String(now || '').slice(0, 64),
        timezone: String(timezone || 'UTC').slice(0, 80),
        history: this.shareContext ? history.slice(-8).map(x => ({ role: x.role, content: String(x.content || '').slice(0, 1200) })) : [],
        workspace: this.shareContext ? workspace : { tasks: [], routines: [] }
      };
      const response = await this.fetchImpl(this.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
        body: JSON.stringify(body),
        signal: controller.signal,
        credentials: 'omit'
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        const message = response.status === 401 ? 'نشست ورود معتبر نیست؛ دوباره وارد شو.' : response.status === 429 ? 'تعداد درخواست‌ها زیاد است؛ کمی بعد دوباره تلاش کن.' : result?.error?.message || 'سرویس هوش مصنوعی فعلاً در دسترس نیست.';
        throw new Error(String(message).slice(0, 240));
      }
      if (!result || typeof result.decision !== 'object' || Array.isArray(result.decision)) {
        throw new Error('پاسخ سرویس هوش مصنوعی قابل‌خواندن نیست.');
      }
      return result.decision;
    } catch (error) {
      if (error?.name === 'AbortError') throw new Error('پاسخ هوش مصنوعی بیش از حد طول کشید.');
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }
}
