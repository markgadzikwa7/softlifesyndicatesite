#!/usr/bin/env python3
"""Export a drawn giveaway to an audit pack that tools/verify/verify.py can check.

Usage: python3 scripts/export_pack.py <giveaway_slug> <out_dir>
Connection: libpq env vars (PGHOST, PGPORT, PGUSER, PGDATABASE). Uses psql, no Python deps.
Pseudonymised: only entrant_ref leaves the database, never user ids, names or contacts (POPIA).
"""
import json, subprocess, sys
from pathlib import Path

def psql(sql: str) -> str:
    return subprocess.run(["psql", "-X", "-At", "-v", "ON_ERROR_STOP=1", "-c", sql],
                          check=True, capture_output=True, text=True).stdout

def copy_csv(sql: str, path: Path) -> None:
    out = subprocess.run(["psql", "-X", "-v", "ON_ERROR_STOP=1", "-c", f"copy ({sql}) to stdout with csv header"],
                         check=True, capture_output=True, text=True).stdout
    path.write_text(out)

def main(slug: str, out: Path) -> None:
    out.mkdir(parents=True, exist_ok=True)
    gid = psql(f"select id from giveaways where slug = '{slug}'").strip()
    if not gid:
        sys.exit(f"no giveaway {slug}")

    copy_csv(f"""select seq, entrant_ref, source, subscription_entry_id, one_off_pass_entry_id, free_entry_id,
                        entries, ticket_from, ticket_to, prev_hash, row_hash
                   from entry_ledger where giveaway_id = '{gid}' order by seq""", out / "ledger.csv")

    copy_csv(f"""select l.entrant_ref, s.tier_code, s.streak_months, s.base_entries, s.loyalty_entries
                   from subscription_entries s
                   join entry_ledger l on l.subscription_entry_id = s.id and l.source = 'subscription_base'
                  where s.giveaway_id = '{gid}' order by l.seq""", out / "grants.csv")

    g = json.loads(psql(f"""
      select json_build_object(
        'giveaway_id', g.id, 'slug', g.slug, 'rules_sha256', g.rules_sha256,
        'seed_commit_sha256', g.seed_commit_sha256, 'server_seed_hex', g.server_seed_hex,
        'beacon_source', g.beacon_source, 'beacon_round', g.beacon_round,
        'beacon_randomness', g.beacon_randomness, 'beacon_signature', g.beacon_signature,
        'total_entries', g.total_entries, 'total_entrants', g.total_entrants,
        'manifest_sha256', g.manifest_sha256, 'ledger_head_hash', g.ledger_head_hash,
        'winners_count', g.winners_count, 'reserves_count', g.reserves_count,
        'results', (select json_agg(json_build_object('position', r.position, 'k', r.derivation_idx,
                                                      'ticket', r.ticket_number, 'entrant_ref', l.entrant_ref)
                                    order by r.position)
                      from draw_results r join entry_ledger l on l.seq = r.ledger_seq
                     where r.giveaway_id = g.id))
      from giveaways g where g.id = '{gid}'"""))
    (out / "giveaway.json").write_text(json.dumps(g, indent=2))

    rules = json.loads(psql(f"""
      select json_build_object(
        'base_entries', (select json_object_agg(code, base_entries_per_draw) from membership_tiers),
        'loyalty', (select json_object_agg(code, rows) from (
            select t.code, json_agg(json_build_object('min_streak', l.min_streak_months, 'bonus', l.bonus_entries)
                                    order by l.min_streak_months) rows
              from loyalty_rules l join membership_tiers t on t.id = l.tier_id
             where l.version = (select loyalty_rule_version from giveaways where id = '{gid}')
             group by t.code) x))"""))
    (out / "rules.json").write_text(json.dumps(rules, indent=2))
    print(f"pack written to {out}")

if __name__ == "__main__":
    main(sys.argv[1], Path(sys.argv[2]))
