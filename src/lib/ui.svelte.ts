/**
 * App-wide UI preferences and the screen reader announcer.
 * Stored in localStorage: they are per-device conveniences, not project data.
 */

export type Mode = 'simple' | 'advanced';

import { t } from './i18n.svelte';

const KEY = 'ks-ui';

interface Stored {
  mode: Mode;
  tourDone: boolean;
  /** Id of the keyboard layout shown on the canvas. */
  canvasId: string;
}

const DEFAULT_CANVAS = 'ansi_tkl';

function load(): Stored {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const v = JSON.parse(raw) as Partial<Stored>;
      return {
        mode: v.mode === 'advanced' ? 'advanced' : 'simple',
        tourDone: v.tourDone === true,
        canvasId: typeof v.canvasId === 'string' && v.canvasId ? v.canvasId : DEFAULT_CANVAS,
      };
    }
  } catch {
    /* storage unavailable or corrupt: use defaults */
  }
  return { mode: 'simple', tourDone: false, canvasId: DEFAULT_CANVAS };
}

class Ui {
  #initial = load();
  /** Simple mode hides raw actions, timings, logs and the .kbd view. */
  mode = $state<Mode>(this.#initial.mode);
  tourDone = $state(this.#initial.tourDone);
  /** Which keyboard layout the canvas shows; the mouse pad is always drawn. */
  canvasId = $state(this.#initial.canvasId);
  tourOpen = $state(false);
  /** Latest polite announcement for screen readers. */
  message = $state('');

  advanced = $derived(this.mode === 'advanced');

  #save() {
    try {
      localStorage.setItem(
        KEY,
        JSON.stringify({ mode: this.mode, tourDone: this.tourDone, canvasId: this.canvasId }),
      );
    } catch {
      /* ignore */
    }
  }

  setCanvas(id: string) {
    this.canvasId = id;
    this.#save();
  }

  setMode(mode: Mode) {
    this.mode = mode;
    this.#save();
    this.announce(mode === 'simple' ? t('announce.simpleMode') : t('announce.advancedMode'));
  }

  startTour() {
    this.tourOpen = true;
  }

  finishTour() {
    this.tourOpen = false;
    this.tourDone = true;
    this.#save();
  }

  /** Say something to screen reader users without moving focus. */
  announce(text: string) {
    // Clearing first makes repeated identical messages announce again.
    this.message = '';
    queueMicrotask(() => (this.message = text));
  }
}

export const ui = new Ui();
