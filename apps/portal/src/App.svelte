<script lang="ts">
  import { onMount } from 'svelte';
  import { app, boot } from './lib/store.svelte';
  import Logo from './lib/Logo.svelte';
  import Icon from './lib/Icon.svelte';
  import SignIn from './screens/SignIn.svelte';
  import Profile from './screens/Profile.svelte';
  import Home from './screens/Home.svelte';
  import Perks from './screens/Perks.svelte';
  import Major from './screens/Major.svelte';
  import Me from './screens/Me.svelte';
  import Concierge from './screens/Concierge.svelte';
  import PhoneSheet from './screens/PhoneSheet.svelte';

  const TABS = [['home', 'Home'], ['perks', 'Perks'], ['major', 'The Major'], ['me', 'Me']] as const;
  type Tab = (typeof TABS)[number][0];
  const fromHash = (): Tab => (TABS.find(([k]) => location.hash === '#/' + k)?.[0] ?? 'home');
  let tab = $state<Tab>(fromHash());
  function go(t: string) { location.hash = '/' + t; }

  let sheet = $state<'' | 'ask' | 'phone' | 'code'>('');
  let code = $state({ title: '', code: '', note: '', url: '' });
  let toastMsg = $state('');
  function toast(t: string) { toastMsg = t; setTimeout(() => (toastMsg = ''), 1800); }
  function openSheet(s: string) { sheet = s as typeof sheet; }
  function reveal(title: string, c: string, note: string, url = '') { code = { title, code: c, note, url }; sheet = 'code'; }
  async function copy() {
    try { await navigator.clipboard.writeText(code.code); toast('Code copied'); } catch { toast('Select the code to copy'); }
  }

  onMount(() => {
    boot();
    const onHash = () => { tab = fromHash(); scrollTo(0, 0); };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && (sheet = '');
    addEventListener('hashchange', onHash); addEventListener('keydown', onKey);
    return () => { removeEventListener('hashchange', onHash); removeEventListener('keydown', onKey); };
  });

  const titles: Record<string, string> = { ask: 'Ask the Concierge', phone: 'Verify your mobile', code: '' };
</script>

{#if toastMsg}<div class="toast" role="status">{toastMsg}</div>{/if}

{#if !app.ready}
  <div class="spinner" aria-label="Loading"></div>
{:else if !app.session}
  <SignIn />
{:else if !app.profile}
  <Profile />
{:else}
  <div class="shell">
    <header class="topbar">
      <a class="brand" href="/"><Logo width={28} />Soft Life Syndicate</a>
      <nav class="toptabs" aria-label="Sections">
        {#each TABS as [k, label]}<button class:on={tab === k} onclick={() => go(k)} aria-current={tab === k ? 'page' : undefined}>{label}</button>{/each}
        <button onclick={() => openSheet('ask')}>Concierge</button>
      </nav>
    </header>
    <main>
      {#if tab === 'home'}<Home {go} {openSheet} />
      {:else if tab === 'perks'}<Perks {go} {reveal} />
      {:else if tab === 'major'}<Major {openSheet} />
      {:else}<Me {openSheet} {toast} />{/if}
    </main>
  </div>

  <nav class="nav" aria-label="Main">
    <div class="pill">
      {#each TABS as [k, label]}
        <button class="tab" class:on={tab === k} onclick={() => go(k)} aria-current={tab === k ? 'page' : undefined}>
          <Icon name={k} />{k === 'major' ? 'Major' : label}</button>
      {/each}
    </div>
    <button class="ai" onclick={() => openSheet('ask')} aria-label="Ask the Concierge">
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#1B2E22" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/><path d="M11 7.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z" fill="#B8955A" stroke="none"/></svg>
    </button>
  </nav>

  {#if sheet}
    <div class="scrim" onclick={() => (sheet = '')} aria-hidden="true"></div>
    <div class="sheet" role="dialog" aria-modal="true" aria-label={sheet === 'code' ? code.title : titles[sheet]}>
      <div class="grab"></div>
      <div class="sheethd">
        <button class="round" onclick={() => (sheet = '')} aria-label="Close"><Icon name="x" size={18} /></button>
        <h3>{sheet === 'code' ? code.title : titles[sheet]}</h3><span style="width:42px"></span>
      </div>
      {#if sheet === 'ask'}<Concierge />
      {:else if sheet === 'phone'}<PhoneSheet done={() => { sheet = ''; toast('Number verified'); }} />
      {:else if sheet === 'code'}
        {#if code.code}
          <div class="card tnum" style="font-size:30px;font-weight:600;text-align:center;letter-spacing:.06em;user-select:all;padding:22px 0">{code.code}</div>
          <p class="muted" style="text-align:center;font-size:13.5px;margin:10px 0 4px">{code.note}</p>
          <button class="cta" style="margin-top:10px" onclick={copy}>Copy code</button>
        {:else if code.url}
          <p class="muted" style="text-align:center;font-size:14px;margin-bottom:12px">{code.note}</p>
          <a class="cta" href={code.url} target="_blank" rel="noopener sponsored">Shop with member price</a>
        {:else}<div class="err">{code.note}</div>{/if}
        <button class="cta soft" style="margin-top:8px" onclick={() => (sheet = '')}>Done</button>
      {/if}
    </div>
  {/if}
{/if}
