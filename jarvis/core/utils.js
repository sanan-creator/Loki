export const faDigits = value => String(value ?? '').replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
export const toEnglishDigits = value => String(value ?? '').replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
export const cleanText = value => String(value ?? '').normalize('NFKC').replace(/[\u200c\u200f\u202a-\u202e]/g, ' ').replace(/\s+/g, ' ').trim();
export const makeId = () => globalThis.crypto?.randomUUID?.() ?? `jv-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
export const dateKey = value => {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value).slice(0, 10) : `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};
export const isValidDate = value => !value || !Number.isNaN(new Date(value).getTime());
export const resultOk = data => ({ ok: true, data });
export const resultError = (code, message) => ({ ok: false, error: { code, message } });
