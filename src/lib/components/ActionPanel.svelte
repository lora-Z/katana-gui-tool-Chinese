<script lang="ts">
  import { t, withLayerWords, type TKey } from '../i18n.svelte';
  import { keyLabel, MOD_ORDER } from '../keys';
  import { picker } from '../picker.svelte';
  import { studio } from '../state.svelte';
  import { actionText } from '../summary';
  import type { Action, Mod } from '../types';
  import { ui } from '../ui.svelte';

  type Tab = 'key' | 'tap-hold' | 'layer' | 'more';
  type Slot = 'tap' | 'hold';

  const MOD_LABEL: Record<Mod, string> = { ctrl: 'Ctrl', shift: 'Shift', alt: 'Alt', altgr: 'AltGr', meta: 'Win' };

  const TABS: { id: Tab; label: TKey; hint: TKey }[] = [
    { id: 'key', label: 'panel.tab.key', hint: 'panel.tab.key.hint' },
    { id: 'tap-hold', label: 'panel.tab.tapHold', hint: 'panel.tab.tapHold.hint' },
    { id: 'layer', label: 'panel.tab.layer', hint: 'panel.tab.layer.hint' },
    { id: 'more', label: 'panel.tab.more', hint: 'panel.tab.more.hint' },
  ];

  let action = $derived(studio.selectedAction);
  let layers = $derived(studio.project?.layers.map((l) => l.name) ?? []);
  let otherLayers = $derived(layers.filter((l) => l !== studio.activeLayer));
  let isBase = $derived(layers[0] === studio.activeLayer);
  let name = $derived(keyLabel(studio.selectedKey ?? ''));

  let tab = $state<Tab>('key');
  let slot = $state<Slot>('tap');
  let mods = $state<Mod[]>([]);
  let raw = $state('');
  let cmd = $state('');
  /** Mirrors render.rs: a quoted program path spawns directly, else shell. */
  let cmdMode = $derived(cmd.trim().startsWith('"') ? 'direct' : 'shell');
  let cmdUnchanged = $derived(action?.kind === 'cmd' && action.command === cmd.trim());
  let tabEls = $state<Record<Tab, HTMLButtonElement | undefined>>({ key: undefined, 'tap-hold': undefined, layer: undefined, more: undefined });

  // Follow the selected key's current action.
  $effect(() => {
    const a = action;
    if (!a) {
      tab = 'key';
      mods = [];
      return;
    }
    if (a.kind === 'key') {
      tab = 'key';
      mods = [...a.mods];
    } else if (a.kind === 'tap-hold') tab = 'tap-hold';
    else if (a.kind === 'layer-while-held' || a.kind === 'layer-switch') tab = 'layer';
    else tab = 'more';
    if (a.kind === 'raw') raw = a.text;
    if (a.kind === 'cmd') cmd = a.command;
  });

  const text = (a: Action) => actionText(a, studio.project ?? undefined);

  /** One plain sentence describing what the key does. */
  let sentence = $derived.by(() => {
    const a = action;
    if (!a) return isBase ? t('panel.sentence.normal', { name }) : t('panel.sentence.transparent', { name });
    switch (a.kind) {
      case 'key':
        return t('panel.sentence.key', { name, what: text(a) });
      case 'tap-hold':
        return t('panel.sentence.tapHold', { name, tap: text(a.tap), hold: withLayerWords(text(a.hold)) });
      case 'layer-while-held':
        return t('panel.sentence.holdLayer', { name, layer: a.layer });
      case 'layer-switch':
        return t('panel.sentence.switchLayer', { name, layer: a.layer });
      case 'no-op':
        return t('panel.sentence.noop', { name });
      default:
        return t('panel.sentence.custom', { name, what: text(a) });
    }
  });

  const keyAction = (k: string, m: Mod[] = []): Action => ({ kind: 'key', name: k, mods: m });

  function applyCmd() {
    const command = cmd.trim();
    if (command) void studio.setAction({ kind: 'cmd', command });
  }

  function pickKey(k: string) {
    if (tab === 'key') {
      void studio.setAction(keyAction(k, mods));
    } else if (tab === 'tap-hold') {
      void studio.setAction({ ...currentTapHold(), [slot]: keyAction(k) });
    }
  }

  function openPicker(target: 'key' | Slot) {
    if (target !== 'key') slot = target;
    const title =
      target === 'key'
        ? t('panel.pick.send', { name })
        : target === 'tap'
          ? t('panel.pick.tap', { name })
          : t('panel.pick.hold', { name });
    picker.show(title, pickKey);
  }

  function toggleMod(m: Mod) {
    mods = mods.includes(m) ? mods.filter((x) => x !== m) : [...mods, m];
    if (action?.kind === 'key') void studio.setAction(keyAction(action.name, mods));
  }

  function currentTapHold(): Extract<Action, { kind: 'tap-hold' }> {
    if (action?.kind === 'tap-hold') return action;
    const tap = action && action.kind !== 'transparent' ? action : keyAction(studio.selectedKey ?? 'spc');
    return {
      kind: 'tap-hold',
      tap,
      hold: { kind: 'layer-while-held', layer: otherLayers[0] ?? layers[0] ?? 'base' },
      tapMs: 200,
      holdMs: 200,
    };
  }

  function selectTab(t: Tab) {
    tab = t;
    if (t === 'tap-hold' && action?.kind !== 'tap-hold') void studio.setAction(currentTapHold());
  }

  /** WAI-ARIA tabs: arrows move between tabs, Home/End jump. */
  function onTabKey(e: KeyboardEvent, i: number) {
    const n = TABS.length;
    const next =
      e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i - 1 + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
    if (next < 0) return;
    e.preventDefault();
    const nextId = TABS[next]!.id;
    selectTab(nextId);
    tabEls[nextId]?.focus();
  }

  const btn =
    'min-h-8 rounded-lg border border-border-strong bg-panel-2 px-3 py-1.5 text-sm hover:border-accent disabled:opacity-50';
  const btnOn = 'min-h-8 rounded-lg border border-accent bg-accent px-3 py-1.5 text-sm font-medium text-accent-fg';
