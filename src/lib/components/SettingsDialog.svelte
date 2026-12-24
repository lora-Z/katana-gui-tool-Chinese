<script lang="ts">
  import { t, type TKey } from '../i18n.svelte';
  import { runner } from '../runner.svelte';
  import { ui } from '../ui.svelte';
  import type { RunnerMode, Settings } from '../types';

  let dialog = $state<HTMLDialogElement>();
  let draft = $state<Settings | null>(null);
  let args = $state('');

  const MODES: { value: RunnerMode; labelKey: TKey; helpKey: TKey }[] = [
    {
      value: 'child-process',
      labelKey: 'settings.mode.child.label',
      helpKey: 'settings.mode.child.help',
    },
    {
      value: 'systemd-user',
      labelKey: 'settings.mode.systemd.label',
      helpKey: 'settings.mode.systemd.help',
    },
    {
      value: 'external',
      labelKey: 'settings.mode.external.label',
      helpKey: 'settings.mode.external.help',
    },
  ];

  $effect(() => {
    if (runner.showSettings && runner.settings) {
      // Use a local copy: reading `draft` here would make the effect loop.
      const copy = structuredClone($state.snapshot(runner.settings));
      args = copy.extraArgs.join(' ');
      draft = copy;
      if (dialog && !dialog.open) dialog.showModal();
    } else if (dialog?.open) {
      dialog.close();
    }
  });

  async function save() {
    if (!draft) return;
    draft.extraArgs = args.split(/\s+/).filter(Boolean);
    await runner.saveSettings(draft);
    runner.showSettings = false;
  }

  const field = 'w-full rounded-md border border-border bg-panel-2 px-2 py-1.5 text-sm';
  const toggles = [
    ['startOnLaunch', 'settings.toggle.startOnLaunch'],
    ['launchAtLogin', 'settings.toggle.launchAtLogin'],
    ['closeToTray', 'settings.toggle.closeToTray'],
    ['followActiveLayer', 'settings.toggle.followActiveLayer'],
  ] as const;
</script>

<dialog
  bind:this={dialog}
  aria-labelledby="settings-title"
  class="m-auto w-[30rem] rounded-2xl border border-border bg-panel p-0 text-fg shadow-2xl backdrop:bg-black/40"
  onclose={() => (runner.showSettings = false)}
>
  {#if draft}
    <form
      class="flex flex-col gap-5 p-5"
      onsubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <h2 id="settings-title" class="text-base font-semibold">{t('settings.title')}</h2>

      <fieldset class="space-y-2">
        <legend class="mb-1 text-xs font-semibold tracking-wider text-muted uppercase">{t('settings.binary')}</legend>
        <div class="flex gap-2">
          <input
            class={field}
            placeholder={t('settings.pathPlaceholder')}
            value={draft.kanataPath ?? ''}
            oninput={(e) => draft && (draft.kanataPath = e.currentTarget.value.trim() || null)}
          />
          <button type="button" class="rounded-md border border-border px-3 text-xs hover:border-accent" onclick={() => runner.detect(draft?.kanataPath ?? null)}
            >{t('settings.check')}</button
          >
        </div>
        <p class="text-xs {runner.kanata?.path && runner.kanata.version ? 'text-ok' : 'text-err'}">
          {#if runner.kanata?.path && runner.kanata.version}
            {t('settings.found', { version: runner.kanata.version, path: runner.kanata.path })}
          {:else if runner.kanata}
            {t('settings.notFound', { error: runner.kanata.error ?? t('settings.notFoundWord') })}
          {/if}
        </p>
      </fieldset>

      <fieldset class="space-y-2">
        <legend class="mb-1 text-xs font-semibold tracking-wider text-muted uppercase">{t('settings.howRuns')}</legend>
        {#each MODES as m (m.value)}
          <label
            class="flex cursor-pointer gap-3 rounded-lg border p-2.5 {draft.mode === m.value ? 'border-accent bg-accent/10' : 'border-border'}"
          >
            <input type="radio" name="mode" class="mt-1 accent-[var(--accent)]" value={m.value} bind:group={draft.mode} />
            <span>
              <span class="block text-sm font-medium">{t(m.labelKey)}</span>
              <span class="block text-xs text-muted">{t(m.helpKey)}</span>
            </span>
          </label>
        {/each}
      </fieldset>

      <div class="grid grid-cols-[7rem_1fr] gap-3">
        <label class="text-xs text-muted">
          {t('settings.port')}
          <input type="number" min="1024" max="65535" class="{field} mt-1 font-mono" bind:value={draft.port} />
        </label>
        <label class="text-xs text-muted" class:hidden={!ui.advanced}>
          {t('settings.extraArgs')}
          <input class="{field} mt-1 font-mono" placeholder="--debug" bind:value={args} />
        </label>
      </div>

      <fieldset class="space-y-2">
        {#each toggles as [key, labelKey] (key)}
          <label class="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" class="accent-[var(--accent)]" bind:checked={draft[key]} />
            {t(labelKey)}
          </label>
        {/each}
      </fieldset>

      <footer class="flex justify-end gap-2">
        <button type="button" class="rounded-lg border border-border px-3 py-1.5 text-sm" onclick={() => (runner.showSettings = false)}
          >{t('settings.cancel')}</button
        >
        <button class="rounded-lg bg-accent px-4 py-1.5 text-sm font-semibold text-accent-fg" disabled={runner.busy}>{t('settings.save')}</button>
      </footer>
    </form>
  {/if}
</dialog>
