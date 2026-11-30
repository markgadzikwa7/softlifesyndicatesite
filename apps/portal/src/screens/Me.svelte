<script lang="ts">
  import { setConsent, signOut } from '@sls/db';
  import { app, db, refresh, consentOn, niceError } from '../lib/store.svelte';
  import { rand } from '../lib/config';
  import Logo from '../lib/Logo.svelte';
  import Icon from '../lib/Icon.svelte';

  let { openSheet, toast }: { openSheet: (s: string) => void; toast: (t: string) => void } = $props();

  const p = $derived(app.profile);
  const m = $derived(app.membership);
  // Tiers are sold on their perks; entries live in the Major tab, beside the free entry route.
  const perks: Record<string, [string, boolean][]> = {
    essentials: [['Full partner portal', true], ['Flash sales', true], ['Early flash-sale access', false], ['Concierge offers', false]],
    plus: [['Full partner portal', true], ['Flash sales', true], ['Early flash-sale access [proposed]', true], ['Concierge offers', false]],
    black: [['Full partner portal', true], ['Flash sales', true], ['Early flash-sale access [proposed]', true], ['Concierge offers [proposed]', true]],
  };
  const look: Record<string, [string, string]> = {
    essentials: ['linear-gradient(135deg,#F2EDE3,#D8CBB0)', '#1B2E22'],
    plus: ['linear-gradient(135deg,#2B4434,#1B2E22 60%,#3A3423)', '#E2C68E'],
    black: ['linear-gradient(135deg,#262626,#0F0F0F)', '#F2EDE3'],
  };
  let ti = $state(1);
  const t = $derived(app.tiers[ti] ?? app.tiers[0]);

  const optional = [
    ['marketing_email', 'Email', 'New perks, flash sales and club news'],
    ['marketing_whatsapp', 'WhatsApp', 'Perk alerts on WhatsApp'],
    ['marketing_sms', 'SMS', 'Occasional SMS alerts'],
    ['winner_publicity', 'Winner publicity', 'If you win, we may share your first name and city'],
    ['partner_lead_share', 'Share my details with partners', 'Only for partners you choose to hear from'],
  ] as const;
  let saving = $state('');

  async function toggle(purpose: (typeof optional)[number][0]) {
    saving = purpose;
    try { await setConsent(db, purpose, !consentOn(purpose)); await refresh(); toast('Saved'); }
    catch (e) { toast(niceError(e)); }
    saving = '';
  }
  async function notifyMe() {
    if (!consentOn('marketing_email')) { await toggle('marketing_email'); }
    toast('We’ll email you when memberships open');
  }
  const phoneMasked = $derived(p?.phone_e164 ? p.phone_e164.replace(/^(\+27)(\d{2})\d{4}(\d{3})$/, '$1 $2 •••• $3') : '');
</script>

{#if p}
  <div style="text-align:center;margin:14px 0 4px">
    <div style="width:64px;height:64px;border-radius:50%;margin:0 auto;background:radial-gradient(circle at 50% 35%,#E7C9A4,#B9875C 70%);display:grid;place-items:center;color:#fff;font-weight:700;font-size:22px">{p.first_name[0]}</div>
    <div class="serif" style="font-size:30px;margin-top:8px">{p.first_name} {p.last_name[0]}.</div>
    <p class="muted" style="font-size:13px">Member since {new Date(p.created_at).toLocaleDateString('en-ZA', { month: 'long', year: 'numeric' })} · referral code {p.referral_code}</p>
  </div>
{/if}

<div class="grid two">
  <div>
    {#if m}
      <div class="sechd"><h2>Your membership</h2></div>
      <div class="list">
        <div class="li"><span>{m.membership_tiers?.name}<span class="sub">{m.billing_cycle === 'annual' ? 'Annual' : 'Monthly'} · debited on the {m.billing_anchor_day}th</span></span><span class="v">{m.status.replace('_', ' ')}</span></div>
        <div class="li"><span>Loyalty streak<span class="sub">Grows to 2.0× at month 11</span></span><span class="v tnum">{m.streak_months} mo</span></div>
        {#if m.card_last4}<div class="li"><span>Card<span class="sub">Ending {m.card_last4}</span></span></div>{/if}
      </div>
    {:else if t}
      <div class="sechd"><h2>Choose your membership</h2></div>
      <div class="seg">{#each app.tiers as tier, i}<button class:on={i === ti} onclick={() => (ti = i)}>{tier.name.replace('Syndicate ', '').replace(' Executive', '')}</button>{/each}</div>
      <div class="tiercard" style="background:{look[t.code]?.[0]};color:{look[t.code]?.[1]}">
        <div style="display:flex;justify-content:space-between"><div class="wm">Soft Life</div><Logo width={64} fill={look[t.code]?.[1]} /></div>
        <div class="tier">{t.name}</div>
      </div>
      <div class="price"><b class="tnum">{rand(t.price_monthly_cents)}</b><span>per month{t.price_annual_cents ? ` · or ${rand(t.price_annual_cents)} a year` : ''}</span></div>
      <div class="list">
        {#each perks[t.code] ?? [] as [label, on]}
          <div class="li"><span>{label}</span>{#if on}<span class="ok"><Icon name="check" size={12} stroke="#fff" w={3.5} /></span>{:else}<span class="no"></span>{/if}</div>
        {/each}
      </div>
      <p class="foot">Each tier is sold on its perks. Major entries are listed in the Major tab, beside the free entry route. [Proposed] perks are not final.</p>
      <button class="cta" disabled style="margin-top:12px">Card payments open soon</button>
      <button class="cta soft" style="margin-top:8px" onclick={notifyMe}>{consentOn('marketing_email') ? 'You’re on the list ✓' : 'Email me when memberships open'}</button>
    {/if}
  </div>

  <div>
    <div class="sechd"><h2>Account</h2></div>
    <div class="list">
      <div class="li"><span>Email<span class="sub">{p?.email}</span></span></div>
      <button class="li" onclick={() => openSheet('phone')} disabled={!!p?.phone_verified_at}>
        <span>Mobile number<span class="sub">{p?.phone_verified_at ? `${phoneMasked} · verified` : 'Needed for Major entries'}</span></span>
        {#if p?.phone_verified_at}<span class="ok"><Icon name="check" size={12} stroke="#fff" w={3.5} /></span>{:else}<Icon name="chev" size={18} />{/if}
      </button>
      <button class="li" onclick={() => openSheet('ask')}><span>Need help?<span class="sub">Ask the Concierge</span></span><Icon name="chev" size={18} /></button>
    </div>

    <div class="sechd"><h2>Your choices</h2></div>
    <div class="list">
      {#each optional as [purpose, label, sub]}
        <button class="li" onclick={() => toggle(purpose)} disabled={saving === purpose} role="switch" aria-checked={consentOn(purpose)}>
          <span>{label}<span class="sub">{sub}</span></span><span class="toggle" class:on={consentOn(purpose)}></span>
        </button>
      {/each}
    </div>
    <p class="foot">Changes are recorded with the date and version of our privacy notice (POPIA). Terms, privacy and giveaway rules can’t be switched off here; ask the Concierge to close your account.</p>
    <button class="cta ghost" style="margin-top:10px" onclick={() => signOut(db)}>Sign out</button>
  </div>
</div>
