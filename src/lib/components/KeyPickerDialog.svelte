<script lang="ts">
  import { t, type TKey } from '../i18n.svelte';
  import { codeToName, keyLabel, mouseButtonToName } from '../keys';
  import { EXTRA_KEYS, LAYOUTS } from '../layout';
  import { picker } from '../picker.svelte';
  import Keyboard from './Keyboard.svelte';

  // Group names come from extras.json (English); translated ones take over.
  const GROUP_KEYS: Record<string, TKey> = {
    Mouse: 'picker.group.Mouse',
    Media: 'picker.group.Media',
    Numpad: 'picker.group.Numpad',
    'F13–F24': 'picker.group.f13f24',
  };
  const groupLabel = (group: string) => (group in GROUP_KEYS ? t(GROUP_KEYS[group]!) : group);

  let dialog = $state<HTMLDialogElement>();
  let query = $state('');
  let listening = $state(false);

  const tkl = LAYOUTS.get('ansi_tkl');
  const ALL = [
    ...(tkl?.kind === 'keyboard' ? tkl.keys.map((k) => k.name) : []),
    ...EXTRA_KEYS.flatMap((g) => g.keys),
  ];

  let matches = $derived.by(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return ALL.filter((k) => k.toLowerCase().includes(q) || keyLabel(k).toLowerCase().includes(q)).slice(0, 24);
  });

  $effect(() => {
    if (picker.open) {
      query = '';
      listening = false;
      if (dialog && !dialog.open) dialog.showModal();
    } else if (dialog?.open) {
      dialog.close();
    }
  });

  function onkeydown(e: KeyboardEvent) {
    if (!listening) return;
    const name = codeToName(e.code);
    if (!name) return;
    e.preventDefault();
    e.stopPropagation();
    picker.pick(name);
  }

  function onpointerdown(e: PointerEvent) {
    if (!listening || e.button === 0) return;
    const name = mouseButtonToName(e.button);
    if (!name) return;
    e.preventDefault();
    picker.pick(name);
  }

  const chip =
    'rounded-lg border border-border bg-panel-2 px-2.5 py-1.5 text-xs font-medium hover:border-accent hover:bg-accent/10';
</script>

<dialog
  bind:this={dialog}
  aria-labelledby="picker-title"
  class="m-auto w-[min(1180px,96vw)] rounded-2xl border border-border bg-panel p-0 text-fg shadow-2xl backdrop:bg-black/50"
  onclose={() => picker.close()}
  onkeydowncapture={onkeydown}
  onpointerdowncapture={onpointerdown}
  oncontextmenu={(e) => listening && e.preventDefault()}
>
  {#if picker.open}
    <div class="flex flex-col gap-4 p-5">
      <header class="flex items-center gap-3">
        <h2 id="picker-title" class="text-base font-semibold">{picker.title}</h2>
        <input
          class="ml-auto w-64 rounded-lg border border-border bg-panel-2 px-3 py-1.5 text-sm"
          placeholder={t('picker.search')}
          aria-label={t('picker.searchAria')}
          bind:value={query}
          onkeydown={(e) => {
            if (e.key === 'Enter' && matches[0]) picker.pick(matches[0]);
          }}
        />
        <button
          class="rounded-lg border px-3 py-1.5 text-xs font-medium {listening
            ? 'animate-pulse border-accent bg-accent text-accent-fg'
            : 'border-border hover:border-accent'}"
          onclick={() => (listening = !listening)}
        >
          {listening ? t('picker.pressing') : t('picker.pressToPick')}
        </button>
        <button class="px-2 text-muted hover:text-fg" aria-label={t('picker.close')} onclick={() => picker.close()}>✕</button>
      </header>

      {#if matches.length}
        <div class="flex flex-wrap gap-1.5">
          {#each matches as k (k)}
            <button class={chip} onclick={() => picker.pick(k)}>
              {keyLabel(k)} <code class="ml-1 text-[10px] text-muted">{k}</code>
            </button>
          {/each}
        </div>
      {/if}

      {#if tkl?.kind === 'keyboard'}
        <Keyboard layout={tkl} unit={60} onselect={(k) => picker.pick(k)} />
      {/if}

      <div class="grid gap-3 md:grid-cols-2">
        {#each EXTRA_KEYS as g (g.group)}
          <section>
            <h3 class="mb-1.5 text-[11px] font-semibold tracking-wider text-muted uppercase">{groupLabel(g.group)}</h3>
            <div class="flex flex-wrap gap-1.5">
              {#each g.keys as k (k)}
                <button class={chip} title={k} onclick={() => picker.pick(k)}>{keyLabel(k)}</button>
              {/each}
            </div>
          </section>
        {/each}
      </div>
    </div>
  {/if}
</dialog>
