// Soft Life Syndicate design tokens. Single source of truth (docs/technical-handoff.md, section 2).
// tokens.css is generated from this file by `npm run build -w @sls/tokens`. Edit here, not there.

export const color = {
  bg: '#F4F0E8',
  card: '#FFFFFF',
  text: '#2A2B27',
  muted: '#6A6B64',
  club: '#1B2E22', // CTAs and dark cards
  bone: '#F2EDE3',
  sky1: '#E3EAF0', // sky gradient start
  sky2: '#EEF1F2', // sky gradient end
  peach: '#F6E3CF',
  savings: '#0E7A4C', // on light surfaces
  savingsOnDark: '#2FD08A', // on club green
  brass: '#B8955A', // hairlines and focus rings only
  bubble: '#ECE8DF', // grey icon bubbles
  line: '#EFEAE0',
};

export const font = {
  serif: "'Source Serif 4 Variable', 'Source Serif 4', Georgia, serif",
  sans: "'Instrument Sans Variable', 'Instrument Sans', system-ui, sans-serif",
};

export const type = {
  hero: { size: '88px', line: '1', track: '-0.025em', weight: 400 },
  section: { size: '64px', line: '1.05', track: '-0.025em', weight: 400 },
  card: { size: '32px', line: '1.33', track: '-0.025em', weight: 400 },
  sub: { size: '20px', line: '1.38', track: '-0.025em', weight: 500 },
  ui: { weight: 500, track: '-0.02em' },
};

export const radius = {
  pill: '999px',
  tile: '16px',
  card: '32px', // 28-32px rounded cards
  cardSm: '28px',
  panel: '64px',
};

export const shadow = {
  card: '0 10px 30px rgba(27,46,34,.06)',
  float: '0 20px 50px rgba(27,46,34,.08)',
  phone: '0 0 0 9px #26282A,0 0 0 11px #9AA0A6,0 40px 80px rgba(27,46,34,.25)',
};

export const layout = { maxWidth: '1210px', gutter: '24px', section: '120px', sectionSm: '84px' };

export default { color, font, type, radius, shadow, layout };
