<script lang="ts">
  import { t } from '../i18n.svelte';
  import { runner } from '../runner.svelte';
  import { ui } from '../ui.svelte';

  let status = $derived(runner.state.status);

  let label = $derived.by(() => {
    switch (status.state) {
      case 'stopped':
        return t('runner.stopped');
      case 'starting':
        return runner.state.mode === 'external' ? t('runner.waiting') : t('runner.starting');
      case 'running':
        return runner.state.tcpConnected ? t('runner.running') : t('runner.connecting');
      case 'restarting':
        return t('runner.restarting', { attempt: status.attempt });
      case 'failed':
        return t('runner.failed');
    }
  });

  let tone = $derived(
    status.state === 'running' && runner.state.tcpConnected
      ? 'bg-ok'
      : status.state === 'failed'
        ? 'bg-err'
        : status.state === 'stopped'
          ? 'bg-muted'
          : 'bg-accent animate-pulse',
  );

  let title = $derived(
    status.state === 'failed'
      ? status.message
      : status.state === 'stopped' && status.reason
        ? status.reason
        : runner.kanata?.path
          ? t('runner.kanataAt', { version: runner.kanata.version ?? '', path: runner.kanata.path })
          : t('runner.notFound'),
  );
</script>

<div class="flex items-center gap-1.5">
  {#snippet pill()}
    <span class="size-2.5 rounded-full {tone}" aria-hidden="true"></span>
    <span class="font-medium">kanata</span>
    <span class="text-muted">{label}</span>
    {#if runner.state.activeLayer}
      <span class="rounded bg-panel px-1.5 font-mono text-[10px]">{runner.state.activeLayer}</span>
    {/if}
  {/snippet}
  {#if ui.advanced}
    <button
      class="flex items-center gap-2 rounded-lg border border-border-strong bg-panel-2 px-2.5 py-1.5 text-xs"
      {title}
      aria-label={t('runner.ariaLogs', {
        status:
          label + (runner.state.activeLayer ? t('runner.layerSuffix', { layer: runner.state.activeLayer }) : ''),
      })}
      onclick={() => (runner.showLogs = !runner.showLogs)}
    >
      {@render pill()}
    </button>
  {:else}
    <div class="flex items-center gap-2 rounded-lg border border-border bg-panel-2 px-2.5 py-1.5 text-xs" {title} role="status">
      {@render pill()}
    </div>
  {/if}

  <button
    class="rounded-lg border px-2.5 py-1 text-xs font-medium disabled:opacity-50 {runner.active
      ? 'border-border hover:border-err hover:text-err'
      : 'border-ok text-ok hover:bg-ok hover:text-[var(--bg)]'}"
    disabled={runner.busy}
    onclick={runner.toggle}
  >
    {runner.active ? t('runner.stop') : t('runner.start')}
  </button>

  <button
    class="rounded-lg border border-border px-2 py-1 text-xs hover:border-accent disabled:opacity-40"
    disabled={!runner.state.tcpConnected || runner.busy}
    title={t('runner.reloadTitle')}
    aria-label={t('runner.reloadAria')}
    onclick={runner.reload}>⟳</button
  >

  <button
    class="rounded-lg border border-border px-2 py-1 text-xs hover:border-accent"
    title={t('settings.title')}
    aria-label={t('settings.title')}
    onclick={() => (runner.showSettings = true)}>⚙</button
  >
</div>
