#!/usr/bin/env python3
"""
Soft Life Syndicate: independent draw verifier (ships inside every audit pack).
Standard library only. Usage:  python3 verify.py <pack_dir>

Pack contents expected:
  giveaway.json   draw parameters, commitments, revealed seed, beacon, recorded winners
  ledger.csv      entry_ledger extract (pseudonymised), ordered by seq
  rules.json      loyalty rule table used for this draw (tier, min_streak, bonus) + tier base entries
  grants.csv      subscription grants: entrant_ref, tier_code, streak_months, base_entries, loyalty_entries
Exit code 0 = every check passed.
"""
import csv, hashlib, json, sys
from pathlib import Path

def sha(s: str) -> str:
    return hashlib.sha256(s.encode()).hexdigest()

def main(pack: Path) -> int:
    g = json.loads((pack / "giveaway.json").read_text())
    rows = list(csv.DictReader((pack / "ledger.csv").open()))
    results, ok = [], True

    def check(name, cond, detail=""):
        nonlocal ok
        ok &= bool(cond)
        results.append(f"[{'PASS' if cond else 'FAIL'}] {name}{(': ' + detail) if detail else ''}")

    # 1. Rules document is the one published before entries opened
    rules_pdf = pack / "rules.pdf"
    if rules_pdf.exists():
        check("Rules PDF hash matches published hash",
              hashlib.sha256(rules_pdf.read_bytes()).hexdigest() == g["rules_sha256"])

    # 2. Hash chain intact (no row inserted, removed, edited or reordered)
    prev = sha("GENESIS|" + g["giveaway_id"])
    chain_ok = True
    for r in rows:
        canon = "|".join([g["giveaway_id"], r["entrant_ref"], r["source"],
                          r["subscription_entry_id"], r["one_off_pass_entry_id"], r["free_entry_id"],
                          r["entries"], r["ticket_from"], r["ticket_to"]])
        h = sha(prev + "|" + canon)
        if r["prev_hash"] != prev or r["row_hash"] != h:
            chain_ok = False
            results.append(f"    chain break at seq {r['seq']}")
            break
        prev = h
    check("Ledger hash chain intact", chain_ok, f"{len(rows)} rows")
    check("Ledger head matches published head", prev == g["ledger_head_hash"])

    # 3. Manifest hash = value published before the draw
    manifest = "\n".join(r["row_hash"] for r in rows)
    check("Manifest hash matches pre-draw publication", sha(manifest) == g["manifest_sha256"])

    # 4. Ticket ranges contiguous, no gaps/overlaps, total matches
    nxt, contiguous = 1, True
    for r in rows:
        a, b, n = int(r["ticket_from"]), int(r["ticket_to"]), int(r["entries"])
        if a != nxt or b - a + 1 != n:
            contiguous = False; break
        nxt = b + 1
    total = nxt - 1
    check("Ticket ranges contiguous", contiguous)
    check("Total entries match", total == int(g["total_entries"]), f"{total:,} entries")

    # 5. Entry weights re-derived from the published rule table
    rules_p, grants_p = pack / "rules.json", pack / "grants.csv"
    if rules_p.exists() and grants_p.exists():
        rules = json.loads(rules_p.read_text())
        bad = 0
        for gr in csv.DictReader(grants_p.open()):
            t = gr["tier_code"]; s = int(gr["streak_months"])
            base = rules["base_entries"][t]
            bonus = max([x["bonus"] for x in rules["loyalty"].get(t, []) if x["min_streak"] <= s] or [0])
            if int(gr["base_entries"]) != base or int(gr["loyalty_entries"]) != bonus:
                bad += 1
        check("Entry weights match published rules", bad == 0, f"{bad} mismatches")

    # 6. Server seed matches its pre-published commitment
    check("Server seed matches commitment",
          hashlib.sha256(bytes.fromhex(g["server_seed_hex"])).hexdigest() == g["seed_commit_sha256"])

    # 7. Recompute winners from seed + public beacon
    seed = sha(f'{g["server_seed_hex"]}|{g["beacon_randomness"]}|{g["giveaway_id"]}')
    by_ticket = [(int(r["ticket_from"]), int(r["ticket_to"]), r["entrant_ref"]) for r in rows]
    need = int(g["winners_count"]) + int(g["reserves_count"])
    picked, out, k = set(), [], 0
    while len(out) < need and k < 10000:
        k += 1
        t = int(sha(f"{seed}|{k}")[:15], 16) % total + 1
        ref = next(e for a, b, e in by_ticket if a <= t <= b)
        if ref in picked:
            continue
        picked.add(ref); out.append({"position": len(out) + 1, "k": k, "ticket": t, "entrant_ref": ref})
    recorded = [{"position": w["position"], "k": w["k"], "ticket": w["ticket"], "entrant_ref": w["entrant_ref"]}
                for w in g["results"]]
    check("Winners and reserves reproduce exactly", out == recorded)
    for w in out:
        results.append(f"    #{w['position']}: ticket {w['ticket']:,} -> {w['entrant_ref']} (k={w['k']})")

    report = "\n".join([f"Soft Life Syndicate draw verification: {g['slug']}",
                        f"beacon {g['beacon_source']} round {g['beacon_round']}", *results,
                        f"RESULT: {'ALL CHECKS PASSED' if ok else 'VERIFICATION FAILED'}"])
    print(report)
    print("report sha256:", sha(report))
    return 0 if ok else 1

if __name__ == "__main__":
    sys.exit(main(Path(sys.argv[1] if len(sys.argv) > 1 else ".")))
