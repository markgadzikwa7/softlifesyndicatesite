<script lang="ts">
  import { app, currentDraw, consentOn } from '../lib/store.svelte';
  import { projected, countdown } from '../lib/entries';
  import Logo from '../lib/Logo.svelte';
  import Icon from '../lib/Icon.svelte';
  import DrawFooter from '../lib/DrawFooter.svelte';
  import RotatingHint from '../lib/RotatingHint.svelte';
  import { photoUrl } from '@sls/tokens/photos';

  let { go, openSheet }: { go: (t: string) => void; openSheet: (s: string) => void } = $props();

  const m = $derived(app.membership);
  const tierCode = $derived(m?.membership_tiers?.code ?? 'none');
  const tierName = $derived(m?.membership_tiers?.name ?? 'Not yet a member');
  const proj = $derived(projected(m, app.tiers, app.loyalty));
  const draw = $derived(currentDraw());
  let now = $state(Date.now());
  $effect(() => { const t = setInterval(() => (now = Date.now()), 30000); return () => clearInterval(t); });
  const cd = $derived(draw ? countdown(draw.closes_at, now) : null);

  const statusLabel: Record<string, string> = {
    active: 'Active', pending_payment: 'Awaiting first payment', past_due: 'Payment due', paused: 'Paused',
  };
  let view = $state(0);
  const views = $derived([
    { l: 'Membership', v: m ? statusLabel[m.status] ?? m.status : 'Opening soon', s: '' },
    { l: draw ? draw.title : 'The Major', v: proj ? String(proj.total) : '0', s: proj ? ' projected entries' : ' entries' },
    { l: 'Loyalty streak', v: String(m?.streak_months ?? 0), s: proj ? ` months · ${proj.multiplier.toFixed(1)}×` : ' months' },
  ]);

  const steps = $derived([
    { done: !!app.profile, t: 'Create your profile', s: 'Done. Welcome in.', go: '' },
    { done: !!app.profile?.phone_verified_at, t: 'Verify your phone', s: 'Needed for Major entries', go: 'phone' },
    { done: !!m, t: 'Choose your membership', s: 'Founding memberships open soon', go: 'me' },
    { done: consentOn('marketing_email') || consentOn('marketing_whatsapp'), t: 'Get perk alerts', s: 'Hear when new partners land', go: 'me' },
  ]);
  const left = $derived(steps.filter((s) => !s.done).length);
</script>

<button class="askbar" onclick={() => openSheet('ask')} aria-label="Ask the Concierge">
  <Icon name="search" size={20} />
  <RotatingHint hints={['Find a gym deal near me', 'When does the Major close?', 'How does my streak grow?', 'Which partners are live?']} />
</button>

<div class="grid two">
  <div>
    <div class="wallet">
      <div class="pocket"></div>
      <div class="mcard {tierCode}">
        <div class="wm">Soft Life<small>Syndicate · {tierName}</small></div>
        <div style="display:flex;align-items:flex-end"><Logo width={58} fill={tierCode === 'plus' ? '#E2C68E' : tierCode === 'black' ? '#F2EDE3' : '#1B2E22'} /></div>
      </div>
      <button class="glass" onclick={() => (view = (view + 1) % 3)} aria-label="Switch what the card shows">
        {#key view}<div><div class="lbl">{views[view].l}</div><div class="val tnum">{views[view].v}<small>{views[view].s}</small></div></div>{/key}
        <Icon name="swap" stroke="#F2EDE3" size={22} w={2.4} />
      </button>
    </div>
    <div class="dots" aria-hidden="true">{#each [0, 1, 2] as i}<i class:on={i === view}></i>{/each}</div>
  </div>

  <div class="grid">
    {#if left}
      <div class="card peach">
        <h3 style="color:#8A3F12">First steps</h3>
        <p style="font-size:13px;color:#8A3F12;margin-top:2px">{left} remaining step{left > 1 ? 's' : ''}</p>
        {#each steps as st}
          <button class="li" style="border-color:#EBD3BC" disabled={st.done || !st.go}
            onclick={() => (st.go === 'phone' ? openSheet('phone') : go(st.go))}>
            <span><b style="font-weight:600">{st.t}</b><span class="sub" style="color:#6B5A4C">{st.s}</span></span>
            {#if st.done}<span class="ok"><Icon name="check" size={12} stroke="#fff" w={3.5} /></span>{:else}<span class="no"></span>{/if}
          </button>
        {/each}
      </div>
    {/if}

    <button class="card dark photo-card" style="text-align:left;--bg:url({photoUrl('major', 900, 600)})" onclick={() => go('major')}>
      <div style="display:flex;justify-content:space-between" class="eyebrow"><span>{draw ? draw.title : 'The Major'}</span><span>Free with membership</span></div>
      {#if draw && cd}
        <h3 style="font-size:24px;margin:8px 0 4px">{draw.prize_description}</h3>
        <div style="display:flex;justify-content:space-between;align-items:end">
          <span class="tnum" style="font-size:26px;color:var(--savings-on-dark)">{cd.text}</span>
          <span style="font-size:13px;color:#CFC7B6">{proj ? `${proj.total} projected entries` : 'Join to be entered'}</span>
        </div>
      {:else}
        <h3 style="font-size:24px;margin:8px 0 4px">The first Major is announced soon</h3>
        <p style="font-size:14px;color:#CFC7B6">Every active member is entered automatically. The prize, dates and rules are published before entries open.</p>
      {/if}
    </button>
  </div>
</div>

<div class="sechd"><h2>Your savings</h2></div>
<div class="card empty">
  <h3>Nothing saved yet</h3>
  <p>Savings show here once a partner confirms a redemption. We only count confirmed savings.</p>
</div>
<DrawFooter />
