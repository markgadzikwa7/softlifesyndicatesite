<script lang="ts">
  import { sendPhoneCode, verifyPhoneCode, toSaE164 } from '@sls/db';
  import { db, refresh, niceError } from '../lib/store.svelte';

  let { done }: { done: () => void } = $props();
  let phone = $state(''); let code = $state(''); let sent = $state('');
  let busy = $state(false); let error = $state('');
  const valid = $derived(!!toSaE164(phone));

  async function send(e: Event) {
    e.preventDefault(); busy = true; error = '';
    try { sent = await sendPhoneCode(db, phone); } catch (err) { error = niceError(err); }
    busy = false;
  }
  async function verify(e: Event) {
    e.preventDefault(); busy = true; error = '';
    try { await verifyPhoneCode(db, sent, code); await refresh(); done(); } catch (err) { error = niceError(err); }
    busy = false;
  }
</script>

<p class="muted" style="font-size:14.5px;margin-bottom:14px;line-height:1.45">A verified South African mobile number is needed for Major entries. It keeps the draw fair: one person, one account.</p>
{#if error}<div class="err" role="alert">{error}</div>{/if}
{#if !sent}
  <form onsubmit={send}>
    <label class="field"><span>Mobile number</span><input type="tel" inputmode="tel" autocomplete="tel" placeholder="082 123 4567" bind:value={phone} /></label>
    <button class="cta" disabled={busy || !valid}>{busy ? 'Sending…' : 'Send code by SMS'}</button>
  </form>
{:else}
  <form onsubmit={verify}>
    <label class="field"><span>Code sent to {sent}</span><input class="otp" inputmode="numeric" autocomplete="one-time-code" maxlength="8" bind:value={code} /></label>
    <button class="cta" disabled={busy || code.length < 6}>{busy ? 'Checking…' : 'Verify'}</button>
    <button type="button" class="cta ghost" onclick={() => { sent = ''; code = ''; }}>Change number</button>
  </form>
{/if}