</script>

<aside
  class="flex w-[25rem] shrink-0 flex-col gap-4 overflow-y-auto border-l border-border bg-panel p-5"
  aria-label={t('panel.aria')}
  data-tour="panel"
>
  {#if !studio.selectedKey}
    <div class="m-auto max-w-64 space-y-4 text-center text-sm text-muted">
      <p class="text-4xl" aria-hidden="true">⌨</p>
      <h2 class="text-base font-semibold text-fg">{t('panel.empty.title')}</h2>
      <ol class="space-y-2 text-left">
        <li><b class="text-fg">1.</b> {t('panel.empty.step1')}</li>
        <li><b class="text-fg">2.</b> {t('panel.empty.step2')}</li>
        <li><b class="text-fg">3.</b> {t('panel.empty.step3')}</li>
      </ol>
      <button class="text-accent underline" onclick={() => ui.startTour()}>{t('panel.empty.tour')}</button>
    </div>
  {:else}
    <header class="space-y-2">
      <div class="flex items-start justify-between gap-2">
        <div>
          <p class="text-xs text-muted">
            {t('panel.layer')} <b class="text-fg">{studio.activeLayer}</b>
          </p>
          <h2 class="text-xl font-semibold">
            {name}
            {#if ui.advanced}<code class="ml-1 rounded bg-panel-2 px-1.5 py-0.5 font-mono text-xs text-muted">{studio.selectedKey}</code>{/if}
          </h2>
        </div>
        {#if action}
          <button class={btn} onclick={() => studio.setAction(null)}>{t('panel.reset')}</button>
        {/if}
      </div>
      <p class="rounded-lg bg-panel-2 px-3 py-2 text-sm" aria-live="polite">{sentence}</p>
    </header>

    <div class="grid grid-cols-4 gap-0.5 rounded-lg bg-panel-2 p-0.5" role="tablist" aria-label={t('panel.tabs.aria')}>
      {#each TABS as tb, i (tb.id)}
        <button
          bind:this={tabEls[tb.id]}
          id="tab-{tb.id}"
          role="tab"
          aria-selected={tab === tb.id}
          aria-controls="panel-{tb.id}"
          tabindex={tab === tb.id ? 0 : -1}
          class="min-h-9 rounded-md px-1 text-xs font-medium {tab === tb.id ? 'bg-panel text-fg shadow-sm' : 'text-muted hover:text-fg'}"
          onclick={() => selectTab(tb.id)}
          onkeydown={(e) => onTabKey(e, i)}>{t(tb.label)}</button
        >
      {/each}
    </div>

    <div id="panel-{tab}" role="tabpanel" aria-labelledby="tab-{tab}" class="space-y-4">
      <p class="text-xs text-muted">{t(TABS.find((x) => x.id === tab)!.hint)}</p>

      {#if tab === 'key'}
        <button
          class="flex w-full items-center justify-between gap-3 rounded-xl border-2 border-dashed border-border-strong p-3 text-left hover:border-accent"
          onclick={() => openPicker('key')}
        >
          <span>
            <span class="block text-xs text-muted">{t('panel.sends')}</span>
            <span class="text-base font-semibold">{action?.kind === 'key' ? text(action) : t('panel.nothingChosen')}</span>
          </span>
          <span class="shrink-0 rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-accent-fg">{t('panel.chooseKey')}</span>
        </button>

        <fieldset>
          <legend class="mb-1.5 text-xs text-muted">{t('panel.mods.legend')}</legend>
          <div class="flex flex-wrap gap-1.5">
            {#each MOD_ORDER as m (m)}
              <button class={mods.includes(m) ? btnOn : btn} aria-pressed={mods.includes(m)} onclick={() => toggleMod(m)}>{MOD_LABEL[m]}</button>
            {/each}
          </div>
        </fieldset>
      {:else if tab === 'tap-hold'}
        {@const th = action?.kind === 'tap-hold' ? action : undefined}
        <div class="grid grid-cols-2 gap-2">
          {#each ['tap', 'hold'] as const as s (s)}
            <button
              class="rounded-xl border-2 p-3 text-left hover:border-accent {slot === s ? 'border-accent' : 'border-border-strong'}"
              onclick={() => openPicker(s)}
              aria-label={t('panel.slotAria', {
                when: s === 'tap' ? t('panel.whenTapped') : t('panel.whenHeld'),
                what: th ? text(th[s]) : t('panel.nothing'),
              })}
            >
              <span class="block text-xs text-muted">{s === 'tap' ? t('panel.whenTapped') : t('panel.whenHeld')}</span>
              <span class="block text-base font-semibold">{th ? text(th[s]) : '…'}</span>
              <span class="mt-1 block text-xs text-accent underline">{t('panel.change')}</span>
            </button>
          {/each}
        </div>
        {#if otherLayers.length}
          <div>
            <p class="mb-1.5 text-xs text-muted">{t('panel.holdLayerHint')}</p>
            <div class="flex flex-wrap gap-1.5">
              {#each otherLayers as l (l)}
                {@const on = th?.hold.kind === 'layer-while-held' && th.hold.layer === l}
                <button
                  class={on ? btnOn : btn}
                  aria-pressed={on}
                  style:box-shadow={`inset 4px 0 0 ${studio.layerColor(l) ?? 'var(--border-strong)'}`}
                  onclick={() => studio.setAction({ ...currentTapHold(), hold: { kind: 'layer-while-held', layer: l } })}
                  >{t('panel.holdFor', { layer: l })}</button
                >
              {/each}
            </div>
          </div>
        {/if}
        {#if th && ui.advanced}
          {#each [['tapMs', 'panel.tapMs', 'panel.tapMs.help'], ['holdMs', 'panel.holdMs', 'panel.holdMs.help']] as const as [field, labelKey, helpKey] (field)}
            <label class="block text-sm">
              <span class="flex justify-between"><span>{t(labelKey)}</span><span class="font-mono text-muted">{th[field]} ms</span></span>
              <input
                type="range"
                min="100"
                max="500"
                step="10"
                value={th[field]}
                aria-describedby="help-{field}"
                class="w-full accent-[var(--accent)]"
                onchange={(e) => studio.setAction({ ...currentTapHold(), [field]: Number(e.currentTarget.value) })}
              />
              <span id="help-{field}" class="text-xs text-muted">{t(helpKey)}</span>
            </label>
          {/each}
        {:else if th}
          <p class="text-xs text-muted">{t('panel.holdDefault')}</p>
        {/if}
      {:else if tab === 'layer'}
        <div class="space-y-2">
          {#each otherLayers as l (l)}
            {@const held = action?.kind === 'layer-while-held' && action.layer === l}
            {@const sw = action?.kind === 'layer-switch' && action.layer === l}
            <div
              class="flex items-center justify-between gap-2 rounded-xl border border-border-strong p-2.5"
              style:box-shadow={`inset 4px 0 0 ${studio.layerColor(l) ?? 'var(--border-strong)'}`}
            >
              <span class="pl-2 text-sm font-semibold">{l}</span>
              <span class="flex gap-1.5">
                <button class={held ? btnOn : btn} aria-pressed={held} onclick={() => studio.setAction({ kind: 'layer-while-held', layer: l })}
                  >{t('panel.whileHeld')}</button
                >
                <button class={sw ? btnOn : btn} aria-pressed={sw} onclick={() => studio.setAction({ kind: 'layer-switch', layer: l })}
                  >{t('panel.switchTo')}</button
                >
              </span>
            </div>
          {:else}
            <p class="rounded-lg bg-panel-2 p-3 text-sm">
              {t('panel.onlyOneLayer')}
            </p>
          {/each}
          <p class="text-xs text-muted">{t('panel.layerExplain')}</p>
        </div>
      {:else}
        <section class="space-y-2.5 rounded-xl border border-border-strong p-3">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-semibold">{t('panel.cmd')}</h3>
            {#if action?.kind === 'cmd'}
              <span class="rounded-full bg-panel-2 px-2 py-0.5 text-xs text-muted">{t('panel.cmd.set')}</span>
            {/if}
          </div>
          <input
            class="w-full rounded-lg border border-border-strong bg-panel-2 px-3 py-2.5 font-mono text-xs text-fg"
            placeholder={t('panel.cmd.placeholder')}
            aria-describedby="cmd-help-quoted"
            bind:value={cmd}
            onkeydown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                applyCmd();
              }
            }}
          />
          {#if cmd.trim()}
            <p class="text-xs font-medium text-accent" aria-live="polite">
              {cmdMode === 'direct' ? t('panel.cmd.mode.direct') : t('panel.cmd.mode.shell')}
            </p>
          {/if}
          <button class="w-full {btnOn}" disabled={!cmd.trim() || cmdUnchanged} onclick={applyCmd}>
            {t('panel.cmd.use')}
          </button>
          <ul class="space-y-1 text-xs text-muted">
            <li id="cmd-help-quoted" class="flex gap-1.5">
              <span aria-hidden="true">·</span>
              <span>{t('panel.cmd.help.quoted')}</span>
            </li>
            <li class="flex gap-1.5">
              <span aria-hidden="true">·</span>
              <span>{t('panel.cmd.help.shell')}</span>
            </li>
          </ul>
          <p class="text-xs text-muted">{t('panel.cmd.need')}</p>
        </section>
        <div class="flex flex-wrap gap-1.5">
          <button class={action?.kind === 'no-op' ? btnOn : btn} aria-pressed={action?.kind === 'no-op'} onclick={() => studio.setAction({ kind: 'no-op' })}
            >{t('panel.disable')}</button
          >
          <button class={btn} onclick={() => studio.setAction(null)}>{t('panel.reset')}</button>
        </div>
        {#if ui.advanced}
          <label class="block text-sm">
            {t('panel.custom')}
            <textarea
              class="mt-1 h-20 w-full rounded-lg border border-border-strong bg-panel-2 p-2 font-mono text-xs text-fg"
              placeholder="(macro a b c)"
              aria-describedby="raw-help"
              bind:value={raw}
            ></textarea>
            <span id="raw-help" class="text-xs text-muted">{t('panel.custom.help')}</span>
          </label>
          <button class={btnOn} disabled={!raw.trim()} onclick={() => studio.setAction({ kind: 'raw', text: raw.trim() })}
            >{t('panel.custom.use')}</button
          >
        {/if}
      {/if}
    </div>
  {/if}
</aside>
