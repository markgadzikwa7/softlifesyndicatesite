<script lang="ts">
  // Concierge v0: answers common questions from live data, with drifting prompt ideas.
  // The live human/AI concierge comes later; the motion and layout are built for it.
  import { fade, fly } from 'svelte/transition';
  import { expoOut } from 'svelte/easing';
  import { app, currentDraw } from '../lib/store.svelte';
  import { projected, sast } from '../lib/entries';
  import { rand } from '../lib/config';
  import { reply, byId, type Ctx, type Intent } from '../lib/concierge';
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

  const ctx = (): Ctx => {
    const d = currentDraw();
    return {
      firstName: app.profile?.first_name, signedIn: !!app.session, tiers: app.tiers, passes: app.passes,
      draw: d ? { title: d.title, closes_at: d.closes_at, draw_at: d.draw_at } : null,
      projected: projected(app.membership, app.tiers, app.loyalty), memberStatus: app.membership?.status ?? null,
      offersLive: app.offers.length, phoneVerified: !!app.profile?.phone_verified_at, rand, sast, origin: location.origin,
    };
  };
  // Drifting idea chips: the questions members ask most.
  const rowA = ['draw_when', 'prizes', 'price', 'passes', 'free', 'flash'].map((id) => byId[id]);
  const rowB = ['streak', 'fair', 'near', 'privacy', 'missed', 'become_partner'].map((id) => byId[id]);
  const hints = ['Find a gym deal near me', 'When is the next Major?', 'How does my streak grow?', 'Can I enter without paying?', 'What are flash prizes?'];
  let related = $state<Intent[]>([]);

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
  function ask(it: Intent) { asked = it.label; q = ''; related = []; reveal(it.answer(ctx())); }
  function submit(e: Event) {
    e.preventDefault();
    if (!q.trim()) return;
    const r = reply(q, ctx());
    asked = q.trim(); q = '';
    related = r.suggest.map((id) => byId[id]).filter(Boolean);
    reveal(r.text);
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
      {#if related.length && shown === full && !thinking}
        <div class="related" in:fade={{ duration: 300 }}>
          {#each related as it}<button class="sugg" onclick={() => ask(it)}>{it.label}</button>{/each}
        </div>
      {/if}
    {/key}
  </div>
{/if}

<p class="muted try" in:fade={{ duration: 500, delay: 300 }}>Ideas to try</p>
<div class="marquee" in:fade={{ duration: 600, delay: 340 }}>
  {#each [rowA, rowB] as row, r}
    <div class="track" class:rev={r === 1}>
      {#each [0, 1] as copy}
        {#each row as it}
          <button class="sugg" tabindex={copy ? -1 : 0} aria-hidden={copy ? 'true' : undefined} onclick={() => ask(it)}>{it.label}</button>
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
  .related { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 4px; }
  .related .sugg { white-space: normal; text-align: left; }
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
