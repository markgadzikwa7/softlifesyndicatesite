<script lang="ts">
  import { sendEmailCode, verifyEmailCode } from '@sls/db';
  import { db, niceError } from '../lib/store.svelte';
  import Logo from '../lib/Logo.svelte';

  let email = $state('');
  let code = $state('');
  let step = $state<'email' | 'code'>('email');
  let busy = $state(false);
  let error = $state('');

  const redirectTo = `${location.origin}/app/`;

  async function send(e: Event) {
    e.preventDefault();
    error = ''; busy = true;
    try {
      await sendEmailCode(db, email, redirectTo);
      step = 'code';
    } catch (err) { error = niceError(err); }
    busy = false;
  }

  async function verify(e: Event) {
    e.preventDefault();
    error = ''; busy = true;
    try { await verifyEmailCode(db, email, code); } // onAuthStateChange takes it from here
    catch (err) { error = niceError(err); }
    busy = false;
  }
</script>

<div class="auth">
  <div style="text-align:center;margin:24px 0 20px"><Logo width={64} /></div>
  <div class="card">
    {#if step === 'email'}
      <h1 class="serif" style="font-size:32px;line-height:1.1;margin-bottom:8px">Join or sign in</h1>
      <p class="muted" style="font-size:15px;margin-bottom:20px">No password. We’ll email you a 6-digit code.</p>
      {#if error}<div class="err" role="alert">{error}</div>{/if}
      <form onsubmit={send}>
        <label class="field"><span>Email</span>
          <input type="email" autocomplete="email" inputmode="email" required bind:value={email} placeholder="you@example.co.za" /></label>
        <button class="cta" disabled={busy || !email}>{busy ? 'Sending…' : 'Send my code'}</button>
      </form>
    {:else}
      <h1 class="serif" style="font-size:32px;line-height:1.1;margin-bottom:8px">Check your email</h1>
      <p class="muted" style="font-size:15px;margin-bottom:20px">We sent a code to <b style="color:var(--text)">{email}</b>. Enter it below, or tap the link in the email on this device.</p>
      {#if error}<div class="err" role="alert">{error}</div>{/if}
      <form onsubmit={verify}>
        <label class="field"><span>6-digit code</span>
          <input class="otp" inputmode="numeric" autocomplete="one-time-code" pattern={'[0-9]{6,8}'} maxlength="8" required bind:value={code} /></label>
        <button class="cta" disabled={busy || code.length < 6}>{busy ? 'Checking…' : 'Continue'}</button>
      </form>
      <button class="cta ghost" onclick={() => { step = 'email'; code = ''; error = ''; }}>Use a different email</button>
    {/if}
  </div>
  <p class="foot" style="text-align:center">By continuing you agree to receive sign-in emails. <a href="/">Back to the site</a></p>
</div>
