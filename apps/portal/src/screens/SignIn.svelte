<script lang="ts">
  import { sendEmailCode, verifyEmailCode } from '@sls/db';
  import { db, niceError } from '../lib/store.svelte';
  import Logo from '../lib/Logo.svelte';
  import { photos, photoUrl } from '@sls/tokens/photos';

  const returning = new URLSearchParams(location.search).has('signin');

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
  <a href="/" class="authbrand"><Logo width={34} />Soft Life Syndicate</a>
  <figure class="authphoto">
    <img src={photoUrl(returning ? 'travel' : 'friends', 900, 560)} alt={photos[returning ? 'travel' : 'friends'].alt} />
    <figcaption>{returning ? 'Good to have you back.' : 'Live soft. Pay smart.'}</figcaption>
  </figure>
  <div class="card authcard">
    {#if step === 'email'}
      <h1 class="serif" style="font-size:32px;line-height:1.1;margin-bottom:8px">{returning ? 'Welcome back' : 'Join or sign in'}</h1>
      <p class="muted" style="font-size:15px;margin-bottom:20px">{returning ? 'Sign in with the email you joined with. No password: we’ll email you a 6-digit code.' : 'No password. We’ll email you a 6-digit code. New here? The same code creates your account.'}</p>
      {#if error}<div class="err" role="alert">{error}</div>{/if}
      <form onsubmit={send}>
        <label class="field"><span>Email</span>
          <input type="email" autocomplete="email" inputmode="email" required bind:value={email} placeholder="you@example.co.za" /></label>
        <button class="cta" disabled={busy || !email}>{busy ? 'Sending…' : returning ? 'Send my sign-in code' : 'Send my code'}</button>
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
  <p class="foot" style="text-align:center">
    {#if returning}New here? <a href="/app/">Join the Syndicate</a>{:else}Already a member? <a href="/app/?signin">Sign in</a>{/if}
    · <a href="/">Back to the site</a></p>
</div>
