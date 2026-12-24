/**
 * UI translations. A tiny typed dictionary, no i18n library: `t(key, params)`
 * reads the reactive `locale`, so every template using it re-renders on switch.
 *
 * The language setting itself lives in Rust `Settings` (settings.json), which
 * also drives the tray and runner texts. localStorage only caches the last
 * choice so the first paint matches before settings finish loading.
 */
import { en, type TKey } from './locales/en';
import { zh } from './locales/zh';

export type { TKey };
export type Locale = 'en' | 'zh';

const DICTS: Record<Locale, Record<TKey, string>> = { en, zh };

const KEY = 'ks-locale';

function fromNavigator(): Locale {
  try {
    if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('zh')) return 'zh';
  } catch {
    /* navigator unavailable (tests) */
  }
  return 'en';
}

function stored(): Locale {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'en' || v === 'zh') return v;
  } catch {
    /* storage unavailable */
  }
  return fromNavigator();
}

class I18n {
  locale = $state<Locale>(stored());

  set(locale: Locale) {
    this.locale = locale;
    try {
      localStorage.setItem(KEY, locale);
    } catch {
      /* ignore */
    }
  }

  /** The language chosen in a previous session, if it was stored. */
  cachedLocale(): Locale | null {
    try {
      const v = localStorage.getItem(KEY);
      return v === 'en' || v === 'zh' ? v : null;
    } catch {
      return null;
    }
  }

  /** Follow the language setting; `system` resolves against the OS locale. */
  syncFromSettings(lang: Locale | 'system') {
    const locale = lang === 'system' ? fromNavigator() : lang;
    if (locale !== this.locale) this.set(locale);
  }

  /** Call once from the root component: keeps `<html lang>` in sync. */
  apply() {
    $effect(() => {
      try {
        document.documentElement.lang = this.locale === 'zh' ? 'zh-CN' : 'en';
      } catch {
        /* no document (tests) */
      }
    });
  }

  t(key: TKey, params?: Record<string, string | number>): string {
    let s = DICTS[this.locale][key] ?? key;
    if (params) {
      for (const [k, v] of Object.entries(params)) s = s.replaceAll(`{${k}}`, String(v));
    }
    return s;
  }
}

export const i18n = new I18n();
export const t = i18n.t.bind(i18n);

/** Localised name for a layout id, falling back to the name from its JSON file. */
export function layoutName(id: string, fallback: string): string {
  const key = `layout.${id}` as TKey;
  return key in en ? t(key) : fallback;
}

/** Rewrites the `⇧ layer` / `⇥ layer` prefixes produced by `actionText` into words. */
export function withLayerWords(text: string): string {
  if (text.startsWith('⇧ ')) return t('spoken.holdLayer', { layer: text.slice(2) });
  if (text.startsWith('⇥ ')) return t('spoken.switchLayer', { layer: text.slice(2) });
  return text;
}

/**
 * Human text for a serialized backend error. Known kinds are translated;
 * anything else falls back to the raw detail or a spaced-out kind, exactly
 * like the pre-i18n behaviour.
 */
export function errMessage(kind: string | undefined, detail: string | null): string {
  if (kind) {
    const key = `err.${kind}` as TKey;
    if (key in en) return t(key, { detail: detail ?? '' });
    if (detail !== null) return detail;
    return kind.replaceAll('-', ' ');
  }
  return detail ?? '';
}
