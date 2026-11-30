<script lang="ts">
  // Concierge v0: answers common questions from live data, with drifting prompt ideas.
  // The live human/AI concierge comes later; the motion and layout are built for it.
  import { fade, fly } from 'svelte/transition';
  import { expoOut } from 'svelte/easing';
  import { app, currentDraw } from '../lib/store.svelte';
  import { projected, sast } from '../lib/entries';
  import { rand, LINKS } from '../lib/config';
  import { motionOK } from '../lib/motion';
  import RotatingHint from '../lib/RotatingHint.svelte';
  import Icon from '../lib/Icon.svelte';

  let q = $state('');
  let asked = $state('');
  let full = $state('');
  let shown = $state('');
  let thinking = $state(false);
  let timer: ReturnType<typeof setInterval> | undefined;

  const hour = Number(new Date().toLocaleString('en-ZA', { timeZone: 'Africa/Johannesburg', hour: '2-digit', hour12: false }));
  const greet = hour < 12 ? 'Morning' : hour < 18 ? 'Afternoon' : 'Evening';

  const QA: [string, () => string][] = [
    ['When does the Major close?', () => {
      const d = currentDraw();
      if (!d) return 'The first Major hasn’t been announced yet. Its prize, dates and rules are published before entries open, and every active member is entered automatically.';
      const p = projected(app.membership, app.tiers, app.loyalty);
      return `${d.title} closes ${sast(d.closes_at)}, with the live draw on ${sast(d.draw_at)}.` + (p ? ` You have ${p.total} projected entries.` : '');
    }],
    ['How much is membership?', () =>
      app.tiers.map((t) => `${t.name} ${rand(t.price_monthly_cents)} a month`).join(', ') + '. Annual plans cost the same as 10 months. Card payments open soon.'],
    ['How does the draw work?', () =>
      'The draw seed is published before entries open and a public randomness beacon is fixed before close. At close the entry list is frozen in a tamper-evident ledger, and an independent auditor checks the result. Anyone can re-run the verification.'],
    ['Can I enter without paying?', () =>
      `Yes. There’s always a free entry route at ${location.origin}${LINKS.freeEntry}. Membership is for the perks; entries are a free bonus.`],
    ['How do I cancel?', () => 'Cancel any time under Me. Your membership runs until the end of the period you’ve paid for.'],
    ['What do you do with my data?', () =>
      'We follow POPIA. Partners only ever see totals, never your name or contact details, unless you choose to share them under Me › Your choices.'],
    ['How does my streak grow?', () =>
      'Every paid month adds 10% to your Major entries, up to 2.0× at month 11. Miss a payment and you have a 7-day grace period before the streak is affected.'],
    ['Which partners are live?', () =>
      app.offers.length ? `There are ${app.offers.length} live perks right now. Open Perks to browse them by category.` :
      'We’re signing our first South African partners in fitness, dining, fashion, tech, travel and auto. They’ll appear in Perks the moment they go live.'],
    ['Why verify my phone?', () =>
      'A verified South African mobile number keeps the draw fair: one person, one account. It’s only needed for Major entries.'],
    ['Find a gym deal near me', () =>
      'Gym partners are being signed now. Once they’re live I’ll be able to find member prices near you.'],
  ];
  const rowA = QA.slice(0, 5), rowB = QA.slice(5);
  const hints = ['Find a gym deal near me', 'When does the Major close?', 'How does my streak grow?', 'Can I enter without paying?'];

  function reveal(text: string) {
    clearInterval(timer);
    full = text; shown = ''; thinking = true;
    const words = text.split(' ');
    const start = () => {
      thinking = false;
      if (!motionOK()) { shown = text; return; }
      let n = 0;
      timer = setInterval(() => { n++; shown = words.slice(0, n).join(' '); if (n >= words.length) clearInterval(timer); }, 28);
    };
    setTimeout(start, motionOK() ? 450 : 0);
  }
  function ask(label: string, fn: () => string) { asked = label; q = ''; reveal(fn()); }
  function submit(e: Event) {
    e.preventDefault();
    if (!q.trim()) return;
    const hit = QA.find(([l]) => l.toLowerCase().split(/\W+/).filter((w) => w.length > 3).some((w) => q.toLowerCase().includes(w)));
    asked = q.trim(); q = '';
    reveal(hit ? hit[1]() : 'The live Concierge launches with our first partners. Until then, try one of the ideas below.');
  }
  $effect(() => () => clearInterval(timer));
</script>

<h2 class="greet serif" in:fly={{ y: 16, duration: 700, easing: expoOut, delay: 120 }}>
  {greet}{app.profile ? `, ${app.profile.first_name}` : ''}.<br /><span class="muted">What can I find you?</span>
