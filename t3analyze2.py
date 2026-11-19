import sqlite3, json, re, statistics
from collections import defaultdict
from datetime import datetime

db = r"C:\Users\myles\.t3\userdata\statev2.sqlite"
c = sqlite3.connect(db, timeout=10)

def parse_ts(s):
    if not s: return None
    try:
        return datetime.fromisoformat(s.replace("Z", "+00:00")).timestamp()
    except Exception:
        return None

ENV_RE = re.compile(r'^[A-Za-z_][A-Za-z0-9_]*=')

def norm_shell(cmd):
    """Extract the meaningful program from a shell command line."""
    s = cmd.strip()
    # unwrap leading subshells
    while s.startswith("("):
        s = s[1:].lstrip()
    # split off leading 'cd X && / ;' prefixes
    m = re.match(r'^cd\s+\S+\s*(?:&&|;)\s*(.*)$', s, re.S)
    if m: s = m.group(1).strip()
    # skip env assignments FOO=bar
    parts = s.split()
    i = 0
    while i < len(parts) and ENV_RE.match(parts[i]):
        i += 1
    if i >= len(parts): return "(env-only)"
    tok = parts[i]
    # strip quotes
    tok = tok.strip('"\'')
    # basename for paths
    base = re.split(r'[\\/]', tok)[-1]
    base = re.sub(r'\.(exe|bat|cmd|ps1)$', '', base, flags=re.I)
    # function defs like f(){ ... } -> "funcdef"
    if re.match(r'^\w+\(\)\s*\{', s): base = "(funcdef)"
    return base.lower() or "(empty)"

HUMAN_WAIT = {"user_input_request"}
MODEL_TIME = {"reasoning", "assistant_message"}
IGNORED = {"user_message", "system_notice", "run_interrupt_result", "run_interrupt_request",
           "notification", "handoff", "checkpoint", "todo_list", "error"}

groups = defaultdict(list)       # key -> [durations]
group_status = defaultdict(lambda: defaultdict(int))
singles = []                     # (dur, key, status, detail)
by_type = defaultdict(list)
tmin, tmax = None, None

for t, status, pj in c.execute("SELECT type, status, payload_json FROM orchestration_v2_projection_turn_items"):
    try:
        j = json.loads(pj)
    except Exception:
        continue
    start = parse_ts(j.get("startedAt")); end = parse_ts(j.get("completedAt"))
    if start is None or end is None: continue
    dur = end - start
    if dur < 0: continue
    tmin = start if tmin is None else min(tmin, start)
    tmax = end if tmax is None else max(tmax, end)
    by_type[t].append(dur)

    if t in IGNORED or t in MODEL_TIME or t in HUMAN_WAIT:
        continue
    if t == "command_execution":
        inp = j.get("input")
        cmd = (inp.get("command") if isinstance(inp, dict) else inp) or j.get("title") or ""
        key = f"shell:{norm_shell(str(cmd))}"
        detail = str(cmd)[:150].replace("\n", " ")
    elif t == "dynamic_tool":
        key = f"mcp:{j.get('toolName') or '(unnamed)'}"
        detail = json.dumps(j.get("input"))[:150]
    elif t == "web_search":
        key = "web_search"; detail = str(j.get("patterns"))[:100]
    elif t == "file_search":
        key = "file_search"; detail = str(j.get("pattern"))[:100]
    elif t == "file_change":
        key = "file_change"; detail = j.get("fileName") or ""
    elif t == "subagent":
        key = f"subagent:{j.get('driver') or '?'}"
        detail = (j.get("prompt") or "")[:100].replace("\n", " ")
    elif t == "compaction":
        key = "compaction"; detail = ""
    else:
        key = t; detail = (j.get("title") or "")[:100]
    groups[key].append(dur)
    group_status[key][status] += 1
    singles.append((dur, key, status, detail))

def pct(v, p):
    s = sorted(v); return s[min(len(s)-1, int(len(s)*p))] if s else 0

print(f"data window: {datetime.fromtimestamp(tmin)} -> {datetime.fromtimestamp(tmax)}")
print()
print("=== high-level buckets ===")
for t, v in sorted(by_type.items(), key=lambda kv: -sum(kv[1])):
    print(f"{t:<25} n={len(v):>6} total={sum(v):>9.0f}s mean={statistics.mean(v):>7.2f}s p50={pct(v,.5):>7.2f}s p90={pct(v,.9):>8.2f}s")

print()
print(f"{'tool':<44} {'n':>6} {'total':>9} {'mean':>8} {'p50':>7} {'p90':>8} {'max':>9}  status")
print("-" * 110)
for total, k, v in sorted(((sum(v), k, v) for k, v in groups.items()), reverse=True)[:45]:
    st = dict(group_status[k])
    stx = ",".join(f"{kk}:{vv}" for kk, vv in st.items())
    print(f"{k:<44} {len(v):>6} {total:>8.0f}s {statistics.mean(v):>7.2f}s {pct(v,.5):>6.2f}s {pct(v,.9):>7.2f}s {max(v):>8.1f}s  {stx}")

print()
print("=== 25 slowest individual tool calls (excluding subagents) ===")
n = 0
for dur, key, status, detail in sorted(singles, reverse=True):
    if key.startswith("subagent"): continue
    print(f"{dur:>9.1f}s  {key:<38} [{status}] {detail}")
    n += 1
    if n >= 25: break
