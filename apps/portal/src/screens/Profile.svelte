<script lang="ts">
  // One-time profile + consents. The server (complete_profile) re-checks everything:
  // 18+, province, and the three required consents. Optional consents default to OFF (POPIA).
  import { completeProfile, signOut, type Province } from '@sls/db';
  import { db, app, refresh, niceError } from '../lib/store.svelte';
  import { PROVINCES, LINKS } from '../lib/config';

  let first = $state(''); let last = $state(''); let dob = $state(''); let province = $state<Province | ''>(''); let city = $state('');
  let terms = $state(false); let privacy = $state(false); let rules = $state(false);
  let mEmail = $state(false); let mWhatsapp = $state(false);
  let busy = $state(false); let error = $state('');

  const maxDob = new Date(Date.now() - 18 * 365.25 * 864e5).toISOString().slice(0, 10);
  const ready = $derived(first.trim() && last.trim() && dob && province && terms && privacy && rules);

  async function submit(e: Event) {
    e.preventDefault();
    if (!ready) return;
    busy = true; error = '';
    try {
      await completeProfile(db, {
        firstName: first, lastName: last, dateOfBirth: dob, province: province as Province, city,
        referralCode: new URLSearchParams(location.search).get('ref') ?? undefined,
        consents: { terms: true, privacy: true, giveaway_rules: true, marketing_email: mEmail, marketing_whatsapp: mWhatsapp },
      });
      await refresh();
    } catch (err) { error = niceError(err); }
    busy = false;
  }
</script>

<div class="auth">
  <div class="card">
    <p class="eyebrow" style="color:var(--savings)">Almost there</p>
    <h1 class="serif" style="font-size:30px;line-height:1.1;margin:6px 0 8px">Tell us about you</h1>
    <p class="muted" style="font-size:14.5px;margin-bottom:18px">Signed in as {app.session?.user.email}. Members must be 18 or older and live in South Africa.</p>
    {#if error}<div class="err" role="alert">{error}</div>{/if}
    <form onsubmit={submit}>
      <div class="row2">
        <label class="field"><span>First name</span><input autocomplete="given-name" required bind:value={first} /></label>
        <label class="field"><span>Last name</span><input autocomplete="family-name" required bind:value={last} /></label>
      </div>
      <label class="field"><span>Date of birth</span><input type="date" max={maxDob} autocomplete="bday" required bind:value={dob} /></label>
      <div class="row2">
        <label class="field"><span>Province</span>
          <select required bind:value={province}>
            <option value="" disabled>Choose</option>
            {#each PROVINCES as [code, name]}<option value={code}>{name}</option>{/each}
          </select></label>
        <label class="field"><span>City <small class="muted">(optional)</small></span><input autocomplete="address-level2" bind:value={city} /></label>
      </div>

      <div style="margin:6px 0 4px">
        <label class="check"><input type="checkbox" bind:checked={terms} required />
          <span>I accept the <a href={LINKS.terms} target="_blank" rel="noopener">membership terms</a>.</span></label>
        <label class="check"><input type="checkbox" bind:checked={privacy} required />
          <span>I’ve read the <a href={LINKS.privacy} target="_blank" rel="noopener">privacy notice</a> (POPIA).</span></label>
        <label class="check"><input type="checkbox" bind:checked={rules} required />
          <span>I accept the <a href={LINKS.rules} target="_blank" rel="noopener">giveaway rules</a>. Entries are a free bonus with membership, and a <a href={LINKS.freeEntry} target="_blank" rel="noopener">free entry route</a> is always available.</span></label>
        <p class="eyebrow muted" style="margin:14px 4px 2px">Optional</p>
        <label class="check"><input type="checkbox" bind:checked={mEmail} />
          <span>Email me new perks, flash sales and club news.</span></label>
        <label class="check"><input type="checkbox" bind:checked={mWhatsapp} />
          <span>Send me perks on WhatsApp.</span></label>
      </div>
      <button class="cta" style="margin-top:8px" disabled={busy || !ready}>{busy ? 'Saving…' : 'Join the Syndicate'}</button>
    </form>
    <button class="cta ghost" onclick={() => signOut(db)}>Sign out</button>
  </div>
  <p class="foot" style="text-align:center">You can change the optional choices any time under Me.</p>
</div>
