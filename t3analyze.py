import sqlite3, json, statistics
from collections import defaultdict
from datetime import datetime, timezone

db = r"C:\Users\myles\.t3\userdata\statev2.sqlite"
c = sqlite3.connect(db, timeout=10)

def parse_ts(s):
    if not s: return None
    try:
        return datetime.fromisoformat(s.replace("Z", "+00:00")).timestamp()
    except Exception:
        return None

rows = c.execute("""
    SELECT type, status, payload_json, updated_at, updated_at
    FROM orchestration_v2_projection_turn_items
""").fetchall()

groups = defaultdict(list)   # key -> list of durations (sec)
singles = []                 # (dur, key, detail)
skipped = defaultdict(int)

for t, status, pj, sa, ua in rows:
    try:
        j = json.loads(pj)
    except Exception:
        skipped["bad_json"] += 1
        continue
    start = parse_ts(j.get("startedAt"))
    end = parse_ts(j.get("completedAt"))
    if start is None or end is None:
        skipped[t] += 1
        continue
    dur = end - start
    if dur < 0:
        skipped["neg"] += 1
        continue
    if t == "command_execution":
        inp = j.get("input")
        cmd = (inp.get("command") if isinstance(inp, dict) else inp) or j.get("title") or ""
        # bucket by first token (binary) for grouping
        first = cmd.strip().split()[0] if cmd.strip() else "(empty)"
        key = f"shell:{first}"
        detail = cmd[:160].replace("\n", " ")
    elif t == "dynamic_tool":
        name = j.get("toolName") or "(unnamed)"
        key = f"mcp:{name}"
        detail = json.dumps(j.get("input"))[:160]
    elif t == "web_search":
        key = "web_search"
        detail = str(j.get("patterns"))[:120]
    elif t == "file_search":
        key = "file_search"
        detail = str(j.get("pattern"))[:120]
    elif t == "file_change":
        key = "file_change"
        detail = j.get("fileName") or ""
    elif t == "subagent":
        key = f"subagent:{j.get('driver') or '?'}"
        detail = (j.get("prompt") or "")[:120].replace("\n", " ")
    elif t == "compaction":
        key = f"compaction:{j.get('driver') or '?'}"
        detail = f"before={j.get('beforeTokenCount')} after={j.get('afterTokenCount')}"
    else:
        key = t
        detail = (j.get("title") or "")[:120]
    groups[key].append(dur)
    singles.append((dur, key, status, detail))

def pct(vals, p):
    if not vals: return 0
    s = sorted(vals)
    i = min(len(s) - 1, int(len(s) * p))
    return s[i]

print(f"{'tool':<42} {'n':>6} {'total':>9} {'mean':>8} {'p50':>8} {'p90':>9} {'max':>9}")
print("-" * 95)
agg = []
for k, v in groups.items():
    agg.append((sum(v), k, v))
for total, k, v in sorted(agg, reverse=True):
    print(f"{k:<42} {len(v):>6} {total:>8.1f}s {statistics.mean(v):>7.2f}s {pct(v,.5):>7.2f}s {pct(v,.9):>8.2f}s {max(v):>8.2f}s")

print()
print("=== 30 slowest individual calls ===")
for dur, key, status, detail in sorted(singles, reverse=True)[:30]:
    print(f"{dur:>9.1f}s  {key:<40} [{status}] {detail}")

print()
print("skipped (no timestamps):", dict(skipped))
