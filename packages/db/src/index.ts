// Shared Supabase client + sign-in helpers for the portal and PWA (build step 3).
// Flow: email code -> complete profile (name, DOB, province, consents) -> phone code.
// A verified SA phone is required for draw eligibility; perks work without it.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

export type { Database };
export type Db = SupabaseClient<Database>;
export type Province = 'EC' | 'FS' | 'GP' | 'KZN' | 'LP' | 'MP' | 'NC' | 'NW' | 'WC';

// Bump when the terms / privacy notice / giveaway rules change; it is stored with every consent.
export const LEGAL_DOC_VERSION = 'v0-draft-2026-11';

export function createDb(url: string, publishableKey: string): Db {
  return createClient<Database>(url, publishableKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' },
  });
}

/** 1. Send a 6-digit code (and magic link) to the email. Creates the auth user if new. */
export async function sendEmailCode(db: Db, email: string, redirectTo?: string) {
  const { error } = await db.auth.signInWithOtp({
    email: email.trim().toLowerCase(),
    options: { shouldCreateUser: true, emailRedirectTo: redirectTo },
  });
  if (error) throw error;
}

/** 2. Verify the email code. */
export async function verifyEmailCode(db: Db, email: string, code: string) {
  const { data, error } = await db.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code.trim(), type: 'email' });
  if (error) throw error;
  return data.session;
}

/** Does the signed-in user still need to complete their profile? */
export async function needsProfile(db: Db): Promise<boolean> {
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) return false;
  const { data } = await db.from('users').select('id').eq('id', auth.user.id).maybeSingle();
  return !data;
}

export interface ProfileInput {
  firstName: string;
  lastName: string;
  dateOfBirth: string; // YYYY-MM-DD; DB rejects under-18s
  province: Province;
  city?: string;
  referralCode?: string;
  consents: {
    terms: true;
    privacy: true;
    giveaway_rules: true;
    marketing_email?: boolean;
    marketing_sms?: boolean;
    marketing_whatsapp?: boolean;
    winner_publicity?: boolean;
    partner_lead_share?: boolean;
  };
}

/** 3. One-time profile + consents (server checks 18+, required consents, province). */
export async function completeProfile(db: Db, p: ProfileInput) {
  const { data, error } = await db.rpc('complete_profile', {
    p_first_name: p.firstName,
    p_last_name: p.lastName,
    p_date_of_birth: p.dateOfBirth,
    p_province: p.province,
    p_consents: p.consents,
    p_doc_version: LEGAL_DOC_VERSION,
    p_city: p.city,
    p_referral_code: p.referralCode,
  });
  if (error) throw error;
  return data;
}

/** SA numbers only: "082 123 4567", "0821234567", "27821234567" or "+27821234567" -> "+27821234567". */
export function toSaE164(input: string): string | null {
  const d = input.replace(/[^\d+]/g, '');
  const m = d.match(/^(?:\+?27|0)([6-8]\d{8})$/);
  return m ? `+27${m[1]}` : null;
}

/** 4. Send an SMS code to attach a phone to the account. */
export async function sendPhoneCode(db: Db, phone: string) {
  const e164 = toSaE164(phone);
  if (!e164) throw new Error('Enter a South African mobile number');
  const { error } = await db.auth.updateUser({ phone: e164 });
  if (error) throw error;
  return e164;
}

/** 5. Verify the SMS code. A DB trigger copies the verified number to users.phone_verified_at. */
export async function verifyPhoneCode(db: Db, phone: string, code: string) {
  const e164 = toSaE164(phone);
  if (!e164) throw new Error('Enter a South African mobile number');
  const { error } = await db.auth.verifyOtp({ phone: e164, token: code.trim(), type: 'phone_change' });
  if (error) throw error;
}

/** Change an optional consent (marketing, winner publicity, partner lead share). */
export async function setConsent(
  db: Db,
  purpose: 'marketing_email' | 'marketing_sms' | 'marketing_whatsapp' | 'winner_publicity' | 'partner_lead_share',
  granted: boolean,
) {
  const { error } = await db.rpc('set_consent', { p_purpose: purpose, p_granted: granted, p_doc_version: LEGAL_DOC_VERSION });
  if (error) throw error;
}

export async function signOut(db: Db) {
  await db.auth.signOut();
}
