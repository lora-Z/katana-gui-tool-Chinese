<script lang="ts">
  import { t, type TKey } from '../i18n.svelte';
  import { theme, type ThemeChoice } from '../theme.svelte';

  const OPTIONS: { value: ThemeChoice; labelKey: TKey; icon: string }[] = [
    { value: 'light', labelKey: 'theme.light', icon: '☀' },
    { value: 'system', labelKey: 'theme.system', icon: '◐' },
    { value: 'dark', labelKey: 'theme.dark', icon: '☾' },
  ];
</script>

<div class="flex rounded-lg border border-border bg-panel-2 p-0.5" role="radiogroup" aria-label={t('theme.aria')}>
  {#each OPTIONS as o (o.value)}
    <button
      role="radio"
      aria-checked={theme.choice === o.value}
      title={t(o.labelKey)}
      class="rounded-md px-2 py-1 text-xs transition-colors {theme.choice === o.value
        ? 'bg-panel text-fg shadow-sm'
        : 'text-muted hover:text-fg'}"
      onclick={() => theme.set(o.value)}
    >
      <span aria-hidden="true">{o.icon}</span>
      {t(o.labelKey)}
    </button>
  {/each}
</div>
