<script lang="ts">
  import { i18n, t, type Locale } from '../i18n.svelte';
  import { runner } from '../runner.svelte';

  // Native names on purpose: each option reads best to its own speakers.
  const OPTIONS: { value: Locale; label: string }[] = [
    { value: 'zh', label: '中文' },
    { value: 'en', label: 'EN' },
  ];
</script>

<div class="flex rounded-lg border border-border bg-panel-2 p-0.5" role="radiogroup" aria-label={t('app.language')}>
  {#each OPTIONS as o (o.value)}
    <button
      role="radio"
      aria-checked={i18n.locale === o.value}
      title={o.label}
      class="rounded-md px-2 py-1 text-xs transition-colors {i18n.locale === o.value
        ? 'bg-panel text-fg shadow-sm'
        : 'text-muted hover:text-fg'}"
      onclick={() => runner.setLanguage(o.value)}
    >
      {o.label}
    </button>
  {/each}
</div>
