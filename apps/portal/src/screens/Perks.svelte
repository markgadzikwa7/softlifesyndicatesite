<script lang="ts">
  import { app, db, niceError, type Offer } from '../lib/store.svelte';

  let { go, reveal }: { go: (t: string) => void; reveal: (title: string, code: string, note: string, url?: string) => void } = $props();

  const hasAccess = $derived(app.membership?.status === 'active' || app.membership?.status === 'past_due');
  const cats = $derived(['All', ...new Set(app.offers.map((o) => o.partners?.category ?? 'other'))]);
  let cat = $state('All');
  const shown = $derived(app.offers.filter((o) => cat === 'All' || o.partners?.category === cat));
  let busy = $state('');

  async function open(o: Offer) {
    const name = o.partners?.name ?? 'Partner';
    const until = o.ends_at ? ' · ends ' + new Date(o.ends_at).toLocaleDateString('en-ZA', { day: 'numeric', month: 'long' }) : '';
    if (o.offer_type === 'static_code' && o.static_code) return reveal(name, o.static_code, 'Member code' + until);
    if (o.offer_type === 'affiliate_link' && o.affiliate_url) return reveal(name, '', 'Member price applied at checkout' + until, o.affiliate_url.replace('{click_id}', crypto.randomUUID()));
    busy = o.id;
    try {
      const { data, error } = await db.rpc('claim_offer_code', { p_offer: o.id });
      if (error) throw error;
      reveal(name, data as string, 'Single use · yours alone' + until);
    } catch (e) { reveal(name, '', niceError(e)); }
    busy = '';
  }
</script>

<h1 class="title">Perks</h1>
<p class="lead">Member prices at South African brands. Codes are single use and yours alone.</p>

{#if app.offers.length}
  <div class="catrow">
    {#each cats as c}<button class="cat" class:on={c === cat} onclick={() => (cat = c)}>{c[0].toUpperCase() + c.slice(1)}</button>{/each}
  </div>
  <div class="grid two">
    {#each shown as o (o.id)}
      <button class="perk" onclick={() => open(o)} disabled={busy === o.id}>
        <span class="thumb">{(o.partners?.category ?? 'SLS').slice(0, 3).toUpperCase()}</span>
        <span class="t"><b>{o.partners?.name}</b><span>{o.title}</span></span>
        {#if o.is_flash}<span class="badge">Flash</span>{/if}
      </button>
    {/each}
  </div>
{:else if !hasAccess}
  <div class="card empty">
    <h3>Perks unlock with membership</h3>
    <p>We’re signing our first South African partners in fitness, dining, fashion, tech, travel and auto. Founding members get in first.</p>
    <button class="cta soft" style="margin-top:16px;max-width:280px" onclick={() => go('me')}>See memberships</button>
  </div>
{:else}
  <div class="card empty">
    <h3>First partners landing soon</h3>
    <p>Your membership is active. New perks appear here the moment each partner goes live.</p>
  </div>
{/if}
