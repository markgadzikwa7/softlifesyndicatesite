<script lang="ts">
  // Concierge v0: answers common questions from live data. The human/AI concierge comes later.
  import { app, currentDraw } from '../lib/store.svelte';
  import { projected, sast } from '../lib/entries';
  import { rand, LINKS } from '../lib/config';

  let answer = $state('');
  let q = $state('');

  const qs: [string, () => string][] = [
    ['When does the Major close?', () => {
      const d = currentDraw();
      if (!d) return 'The first Major hasn’t been announced yet. Its prize, dates and rules are published before entries open.';
      const p = projected(app.membership, app.tiers, app.loyalty);
      return `${d.title} closes ${sast(d.closes_at)}, with the live draw on ${sast(d.draw_at)}.` + (p ? ` You have ${p.total} projected entries.` : '');
    }],
    ['How much is membership?', () =>
      app.tiers.map((t) => `${t.name} ${rand(t.price_monthly_cents)} a month`).join(', ') + '. Annual plans cost the same as 10 months. Card payments open soon.'],
    ['How does the draw work?', () =>
      'The draw seed is published before entries open and a public randomness beacon is fixed before close. At close the entry list is frozen in a tamper-evident ledger, and an independent auditor checks the result. Anyone can re-run the verification.'],
    ['Can I enter without paying?', () =>
      `Yes. There’s always a free entry route: see ${location.origin}${LINKS.freeEntry}. Membership is for the perks; entries are a free bonus.`],
    ['How do I cancel?', () =>
      'Cancel any time under Me. Your membership runs until the end of the period you’ve paid for.'],
    ['What do you do with my data?', () =>
      'We follow POPIA. Partners only ever see totals, never your name or contact details, unless you choose to share them under Me › Your choices.'],
  ];
</script>

<div class="field" style="margin-bottom:8px">
  <input placeholder="Type what you need" bind:value={q} onkeydown={(e) => e.key === 'Enter' && q.trim() &&
    (answer = 'The live Concierge launches with our first partners. For now, try one of the questions below.')} />
</div>
{#if answer}<div class="answer" aria-live="polite">{answer}</div>{/if}
<p class="muted" style="font-size:14px;margin:14px 4px 10px">You can ask</p>
{#each qs as [label, fn]}<button class="sugg" onclick={() => (answer = fn())}>{label}</button>{/each}
