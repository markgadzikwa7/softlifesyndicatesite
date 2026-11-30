<script lang="ts">
  // Cycles short prompt ideas with a vertical slide. Used in the Home search and Concierge input.
  import { fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { motionOK } from './motion';

  let { hints, every = 3200 }: { hints: string[]; every?: number } = $props();
  let i = $state(0);
  $effect(() => {
    if (!motionOK() || hints.length < 2) return;
    const t = setInterval(() => (i = (i + 1) % hints.length), every);
    return () => clearInterval(t);
  });
</script>

<span class="rh" aria-hidden="true">
  {#key i}
    <span class="rh-item" in:fly={{ y: 14, duration: 420, easing: cubicOut }} out:fly={{ y: -14, duration: 260 }}>{hints[i]}</span>
  {/key}
</span>
<span class="sr">{hints[0]}</span>

<style>
  .rh { position: relative; display: inline-grid; overflow: hidden; height: 1.4em; vertical-align: middle; flex: 1; }
  .rh-item { grid-area: 1 / 1; white-space: nowrap; text-overflow: ellipsis; overflow: hidden; }
</style>
