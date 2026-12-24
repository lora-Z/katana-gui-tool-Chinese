import { backend } from './api';
import { t } from './i18n.svelte';
import { keyLabel } from './keys';
import { actionText } from './summary';
import { ui } from './ui.svelte';
import type { Action, Intent, Problem, Project } from './types';

const PRESS_FLASH_MS = 160;

class Studio {
  project = $state<Project | null>(null);
  kbd = $state('');
  problem = $state<Problem | null>(null);
  error = $state<string | null>(null);
  notice = $state<string | null>(null);

  activeLayer = $state('base');
  selectedKey = $state<string | null>(null);
  /** Keys currently held, for live highlighting. */
  pressed = $state(new Set<string>());
  /** When on, the next physical press selects that key. */
  capturing = $state(false);
  showKbd = $state(false);

  readonly native = backend.native;

  selectedAction = $derived<Action | undefined>(
    this.selectedKey
      ? this.project?.layers.find((l) => l.name === this.activeLayer)?.map[this.selectedKey]
      : undefined,
  );

  layerColor(name: string): string | undefined {
    return this.project?.layers.find((l) => l.name === name)?.color ?? undefined;
  }

  async load() {
    this.#accept(await backend.snapshot());
  }

  async apply(intent: Intent) {
    try {
      // Plain data, not Svelte proxies, crosses the backend boundary.
      this.#accept(await backend.apply($state.snapshot(intent) as Intent));
      this.error = null;
    } catch (e) {
      this.error = e instanceof Error ? e.message : String(e);
    }
  }

  async setAction(action: Action | null) {
    const key = this.selectedKey;
    if (!key) return;
    await this.apply({ kind: 'set-action', layer: this.activeLayer, key, action });
    if (!this.error) {
      const params = {
        key: keyLabel(key),
        action: action ? actionText(action, this.project ?? undefined) : '',
        layer: this.activeLayer,
      };
      ui.announce(action ? t('announce.setAction', params) : t('announce.clearAction', params));
    } else {
      ui.announce(this.error);
    }
  }

  async save() {
    try {
      const { path, reload } = await backend.save();
      this.error = null;
      switch (reload.kind) {
        case 'reloaded':
          this.notice = t('save.reloaded');
          break;
        case 'not-running':
          this.notice = t('save.savedTo', { path });
          break;
        case 'failed':
          this.notice = null;
          this.error = t('save.reloadFailed', { message: reload.message });
          break;
      }
    } catch (e) {
      this.error = e instanceof Error ? e.message : String(e);
    }
  }

  async reset() {
    this.#accept(await backend.reset());
    this.activeLayer = this.project?.layers[0]?.name ?? 'base';
    this.selectedKey = null;
  }

  press(name: string) {
    if (this.capturing) {
      this.selectedKey = name;
      this.capturing = false;
      ui.announce(t('announce.keySelected', { key: keyLabel(name) }));
    }
    this.pressed = new Set(this.pressed).add(name);
  }

  release(name: string) {
    const next = new Set(this.pressed);
    next.delete(name);
    this.pressed = next;
  }

  /** For events without a release (wheel). */
  flash(name: string) {
    this.press(name);
    setTimeout(() => this.release(name), PRESS_FLASH_MS);
  }

  #accept(s: { project: Project; kbd: string; problem: Problem | null }) {
    this.project = s.project;
    this.kbd = s.kbd;
    this.problem = s.problem;
    if (!s.project.layers.some((l) => l.name === this.activeLayer)) {
      this.activeLayer = s.project.layers[0]?.name ?? 'base';
    }
  }
}

export const studio = new Studio();