</h2>

<form class="askbox" onsubmit={submit} in:fly={{ y: 16, duration: 700, easing: expoOut, delay: 200 }}>
  <span class="ph">{#if !q}<RotatingHint {hints} />{/if}</span>
  <input aria-label="Ask the Concierge" bind:value={q} />
  <button class="send" aria-label="Send" disabled={!q.trim()}><Icon name="arrow" size={18} stroke="#F2EDE3" w={2.4} /></button>
</form>

{#if asked}
  <div class="thread">
    {#key full}
      <p class="you" in:fly={{ x: 24, duration: 450, easing: expoOut }}>{asked}</p>
      <div class="answer" in:fly={{ y: 12, duration: 500, easing: expoOut, delay: 80 }} aria-live="polite">
        {#if thinking}<span class="dots" aria-label="Thinking"><i></i><i></i><i></i></span>
        {:else}{shown}{#if shown !== full}<span class="caret"></span>{/if}{/if}
      </div>
    {/key}
  </div>
{/if}

<p class="muted try" in:fade={{ duration: 500, delay: 300 }}>Ideas to try</p>
<div class="marquee" in:fade={{ duration: 600, delay: 340 }}>
  {#each [rowA, rowB] as row, r}
    <div class="track" class:rev={r === 1}>
      {#each [0, 1] as copy}
        {#each row as [label, fn]}
          <button class="sugg" tabindex={copy ? -1 : 0} aria-hidden={copy ? 'true' : undefined} onclick={() => ask(label, fn)}>{label}</button>
        {/each}
      {/each}
    </div>
  {/each}
</div>

<style>
  .greet { font-size: 30px; line-height: 1.1; margin: 4px 4px 18px; }
  .askbox { position: relative; display: flex; align-items: center; gap: 10px; background: #fff; border-radius: 22px;
    padding: 8px 8px 8px 18px; box-shadow: 0 10px 30px rgba(20, 20, 20, .07); }
  .askbox input { flex: 1; border: 0; outline: 0; height: 44px; background: transparent; font-size: 16px; position: relative; z-index: 1; }
  .ph { position: absolute; left: 18px; right: 64px; top: 50%; transform: translateY(-50%); color: #8C948E; pointer-events: none; display: flex; }
  .send { width: 44px; height: 44px; border-radius: 50%; background: var(--club); display: grid; place-items: center; flex: none; transition: transform .2s, opacity .2s; }
  .send:disabled { opacity: .35; }
  .send:not(:disabled):hover { transform: scale(1.06); }
  .thread { margin: 16px 0 4px; display: grid; gap: 8px; }
  .you { justify-self: end; max-width: 85%; background: var(--club); color: var(--bone); padding: 10px 14px; border-radius: 18px 18px 4px 18px; font-size: 15px; }
  .answer { margin: 0; border-radius: 18px 18px 18px 4px; min-height: 48px; }
  .caret { display: inline-block; width: 2px; height: 1em; background: var(--club); margin-left: 2px; vertical-align: -2px; animation: blink 1s steps(2) infinite; }
  .dots { display: inline-flex; gap: 5px; padding: 4px 0; }
  .dots i { width: 7px; height: 7px; border-radius: 50%; background: #B9B2A4; animation: bob 1s ease-in-out infinite; }
  .dots i:nth-child(2) { animation-delay: .15s; } .dots i:nth-child(3) { animation-delay: .3s; }
  .try { font-size: 14px; margin: 22px 4px 10px; }
  .marquee { display: grid; gap: 10px; margin: 0 -18px; overflow: hidden;
    mask-image: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent); -webkit-mask-image: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent); }
  .track { display: flex; width: max-content; gap: 8px; padding: 0 18px; animation: drift 38s linear infinite; }
  .track.rev { animation-direction: reverse; animation-duration: 44s; }
  .marquee:hover .track, .marquee:focus-within .track { animation-play-state: paused; }
  .sugg { margin: 0; white-space: nowrap; transition: background .2s, color .2s, transform .2s; }
  .sugg:hover { background: var(--club); color: var(--bone); transform: translateY(-2px); }
  @keyframes drift { to { transform: translateX(-50%); } }
  @keyframes blink { 50% { opacity: 0; } }
  @keyframes bob { 0%, 100% { transform: translateY(0); opacity: .5; } 50% { transform: translateY(-4px); opacity: 1; } }
  @media (prefers-reduced-motion: reduce) {
    .track { animation: none; flex-wrap: wrap; width: auto; }
    .track [aria-hidden='true'] { display: none; }
    .caret, .dots i { animation: none; }
  }
</style>
