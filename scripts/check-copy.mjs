// Compliance guardrail check (docs/technical-handoff.md, section 7). Runs after every build
// and fails it if built pages break a rule that can be checked mechanically.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = 'apps/web/dist';
const pages = readdirSync(dist).filter((f) => f.endsWith('.html'));
const banned = [
  /\bbet(s|ting)?\b/i, /\bgambl/i, /\bcasino/i, /\bjackpot/i, /\bodds\b/i, /\bwager/i,
  /\bpunt(er)?s?\b/i, /\bsweepstake/i, /\braffle/i, /\blucky draw/i,
  /\bbuy (more )?(entries|tickets)\b/i, /\bper (entry|ticket)\b/i, /\bR\s?\d+[^<]{0,20}\b(per|an|for each) entry\b/i,
];
// "lottery" is allowed only where we say it is NOT one.
const allowLottery = /Is this a lottery\?/;
let fail = 0;
for (const f of pages) {
  const html = readFileSync(join(dist, f), 'utf8');
  const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ');
  for (const re of banned) {
    const m = text.match(re);
    if (m) { console.error(`✗ ${f}: banned wording "${m[0]}"`); fail++; }
  }
  const lot = text.match(/[^.?!]*\blotter(y|ies)\b[^.?!]*[.?!]?/gi) || [];
  for (const s of lot) if (!allowLottery.test(s)) { console.error(`✗ ${f}: "lottery" outside the FAQ denial: ${s.trim()}`); fail++; }
  const ph = text.match(/\[[A-Z][A-Za-z .,']{1,40}\]/);
  if (ph) { console.error(`✗ ${f}: bracketed placeholder "${ph[0]}"`); fail++; }
  if (/<script(?![^>]*\bsrc=)[^>]*>/i.test(html)) { console.error(`✗ ${f}: inline <script> (blocked by CSP script-src 'self')`); fail++; }
  if (!html.includes('aria-label="Giveaway terms"')) { console.error(`✗ ${f}: draw footer missing`); fail++; }
  if (!/href="\/free-entry"/.test(html)) { console.error(`✗ ${f}: free entry route link missing`); fail++; }
}
// Portal copy lives in Svelte/TS source (rendered client-side), so scan the source text too.
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? walk(join(d, e.name)) : /\.(svelte|ts)$/.test(e.name) ? [join(d, e.name)] : []);
for (const f of walk('apps/portal/src')) {
  // Lines marked `// match-only` are keyword lists the concierge matches against and never displays.
  const text = readFileSync(f, 'utf8').replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/^.*\/\/ match-only.*$/gm, '');
  for (const re of banned) {
    const m = text.match(re);
    if (m) { console.error(`✗ ${f}: banned wording "${m[0]}"`); fail++; }
  }
  if (/\blotter(y|ies)\b/i.test(text)) { console.error(`✗ ${f}: mentions lottery`); fail++; }
}
if (!readFileSync('apps/portal/src/lib/DrawFooter.svelte', 'utf8').includes('LINKS.freeEntry')) { console.error('✗ portal draw footer lost the free entry link'); fail++; }

if (fail) { console.error(`${fail} guardrail problem(s).`); process.exit(1); }
console.log(`✓ copy guardrails passed on ${pages.length} pages + portal source`);
