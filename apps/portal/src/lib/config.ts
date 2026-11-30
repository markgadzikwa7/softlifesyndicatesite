// Public config. The publishable key is designed to ship in client code: RLS protects the data.
// Never put the service_role / secret key here.
export const SUPABASE_URL: string =
  import.meta.env.PUBLIC_SUPABASE_URL || 'https://hoicsphwlywwnrqgvtae.supabase.co';
export const SUPABASE_KEY: string =
  import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_-YTX_UaH1mtuIi7ZbRK66A_Zk3CyDf5';

export const SITE = ''; // same origin as the marketing site
export const LINKS = {
  rules: '/rules',
  freeEntry: '/free-entry',
  privacy: '/privacy',
  terms: '/terms',
};

export const PROVINCES = [
  ['EC', 'Eastern Cape'], ['FS', 'Free State'], ['GP', 'Gauteng'], ['KZN', 'KwaZulu-Natal'],
  ['LP', 'Limpopo'], ['MP', 'Mpumalanga'], ['NC', 'Northern Cape'], ['NW', 'North West'], ['WC', 'Western Cape'],
] as const;

export const rand = (cents: number, dp = 0) =>
  'R' + (cents / 100).toLocaleString('en-ZA', { minimumFractionDigits: dp, maximumFractionDigits: dp }).replace(/ /g, ',');
