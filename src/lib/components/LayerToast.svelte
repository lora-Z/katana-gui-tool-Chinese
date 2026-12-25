<script lang="ts">
  import { events } from '../bindings';

  let layer = $state('');

  $effect(() => {
    const unlisten = events.layerToastMsg.listen((e) => {
      layer = e.payload.layer;
    });
    return () => void unlisten.then((f) => f());
  });
</script>

<div class="flex h-screen items-center justify-center p-2" role="status" aria-live="polite">
  {#if layer}
    <div class="max-w-full truncate rounded-2xl border border-border bg-panel px-7 py-2 text-center text-lg font-semibold text-fg shadow-2xl">
      {layer}
    </div>
  {/if}
</div>
