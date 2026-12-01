<script lang="ts">
  import { app, currentDraw } from '../lib/store.svelte';
  import { projected, countdown, sast } from '../lib/entries';
  import Icon from '../lib/Icon.svelte';
  import DrawFooter from '../lib/DrawFooter.svelte';
  import { photos, photoUrl } from '@sls/tokens/photos';

  let { openSheet }: { openSheet: (s: string) => void } = $props();

  const draw = $derived(currentDraw());
  const proj = $derived(projected(app.membership, app.tiers, app.loyalty));
  const frozen = $derived(draw ? app.entries.find((e) => e.giveaway_id === draw.id) : undefined);
  let now = $state(Date.now());
  $effect(() => { const t = setInterval(() => (now = Date.now()), 30000); return () => clearInterval(t); });
  const cd = $derived(draw ? countdown(draw.closes_at, now) : null);
  const span = $derived(draw ? new Date(draw.closes_at).getTime() - new Date(draw.opens_at).getTime() : 1);
  const C = 389.6;
  let mounted = $state(false);
  $effect(() => { const r = requestAnimationFrame(() => (mounted = true)); return () => cancelAnimationFrame(r); });

  const eligible = $derived([
    { ok: app.membership?.status === 'active', t: 'Active membership or pass', s: 'Or use the free entry route' },
    { ok: !!app.profile?.phone_verified_at, t: 'Verified SA mobile number', s: 'One account per person', act: 'phone' },
    { ok: !!app.profile && !app.profile.is_excluded_person, t: '18+ and living in South Africa', s: 'Staff and partners are excluded' },
  ]);
  const steps = $derived(draw ? [
    { ok: !!draw.seed_commit_sha256, t: 'Draw seed committed', s: 'Published before entries open' },
    { ok: !!draw.beacon_round, t: 'Public randomness beacon fixed', s: draw.beacon_round ? `${draw.beacon_source} round ${draw.beacon_round}` : 'Fixed before close' },
    { ok: !!draw.frozen_at, t: 'Entry list frozen', s: sast(draw.closes_at) },
    { ok: ['verified', 'published'].includes(draw.status), t: 'Independent auditor sign-off', s: 'Anyone can re-run the check' },
  ] : [
    { ok: false, t: 'Draw seed committed', s: 'Published before entries open' },
    { ok: false, t: 'Public randomness beacon fixed', s: 'drand, a public randomness network' },
    { ok: false, t: 'Entry list frozen at close', s: 'Nothing can be added or changed after' },
    { ok: false, t: 'Independent auditor sign-off', s: 'Anyone can re-run the check' },
  ]);
</script>

<figure class="hero-photo">
  <img src={photoUrl('major', 1400, 560)} alt={photos.major.alt} />
  <figcaption><span class="chip">{draw ? 'This draw' : 'Example prize'}</span>{draw ? draw.prize_description : 'Six months at a luxury gym'}</figcaption>
</figure>
{#if draw && cd}
  <h1 class="title">{draw.title}</h1>
  <p class="lead">{draw.prize_description}. Your entries come free with your membership.</p>
  <div class="grid two">
    <div class="card" style="text-align:center">
      <div class="ring">
        <svg width="150" height="150"><circle cx="75" cy="75" r="62" fill="none" stroke="#E4DCCB" stroke-width="16"/>
          <circle class="arc" cx="75" cy="75" r="62" fill="none" stroke="#1B2E22" stroke-width="16" stroke-linecap="round" stroke-dasharray={C} stroke-dashoffset={mounted ? (C * (1 - Math.max(0.03, Math.min(1, cd.ms / span)))).toFixed(1) : C}/></svg>
        <div class="in"><div><b class="tnum">{cd.d}</b><span>days to close</span></div></div>
      </div>
      <p class="muted" style="font-size:13px">Closes {sast(draw.closes_at)} · live draw {sast(draw.draw_at)}</p>
    </div>
    <div class="list">
      {#if frozen}
        <div class="li"><span>Base entries</span><span class="v tnum">{frozen.base_entries}</span></div>
        <div class="li"><span>Loyalty bonus</span><span class="v tnum" style="color:var(--savings)">{frozen.loyalty_entries}</span></div>
        <div class="li"><span>Pass entries<span class="sub">Count for this draw only</span></span><span class="v tnum">{frozen.pass_entries}</span></div>
        <div class="li"><span><b>Confirmed total</b><span class="sub">Frozen in the audited ledger</span></span><span class="v tnum">{frozen.total_entries}</span></div>
      {:else if proj}
        <div class="li"><span>Base entries<span class="sub">{app.membership?.membership_tiers?.name}, every paid month</span></span><span class="v tnum">{proj.base}</span></div>
        <div class="li"><span>Loyalty bonus<span class="sub">{proj.streak}-month streak · {proj.multiplier.toFixed(1)}×, up to 2.0× at month {proj.capAt}</span></span><span class="v tnum" style="color:var(--savings)">{proj.bonus}</span></div>
        <div class="li"><span><b>Projected total</b><span class="sub">Confirmed when entries freeze at close</span></span><span class="v tnum">{proj.total}</span></div>
      {:else}
        <div class="li"><span>You’re not entered yet<span class="sub">Members are entered automatically. You can also use the free entry route.</span></span></div>
      {/if}
    </div>
  </div>
{:else}
  <h1 class="title">The Major</h1>
  <p class="lead">A monthly prize draw, free with membership. The first one is announced soon. Prize, dates and rules are published before entries open.</p>
{/if}

<div class="grid two">
  <div>
    <div class="sechd"><h2>Are you eligible?</h2></div>
    <div class="list">
      {#each eligible as e}
        <button class="li" disabled={e.ok || !e.act} onclick={() => e.act && openSheet(e.act)}>
          <span>{e.t}<span class="sub">{e.s}</span></span>
          {#if e.ok}<span class="ok"><Icon name="check" size={12} stroke="#fff" w={3.5} /></span>{:else}<span class="no"></span>{/if}
        </button>
      {/each}
    </div>
  </div>
  <div>
    <div class="sechd"><h2>How the draw works</h2></div>
    <div class="list">
      {#each steps as s}
        <div class="li"><span>{s.t}<span class="sub">{s.s}</span></span>
          {#if s.ok}<span class="ok"><Icon name="check" size={12} stroke="#fff" w={3.5} /></span>{:else}<span class="no"></span>{/if}</div>
      {/each}
    </div>
  </div>
</div>
<DrawFooter />
