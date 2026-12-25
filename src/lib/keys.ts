/**
 * Key naming helpers. Canonical names are kanata's (`caps`, `bspc`, `mbck`).
 * Rust tests check every layout legend against kanata's parser.
 */
import { i18n } from './i18n.svelte';
import type { Mod } from './types';

const LABELS: Record<string, string> = {
  esc: 'Esc', grv: '`', min: '-', eql: '=', bspc: '⌫', tab: 'Tab', lbrc: '[', rbrc: ']',
  bksl: '\\', caps: 'Caps', scln: ';', apos: "'", ret: 'Enter', lsft: 'Shift', rsft: 'Shift',
  comm: ',', '.': '.', '/': '/', lctl: 'Ctrl', rctl: 'Ctrl', lmet: 'Win', rmet: 'Win',
  lalt: 'Alt', ralt: 'AltGr', menu: 'Menu', spc: 'Space', prnt: 'PrtSc', slck: 'ScrLk',
  pause: 'Pause', ins: 'Ins', home: 'Home', pgup: 'PgUp', del: 'Del', end: 'End',
  pgdn: 'PgDn', up: '↑', down: '↓', left: '←', rght: '→', right: '→',
  mlft: 'Left click', mrgt: 'Right click', mmid: 'Middle click', mbck: 'Back',
  mfwd: 'Forward', mwu: 'Wheel ↑', mwd: 'Wheel ↓', mwl: 'Wheel ←', mwr: 'Wheel →',
  mute: 'Mute', vold: 'Vol −', volu: 'Vol +', pp: 'Play/Pause', prev: 'Prev track',
  next: 'Next track', brdown: 'Bright −', brup: 'Bright +', calc: 'Calculator', mail: 'Mail',
  nlck: 'NumLk', 'kp/': 'Num /', 'kp*': 'Num *', 'kp-': 'Num −', 'kp+': 'Num +',
  kprt: 'Num Enter', 'kp.': 'Num .',
};

/**
 * Semantic labels that have no physical key to match: mouse buttons, wheel and
 * media functions. Physical key names (Esc, Tab, Shift…) stay in English in
 * every locale, like the printing on real keyboards.
 */
const LABELS_ZH: Record<string, string> = {
  mlft: '左键', mrgt: '右键', mmid: '中键', mbck: '后退', mfwd: '前进',
  mwu: '滚轮↑', mwd: '滚轮↓', mwl: '滚轮←', mwr: '滚轮→',
  mute: '静音', vold: '音量−', volu: '音量+', pp: '播放/暂停', prev: '上一曲',
  next: '下一曲', brdown: '亮度−', brup: '亮度+', calc: '计算器', mail: '邮件',
};

/** Human label for a kanata key name. */
export function keyLabel(name: string): string {
  if (i18n.locale === 'zh') {
    const zh = LABELS_ZH[name];
    if (zh) return zh;
  }
  const known = LABELS[name];
  if (known) return known;
  if (/^f\d{1,2}$/.test(name)) return name.toUpperCase();
  if (/^kp\d$/.test(name)) return `Num ${name.slice(2)}`;
  if (name.length === 1) return name.toUpperCase();
  return name;
}

export const MOD_SYMBOL: Record<Mod, string> = {
  ctrl: 'Ctrl+',
  shift: 'Shift+',
  alt: 'Alt+',
  altgr: 'AltGr+',
  meta: 'Win+',
};

export const MOD_ORDER: readonly Mod[] = ['ctrl', 'shift', 'alt', 'altgr', 'meta'];

/** `KeyboardEvent.code` → kanata name, for in-window capture. */
const CODE_TO_NAME: Record<string, string> = {
  Escape: 'esc', Backquote: 'grv', Minus: 'min', Equal: 'eql', Backspace: 'bspc', Tab: 'tab',
  BracketLeft: 'lbrc', BracketRight: 'rbrc', Backslash: 'bksl', CapsLock: 'caps',
  Semicolon: 'scln', Quote: 'apos', Enter: 'ret', ShiftLeft: 'lsft', ShiftRight: 'rsft',
  Comma: 'comm', Period: '.', Slash: '/', ControlLeft: 'lctl', ControlRight: 'rctl',
  MetaLeft: 'lmet', MetaRight: 'rmet', OSLeft: 'lmet', OSRight: 'rmet', AltLeft: 'lalt',
  AltRight: 'ralt', ContextMenu: 'menu', Space: 'spc', PrintScreen: 'prnt',
  ScrollLock: 'slck', Pause: 'pause', Insert: 'ins', Home: 'home', PageUp: 'pgup',
  Delete: 'del', End: 'end', PageDown: 'pgdn', ArrowUp: 'up', ArrowDown: 'down',
  ArrowLeft: 'left', ArrowRight: 'rght',
  // Numpad: codes are position-based, so they work with NumLock off too.
  NumLock: 'nlck', NumpadDivide: 'kp/', NumpadMultiply: 'kp*', NumpadSubtract: 'kp-',
  NumpadAdd: 'kp+', NumpadEnter: 'kprt', NumpadDecimal: 'kp.',
  Numpad0: 'kp0', Numpad1: 'kp1', Numpad2: 'kp2', Numpad3: 'kp3', Numpad4: 'kp4',
  Numpad5: 'kp5', Numpad6: 'kp6', Numpad7: 'kp7', Numpad8: 'kp8', Numpad9: 'kp9',
  // Dedicated media / browser keys (a knob usually sends the volume ones).
  VolumeUp: 'volu', VolumeDown: 'vold', VolumeMute: 'mute',
  MediaPlayPause: 'pp', MediaTrackNext: 'next', MediaTrackPrevious: 'prev',
  MediaFastForward: 'next', MediaRewind: 'prev',
  LaunchMail: 'mail', LaunchApp2: 'calc',
};

export function codeToName(code: string): string | undefined {
  const direct = CODE_TO_NAME[code];
  if (direct) return direct;
  let m = /^Key([A-Z])$/.exec(code);
  if (m?.[1]) return m[1].toLowerCase();
  m = /^Digit(\d)$/.exec(code);
  if (m?.[1]) return m[1];
  m = /^F(\d{1,2})$/.exec(code);
  if (m?.[1]) return `f${m[1]}`;
  return undefined;
}

/** `MouseEvent.button` → kanata name. */
export function mouseButtonToName(button: number): string | undefined {
  return ['mlft', 'mmid', 'mrgt', 'mbck', 'mfwd'][button];
}

export function wheelToName(e: { deltaX: number; deltaY: number }): string | undefined {
  if (Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
    if (e.deltaY < 0) return 'mwu';
    if (e.deltaY > 0) return 'mwd';
    return undefined;
  }
  return e.deltaX < 0 ? 'mwl' : 'mwr';
}
