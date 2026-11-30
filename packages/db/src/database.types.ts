// GENERATED from the live Supabase schema. Regenerate after every migration.
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      admin_audit_log: {
        Row: {
          action: string
          actor_id: string | null
          after: Json | null
          before: Json | null
          created_at: string
          entity: string
          entity_id: string
          id: number
          ip_address: unknown
        }
        Insert: {
          action: string
          actor_id?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          entity: string
          entity_id: string
          id?: never
          ip_address?: unknown
        }
        Update: {
          action?: string
          actor_id?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          entity?: string
          entity_id?: string
          id?: never
          ip_address?: unknown
        }
        Relationships: [
          {
            foreignKeyName: "admin_audit_log_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_exports: {
        Row: {
          files: Json
          generated_at: string
          generated_by: string
          giveaway_id: string
          id: number
          pack_sha256: string
          pack_uri: string
        }
        Insert: {
          files: Json
          generated_at?: string
          generated_by: string
          giveaway_id: string
          id?: never
          pack_sha256: string
          pack_uri: string
        }
        Update: {
          files?: Json
          generated_at?: string
          generated_by?: string
          giveaway_id?: string
          id?: never
          pack_sha256?: string
          pack_uri?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_exports_generated_by_fkey"
            columns: ["generated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_exports_giveaway_id_fkey"
            columns: ["giveaway_id"]
            isOneToOne: false
            referencedRelation: "giveaways"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_exports_giveaway_id_fkey"
            columns: ["giveaway_id"]
            isOneToOne: false
            referencedRelation: "my_draw_entries"
            referencedColumns: ["giveaway_id"]
          },
        ]
      }
      auditor_attestations: {
        Row: {
          attested_at: string
          auditor_user_id: string
          firm_name: string
          giveaway_id: string
          id: number
          notes: string | null
          professional_reg: string
          result: string
          signed_pdf_sha256: string
          signed_pdf_uri: string
          verify_output_sha256: string
        }
        Insert: {
          attested_at?: string
          auditor_user_id: string
          firm_name: string
          giveaway_id: string
          id?: never
          notes?: string | null
          professional_reg: string
          result: string
          signed_pdf_sha256: string
          signed_pdf_uri: string
          verify_output_sha256: string
        }
        Update: {
          attested_at?: string
          auditor_user_id?: string
          firm_name?: string
          giveaway_id?: string
          id?: never
          notes?: string | null
          professional_reg?: string
          result?: string
          signed_pdf_sha256?: string
          signed_pdf_uri?: string
          verify_output_sha256?: string
        }
        Relationships: [
          {
            foreignKeyName: "auditor_attestations_auditor_user_id_fkey"
            columns: ["auditor_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "auditor_attestations_giveaway_id_fkey"
            columns: ["giveaway_id"]
            isOneToOne: false
            referencedRelation: "giveaways"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "auditor_attestations_giveaway_id_fkey"
            columns: ["giveaway_id"]
            isOneToOne: false
            referencedRelation: "my_draw_entries"
            referencedColumns: ["giveaway_id"]
          },
        ]
      }
      consents: {
        Row: {
          created_at: string
          doc_version: string
          granted: boolean
          id: number
          ip_address: unknown
          purpose: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          doc_version: string
          granted: boolean
          id?: never
          ip_address?: unknown
          purpose: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          doc_version?: string
          granted?: boolean
          id?: never
          ip_address?: unknown
          purpose?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "consents_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      draw_results: {
        Row: {
          accepted_at: string | null
          created_at: string
          derivation_idx: number
          giveaway_id: string
          id: number
          ledger_seq: number
          notified_at: string | null
          position: number
          status: Database["public"]["Enums"]["draw_result_status"]
          status_reason: string | null
          ticket_number: number
          user_id: string
        }
        Insert: {
          accepted_at?: string | null
          created_at?: string
          derivation_idx: number
          giveaway_id: string
          id?: never
          ledger_seq: number
          notified_at?: string | null
          position: number
          status?: Database["public"]["Enums"]["draw_result_status"]
          status_reason?: string | null
          ticket_number: number
          user_id: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          derivation_idx?: number
          giveaway_id?: string
          id?: never
          ledger_seq?: number
          notified_at?: string | null
          position?: number
          status?: Database["public"]["Enums"]["draw_result_status"]
          status_reason?: string | null
          ticket_number?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "draw_results_giveaway_id_fkey"
            columns: ["giveaway_id"]
            isOneToOne: false
            referencedRelation: "giveaways"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "draw_results_giveaway_id_fkey"
            columns: ["giveaway_id"]
            isOneToOne: false
            referencedRelation: "my_draw_entries"
            referencedColumns: ["giveaway_id"]
          },
          {
            foreignKeyName: "draw_results_ledger_seq_fkey"
            columns: ["ledger_seq"]
            isOneToOne: false
            referencedRelation: "entry_ledger"
            referencedColumns: ["seq"]
          },
          {
            foreignKeyName: "draw_results_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      entry_ledger: {
        Row: {
          created_at: string
          entrant_ref: string
          entries: number
          free_entry_id: number | null
          giveaway_id: string
          one_off_pass_entry_id: number | null
          prev_hash: string
          row_hash: string
          seq: number
          source: Database["public"]["Enums"]["entry_source"]
          subscription_entry_id: number | null
          ticket_from: number
          ticket_to: number
          user_id: string
        }
        Insert: {
          created_at?: string
          entrant_ref: string
          entries: number
          free_entry_id?: number | null
          giveaway_id: string
          one_off_pass_entry_id?: number | null
          prev_hash: string
          row_hash: string
          seq?: never
          source: Database["public"]["Enums"]["entry_source"]
          subscription_entry_id?: number | null
          ticket_from: number
          ticket_to: number
          user_id: string
        }
        Update: {
          created_at?: string
          entrant_ref?: string
          entries?: number
          free_entry_id?: number | null
          giveaway_id?: string
          one_off_pass_entry_id?: number | null
          prev_hash?: string
          row_hash?: string
          seq?: never
          source?: Database["public"]["Enums"]["entry_source"]
          subscription_entry_id?: number | null
          ticket_from?: number
          ticket_to?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "entry_ledger_free_entry_id_fkey"
            columns: ["free_entry_id"]
            isOneToOne: false
            referencedRelation: "free_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entry_ledger_giveaway_id_fkey"
            columns: ["giveaway_id"]
            isOneToOne: false
            referencedRelation: "giveaways"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entry_ledger_giveaway_id_fkey"
            columns: ["giveaway_id"]
            isOneToOne: false
            referencedRelation: "my_draw_entries"
            referencedColumns: ["giveaway_id"]
          },
          {
            foreignKeyName: "entry_ledger_one_off_pass_entry_id_fkey"
            columns: ["one_off_pass_entry_id"]
            isOneToOne: false
            referencedRelation: "one_off_pass_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entry_ledger_subscription_entry_id_fkey"
            columns: ["subscription_entry_id"]
            isOneToOne: false
            referencedRelation: "subscription_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entry_ledger_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      free_entries: {
        Row: {
          channel: string
          created_at: string
          entries: number
          giveaway_id: string
          id: number
          user_id: string
        }
        Insert: {
          channel: string
          created_at?: string
          entries?: number
          giveaway_id: string
          id?: never
          user_id: string
        }
        Update: {
          channel?: string
          created_at?: string
          entries?: number
          giveaway_id?: string
          id?: never
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "free_entries_giveaway_id_fkey"
            columns: ["giveaway_id"]
            isOneToOne: false
            referencedRelation: "giveaways"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "free_entries_giveaway_id_fkey"
            columns: ["giveaway_id"]
            isOneToOne: false
            referencedRelation: "my_draw_entries"
            referencedColumns: ["giveaway_id"]
          },
          {
            foreignKeyName: "free_entries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      giveaways: {
        Row: {
          beacon_randomness: string | null
          beacon_round: number | null
          beacon_signature: string | null
          beacon_source: string
          cadence: string
          closes_at: string
          created_at: string
          created_by: string | null
          draw_at: string
          drawn_at: string | null
          frozen_at: string | null
          id: string
          ledger_head_hash: string | null
          loyalty_rule_version: number
          manifest_sha256: string | null
          opens_at: string
          prize_description: string
          prize_value_cents: number
          reserves_count: number
          rules_sha256: string
          rules_url: string
          seed_commit_sha256: string | null
          server_seed_hex: string | null
          slug: string
          status: Database["public"]["Enums"]["giveaway_status"]
          title: string
          total_entrants: number | null
          total_entries: number | null
          winners_count: number
        }
        Insert: {
          beacon_randomness?: string | null
          beacon_round?: number | null
          beacon_signature?: string | null
          beacon_source?: string
          cadence: string
          closes_at: string
          created_at?: string
          created_by?: string | null
          draw_at: string
          drawn_at?: string | null
          frozen_at?: string | null
          id?: string
          ledger_head_hash?: string | null
          loyalty_rule_version: number
          manifest_sha256?: string | null
          opens_at: string
          prize_description: string
          prize_value_cents: number
          reserves_count?: number
          rules_sha256: string
          rules_url: string
          seed_commit_sha256?: string | null
          server_seed_hex?: string | null
          slug: string
          status?: Database["public"]["Enums"]["giveaway_status"]
          title: string
          total_entrants?: number | null
          total_entries?: number | null
          winners_count?: number
        }
        Update: {
          beacon_randomness?: string | null
          beacon_round?: number | null
          beacon_signature?: string | null
          beacon_source?: string
          cadence?: string
          closes_at?: string
          created_at?: string
          created_by?: string | null
          draw_at?: string
          drawn_at?: string | null
          frozen_at?: string | null
          id?: string
          ledger_head_hash?: string | null
          loyalty_rule_version?: number
          manifest_sha256?: string | null
          opens_at?: string
          prize_description?: string
          prize_value_cents?: number
          reserves_count?: number
          rules_sha256?: string
          rules_url?: string
          seed_commit_sha256?: string | null
          server_seed_hex?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["giveaway_status"]
          title?: string
          total_entrants?: number | null
          total_entries?: number | null
          winners_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "giveaways_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount_cents: number
          attempt_count: number
          created_at: string
          dunning_stage: number
          gateway_reference: string | null
          id: string
          membership_id: string
          next_retry_at: string | null
          paid_at: string | null
          paid_via: Database["public"]["Enums"]["pay_gateway"] | null
          period_end: string
          period_start: string
          status: Database["public"]["Enums"]["invoice_status"]
        }
        Insert: {
          amount_cents: number
          attempt_count?: number
          created_at?: string
          dunning_stage?: number
          gateway_reference?: string | null
          id?: string
          membership_id: string
          next_retry_at?: string | null
          paid_at?: string | null
          paid_via?: Database["public"]["Enums"]["pay_gateway"] | null
          period_end: string
          period_start: string
          status?: Database["public"]["Enums"]["invoice_status"]
        }
        Update: {
          amount_cents?: number
          attempt_count?: number
          created_at?: string
          dunning_stage?: number
          gateway_reference?: string | null
          id?: string
          membership_id?: string
          next_retry_at?: string | null
          paid_at?: string | null
          paid_via?: Database["public"]["Enums"]["pay_gateway"] | null
          period_end?: string
          period_start?: string
          status?: Database["public"]["Enums"]["invoice_status"]
        }
        Relationships: [
          {
            foreignKeyName: "invoices_membership_id_fkey"
            columns: ["membership_id"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["id"]
          },
        ]
      }
      loyalty_rules: {
        Row: {
          bonus_entries: number
          effective_from: string
          effective_to: string | null
          id: number
          min_streak_months: number
          tier_id: number
          version: number
        }
        Insert: {
          bonus_entries: number
          effective_from: string
          effective_to?: string | null
          id?: never
          min_streak_months: number
          tier_id: number
          version: number
        }
        Update: {
          bonus_entries?: number
          effective_from?: string
          effective_to?: string | null
          id?: never
          min_streak_months?: number
          tier_id?: number
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "loyalty_rules_tier_id_fkey"
            columns: ["tier_id"]
            isOneToOne: false
            referencedRelation: "membership_tiers"
            referencedColumns: ["id"]
          },
        ]
      }
      membership_events: {
        Row: {
          actor: string
          created_at: string
          from_status: Database["public"]["Enums"]["membership_status"] | null
          id: number
          membership_id: string
          reason: string
          streak_after: number | null
          streak_before: number | null
          to_status: Database["public"]["Enums"]["membership_status"]
        }
        Insert: {
          actor?: string
          created_at?: string
          from_status?: Database["public"]["Enums"]["membership_status"] | null
          id?: never
          membership_id: string
          reason: string
          streak_after?: number | null
          streak_before?: number | null
          to_status: Database["public"]["Enums"]["membership_status"]
        }
        Update: {
          actor?: string
          created_at?: string
          from_status?: Database["public"]["Enums"]["membership_status"] | null
          id?: never
          membership_id?: string
          reason?: string
          streak_after?: number | null
          streak_before?: number | null
          to_status?: Database["public"]["Enums"]["membership_status"]
        }
        Relationships: [
          {
            foreignKeyName: "membership_events_membership_id_fkey"
            columns: ["membership_id"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["id"]
          },
        ]
      }
      membership_tiers: {
        Row: {
          active: boolean
          base_entries_per_draw: number
          code: string
          id: number
          name: string
          price_annual_cents: number | null
          price_monthly_cents: number
          sort_order: number
        }
        Insert: {
          active?: boolean
          base_entries_per_draw: number
          code: string
          id?: never
          name: string
          price_annual_cents?: number | null
          price_monthly_cents: number
          sort_order: number
        }
        Update: {
          active?: boolean
          base_entries_per_draw?: number
          code?: string
          id?: never
          name?: string
          price_annual_cents?: number | null
          price_monthly_cents?: number
          sort_order?: number
        }
        Relationships: []
      }
      memberships: {
        Row: {
          billing_anchor_day: number
          billing_cycle: Database["public"]["Enums"]["billing_cycle"]
          cancel_at_period_end: boolean
          card_exp: string | null
          card_fingerprint: string | null
          card_last4: string | null
          current_period_end: string | null
          current_period_start: string | null
          ended_at: string | null
          gateway: Database["public"]["Enums"]["pay_gateway"]
          gateway_auth_ref: string | null
          gateway_customer_ref: string | null
          id: string
          next_charge_at: string | null
          shields_used_12m: number
          started_at: string
          status: Database["public"]["Enums"]["membership_status"]
          streak_last_paid_period: string | null
          streak_months: number
          streak_shield_until: string | null
          tier_id: number
          updated_at: string
          user_id: string
        }
        Insert: {
          billing_anchor_day?: number
          billing_cycle?: Database["public"]["Enums"]["billing_cycle"]
          cancel_at_period_end?: boolean
          card_exp?: string | null
          card_fingerprint?: string | null
          card_last4?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          ended_at?: string | null
          gateway?: Database["public"]["Enums"]["pay_gateway"]
          gateway_auth_ref?: string | null
          gateway_customer_ref?: string | null
          id?: string
          next_charge_at?: string | null
          shields_used_12m?: number
          started_at?: string
          status?: Database["public"]["Enums"]["membership_status"]
          streak_last_paid_period?: string | null
          streak_months?: number
          streak_shield_until?: string | null
          tier_id: number
          updated_at?: string
          user_id: string
        }
        Update: {
          billing_anchor_day?: number
          billing_cycle?: Database["public"]["Enums"]["billing_cycle"]
          cancel_at_period_end?: boolean
          card_exp?: string | null
          card_fingerprint?: string | null
          card_last4?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          ended_at?: string | null
          gateway?: Database["public"]["Enums"]["pay_gateway"]
          gateway_auth_ref?: string | null
          gateway_customer_ref?: string | null
          id?: string
          next_charge_at?: string | null
          shields_used_12m?: number
          started_at?: string
          status?: Database["public"]["Enums"]["membership_status"]
          streak_last_paid_period?: string | null
          streak_months?: number
          streak_shield_until?: string | null
          tier_id?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "memberships_tier_id_fkey"
            columns: ["tier_id"]
            isOneToOne: false
            referencedRelation: "membership_tiers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          channel: string
          created_at: string
          dedupe_key: string | null
          id: number
          provider_ref: string | null
          status: string
          template: string
          user_id: string
        }
        Insert: {
          channel: string
          created_at?: string
          dedupe_key?: string | null
          id?: never
          provider_ref?: string | null
          status?: string
          template: string
          user_id: string
        }
        Update: {
          channel?: string
          created_at?: string
          dedupe_key?: string | null
          id?: never
          provider_ref?: string | null
          status?: string
          template?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      offer_codes: {
        Row: {
          assigned_at: string | null
          assigned_to: string | null
          code: string
          id: number
          offer_id: string
          status: Database["public"]["Enums"]["code_status"]
        }
        Insert: {
          assigned_at?: string | null
          assigned_to?: string | null
          code: string
          id?: never
          offer_id: string
          status?: Database["public"]["Enums"]["code_status"]
        }
        Update: {
          assigned_at?: string | null
          assigned_to?: string | null
          code?: string
          id?: never
          offer_id?: string
          status?: Database["public"]["Enums"]["code_status"]
        }
        Relationships: [
          {
            foreignKeyName: "offer_codes_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_codes_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
        ]
      }
      offer_events: {
        Row: {
          click_id: string | null
          code_id: number | null
          created_at: string
          event: string
          id: number
          offer_id: string
          user_id: string
        }
        Insert: {
          click_id?: string | null
          code_id?: number | null
          created_at?: string
          event: string
          id?: never
          offer_id: string
          user_id: string
        }
        Update: {
          click_id?: string | null
          code_id?: number | null
          created_at?: string
          event?: string
          id?: never
          offer_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "offer_events_code_id_fkey"
            columns: ["code_id"]
            isOneToOne: false
            referencedRelation: "offer_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_events_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      offers: {
        Row: {
          affiliate_url: string | null
          created_at: string
          description: string | null
          ends_at: string | null
          id: string
          is_flash: boolean
          min_tier_order: number
          offer_type: Database["public"]["Enums"]["offer_type"]
          partner_id: string
          pass_holders_allowed: boolean
          per_user_limit: number | null
          starts_at: string
          static_code: string | null
          status: string
          terms: string | null
          title: string
        }
        Insert: {
          affiliate_url?: string | null
          created_at?: string
          description?: string | null
          ends_at?: string | null
          id?: string
          is_flash?: boolean
          min_tier_order?: number
          offer_type: Database["public"]["Enums"]["offer_type"]
          partner_id: string
          pass_holders_allowed?: boolean
          per_user_limit?: number | null
          starts_at?: string
          static_code?: string | null
          status?: string
          terms?: string | null
          title: string
        }
        Update: {
          affiliate_url?: string | null
          created_at?: string
          description?: string | null
          ends_at?: string | null
          id?: string
          is_flash?: boolean
          min_tier_order?: number
          offer_type?: Database["public"]["Enums"]["offer_type"]
          partner_id?: string
          pass_holders_allowed?: boolean
          per_user_limit?: number | null
          starts_at?: string
          static_code?: string | null
          status?: string
          terms?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "offers_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
        ]
      }
      one_off_pass_entries: {
        Row: {
          created_at: string
          entries: number
          giveaway_id: string
          id: number
          pass_id: string
          user_id: string
          void: boolean
        }
        Insert: {
          created_at?: string
          entries: number
          giveaway_id: string
          id?: never
          pass_id: string
          user_id: string
          void?: boolean
        }
        Update: {
          created_at?: string
          entries?: number
          giveaway_id?: string
          id?: never
          pass_id?: string
          user_id?: string
          void?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "one_off_pass_entries_giveaway_id_fkey"
            columns: ["giveaway_id"]
            isOneToOne: false
            referencedRelation: "giveaways"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "one_off_pass_entries_giveaway_id_fkey"
            columns: ["giveaway_id"]
            isOneToOne: false
            referencedRelation: "my_draw_entries"
            referencedColumns: ["giveaway_id"]
          },
          {
            foreignKeyName: "one_off_pass_entries_pass_id_fkey"
            columns: ["pass_id"]
            isOneToOne: true
            referencedRelation: "one_off_passes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "one_off_pass_entries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      one_off_passes: {
        Row: {
          access_expires_at: string | null
          access_starts_at: string | null
          amount_cents: number
          created_at: string
          gateway: Database["public"]["Enums"]["pay_gateway"]
          gateway_reference: string
          gateway_txn_id: string | null
          giveaway_id: string
          id: string
          paid_at: string | null
          product_id: number
          status: Database["public"]["Enums"]["pass_status"]
          user_id: string
        }
        Insert: {
          access_expires_at?: string | null
          access_starts_at?: string | null
          amount_cents: number
          created_at?: string
          gateway: Database["public"]["Enums"]["pay_gateway"]
          gateway_reference: string
          gateway_txn_id?: string | null
          giveaway_id: string
          id?: string
          paid_at?: string | null
          product_id: number
          status?: Database["public"]["Enums"]["pass_status"]
          user_id: string
        }
        Update: {
          access_expires_at?: string | null
          access_starts_at?: string | null
          amount_cents?: number
          created_at?: string
          gateway?: Database["public"]["Enums"]["pay_gateway"]
          gateway_reference?: string
          gateway_txn_id?: string | null
          giveaway_id?: string
          id?: string
          paid_at?: string | null
          product_id?: number
          status?: Database["public"]["Enums"]["pass_status"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "one_off_passes_giveaway_id_fkey"
            columns: ["giveaway_id"]
            isOneToOne: false
            referencedRelation: "giveaways"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "one_off_passes_giveaway_id_fkey"
            columns: ["giveaway_id"]
            isOneToOne: false
            referencedRelation: "my_draw_entries"
            referencedColumns: ["giveaway_id"]
          },
          {
            foreignKeyName: "one_off_passes_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "pass_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "one_off_passes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      partners: {
        Row: {
          category: string
          cipc_reg_no: string | null
          contact_email: string | null
          contact_name: string | null
          created_at: string
          id: string
          lead_share_allowed: boolean
          legal_name: string | null
          logo_url: string | null
          name: string
          operator_agreement_at: string | null
          status: Database["public"]["Enums"]["partner_status"]
          website_url: string | null
        }
        Insert: {
          category: string
          cipc_reg_no?: string | null
          contact_email?: string | null
          contact_name?: string | null
          created_at?: string
          id?: string
          lead_share_allowed?: boolean
          legal_name?: string | null
          logo_url?: string | null
          name: string
          operator_agreement_at?: string | null
          status?: Database["public"]["Enums"]["partner_status"]
          website_url?: string | null
        }
        Update: {
          category?: string
          cipc_reg_no?: string | null
          contact_email?: string | null
          contact_name?: string | null
          created_at?: string
          id?: string
          lead_share_allowed?: boolean
          legal_name?: string | null
          logo_url?: string | null
          name?: string
          operator_agreement_at?: string | null
          status?: Database["public"]["Enums"]["partner_status"]
          website_url?: string | null
        }
        Relationships: []
      }
      pass_products: {
        Row: {
          access_days: number
          active: boolean
          bonus_entries: number
          code: string
          id: number
          name: string
          price_cents: number
        }
        Insert: {
          access_days?: number
          active?: boolean
          bonus_entries: number
          code: string
          id?: never
          name: string
          price_cents: number
        }
        Update: {
          access_days?: number
          active?: boolean
          bonus_entries?: number
          code?: string
          id?: never
          name?: string
          price_cents?: number
        }
        Relationships: []
      }
      payment_attempts: {
        Row: {
          attempt_no: number
          attempted_at: string
          decline: Database["public"]["Enums"]["decline_class"] | null
          gateway: Database["public"]["Enums"]["pay_gateway"]
          gateway_code: string | null
          gateway_message: string | null
          gateway_txn_ref: string | null
          id: number
          invoice_id: string
          succeeded: boolean
        }
        Insert: {
          attempt_no: number
          attempted_at?: string
          decline?: Database["public"]["Enums"]["decline_class"] | null
          gateway: Database["public"]["Enums"]["pay_gateway"]
          gateway_code?: string | null
          gateway_message?: string | null
          gateway_txn_ref?: string | null
          id?: never
          invoice_id: string
          succeeded: boolean
        }
        Update: {
          attempt_no?: number
          attempted_at?: string
          decline?: Database["public"]["Enums"]["decline_class"] | null
          gateway?: Database["public"]["Enums"]["pay_gateway"]
          gateway_code?: string | null
          gateway_message?: string | null
          gateway_txn_ref?: string | null
          id?: never
          invoice_id?: string
          succeeded?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "payment_attempts_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      staff: {
        Row: {
          created_at: string
          mfa_required: boolean
          role: Database["public"]["Enums"]["staff_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          mfa_required?: boolean
          role: Database["public"]["Enums"]["staff_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          mfa_required?: boolean
          role?: Database["public"]["Enums"]["staff_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_entries: {
        Row: {
          base_entries: number
          created_at: string
          giveaway_id: string
          id: number
          loyalty_entries: number
          membership_id: string
          paid_invoice_id: string
          rule_version: number
          streak_months: number
          tier_code: string
          user_id: string
        }
        Insert: {
          base_entries: number
          created_at?: string
          giveaway_id: string
          id?: never
          loyalty_entries: number
          membership_id: string
          paid_invoice_id: string
          rule_version: number
          streak_months: number
          tier_code: string
          user_id: string
        }
        Update: {
          base_entries?: number
          created_at?: string
          giveaway_id?: string
          id?: never
          loyalty_entries?: number
          membership_id?: string
          paid_invoice_id?: string
          rule_version?: number
          streak_months?: number
          tier_code?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_entries_giveaway_id_fkey"
            columns: ["giveaway_id"]
            isOneToOne: false
            referencedRelation: "giveaways"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_entries_giveaway_id_fkey"
            columns: ["giveaway_id"]
            isOneToOne: false
            referencedRelation: "my_draw_entries"
            referencedColumns: ["giveaway_id"]
          },
          {
            foreignKeyName: "subscription_entries_membership_id_fkey"
            columns: ["membership_id"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_entries_paid_invoice_id_fkey"
            columns: ["paid_invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_entries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          city: string | null
          created_at: string
          date_of_birth: string
          deleted_at: string | null
          email: string
          excluded_reason: string | null
          first_name: string
          fraud_flag: boolean
          id: string
          is_excluded_person: boolean
          last_name: string
          phone_e164: string | null
          phone_verified_at: string | null
          province: string | null
          referral_code: string
          referred_by: string | null
        }
        Insert: {
          city?: string | null
          created_at?: string
          date_of_birth: string
          deleted_at?: string | null
          email: string
          excluded_reason?: string | null
          first_name: string
          fraud_flag?: boolean
          id: string
          is_excluded_person?: boolean
          last_name: string
          phone_e164?: string | null
          phone_verified_at?: string | null
          province?: string | null
          referral_code?: string
          referred_by?: string | null
        }
        Update: {
          city?: string | null
          created_at?: string
          date_of_birth?: string
          deleted_at?: string | null
          email?: string
          excluded_reason?: string | null
          first_name?: string
          fraud_flag?: boolean
          id?: string
          is_excluded_person?: boolean
          last_name?: string
          phone_e164?: string | null
          phone_verified_at?: string | null
          province?: string | null
          referral_code?: string
          referred_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "users_referred_by_fkey"
            columns: ["referred_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_events: {
        Row: {
          event_type: string
          id: number
          payload: Json
          process_error: string | null
          processed_at: string | null
          provider: Database["public"]["Enums"]["pay_gateway"]
          provider_event_id: string
          received_at: string
          signature_valid: boolean
        }
        Insert: {
          event_type: string
          id?: never
          payload: Json
          process_error?: string | null
          processed_at?: string | null
          provider: Database["public"]["Enums"]["pay_gateway"]
          provider_event_id: string
          received_at?: string
          signature_valid: boolean
        }
        Update: {
          event_type?: string
          id?: never
          payload?: Json
          process_error?: string | null
          processed_at?: string | null
          provider?: Database["public"]["Enums"]["pay_gateway"]
          provider_event_id?: string
          received_at?: string
          signature_valid?: boolean
        }
        Relationships: []
      }
    }
    Views: {
      my_consents: {
        Row: {
          created_at: string | null
          doc_version: string | null
          granted: boolean | null
          purpose: string | null
        }
        Relationships: []
      }
      my_draw_entries: {
        Row: {
          base_entries: number | null
          draw_at: string | null
          giveaway_id: string | null
          loyalty_entries: number | null
          pass_entries: number | null
          title: string | null
          total_entries: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      claim_offer_code: { Args: { p_offer: string }; Returns: string }
      complete_profile: {
        Args: {
          p_city?: string
          p_consents: Json
          p_date_of_birth: string
          p_doc_version: string
          p_first_name: string
          p_last_name: string
          p_province: string
          p_referral_code?: string
        }
        Returns: {
          city: string | null
          created_at: string
          date_of_birth: string
          deleted_at: string | null
          email: string
          excluded_reason: string | null
          first_name: string
          fraud_flag: boolean
          id: string
          is_excluded_person: boolean
          last_name: string
          phone_e164: string | null
          phone_verified_at: string | null
          province: string | null
          referral_code: string
          referred_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "users"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_consent: {
        Args: { p_doc_version: string; p_granted: boolean; p_purpose: string }
        Returns: undefined
      }
    }
    Enums: {
      billing_cycle: "monthly" | "annual"
      code_status: "available" | "assigned" | "void"
      decline_class: "soft" | "hard" | "technical"
      draw_result_status:
        | "provisional"
        | "eligible"
        | "disqualified"
        | "accepted"
        | "forfeited"
      entry_source:
        | "subscription_base"
        | "subscription_loyalty"
        | "one_off_pass"
        | "free_alternative"
      giveaway_status:
        | "draft"
        | "scheduled"
        | "open"
        | "closed"
        | "frozen"
        | "drawn"
        | "verified"
        | "published"
        | "cancelled"
      invoice_status:
        | "open"
        | "paid"
        | "failed"
        | "void"
        | "refunded"
        | "charged_back"
      membership_status:
        | "pending_payment"
        | "active"
        | "past_due"
        | "paused"
        | "cancelled"
        | "lapsed"
      offer_type: "static_code" | "dynamic_code" | "affiliate_link"
      partner_status: "prospect" | "onboarding" | "live" | "paused" | "churned"
      pass_status:
        | "pending_payment"
        | "active"
        | "expired"
        | "refunded"
        | "charged_back"
        | "abandoned"
      pay_gateway: "paystack" | "peach" | "ozow" | "stitch"
      staff_role: "admin" | "ops" | "finance" | "auditor" | "partner_manager"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      billing_cycle: ["monthly", "annual"],
      code_status: ["available", "assigned", "void"],
      decline_class: ["soft", "hard", "technical"],
      draw_result_status: [
        "provisional",
        "eligible",
        "disqualified",
        "accepted",
        "forfeited",
      ],
      entry_source: [
        "subscription_base",
        "subscription_loyalty",
        "one_off_pass",
        "free_alternative",
      ],
      giveaway_status: [
        "draft",
        "scheduled",
        "open",
        "closed",
        "frozen",
        "drawn",
        "verified",
        "published",
        "cancelled",
      ],
      invoice_status: [
        "open",
        "paid",
        "failed",
        "void",
        "refunded",
        "charged_back",
      ],
      membership_status: [
        "pending_payment",
        "active",
        "past_due",
        "paused",
        "cancelled",
        "lapsed",
      ],
      offer_type: ["static_code", "dynamic_code", "affiliate_link"],
      partner_status: ["prospect", "onboarding", "live", "paused", "churned"],
      pass_status: [
        "pending_payment",
        "active",
        "expired",
        "refunded",
        "charged_back",
        "abandoned",
      ],
      pay_gateway: ["paystack", "peach", "ozow", "stitch"],
      staff_role: ["admin", "ops", "finance", "auditor", "partner_manager"],
    },
  },
} as const
