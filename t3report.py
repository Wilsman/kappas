import sqlite3, json, re, statistics, html
from collections import defaultdict
from datetime import datetime

db = r"C:\Users\myles\.t3\userdata\statev2.sqlite"
c = sqlite3.connect(db, timeout=10)

def parse_ts(s):
    if not s: return None
    try: return datetime.fromisoformat(s.replace("Z", "+00:00")).timestamp()
    except Exception: return None

ENV_RE = re.compile(r'^[A-Za-z_][A-Za-z0-9_]*=')
def norm_shell(cmd):
    s = cmd.strip()
    while s.startswith("("): s = s[1:].lstrip()
    m = re.match(r'^cd\s+\S+\s*(?:&&|;)\s*(.*)$', s, re.S)
    if m: s = m.group(1).strip()
    parts = s.split(); i = 0
    while i < len(parts) and ENV_RE.match(parts[i]): i += 1
    if i >= len(parts): return "(env-only)"
    tok = parts[i].strip('"\'')
    base = re.split(r'[\\/]', tok)[-1]
    base = re.sub(r'\.(exe|bat|cmd|ps1)$', '', base, flags=re.I)
    if re.match(r'^\w+\(\)\s*\{', s): base = "(funcdef)"
    if base.lower() == "program": return 'pwsh.exe -Command'
    return base.lower() or "(empty)"

SKIP = {"user_message","system_notice","run_interrupt_result","run_interrupt_request",
        "notification","handoff","checkpoint","todo_list","error","compaction"}
CATEGORY = {"command_execution":"shell","dynamic_tool":"mcp","subagent":"subagent",
            "web_search":"search","file_search":"search","file_change":"files"}

groups = defaultdict(list); gstatus = defaultdict(lambda: defaultdict(int))
singles = []; by_type = defaultdict(list)
tmin = tmax = None

for t, status, pj in c.execute("SELECT type,status,payload_json FROM orchestration_v2_projection_turn_items"):
    try: j = json.loads(pj)
    except Exception: continue
    a, b = parse_ts(j.get("startedAt")), parse_ts(j.get("completedAt"))
    if a is None or b is None or b < a: continue
    dur = b - a
    tmin = a if tmin is None else min(tmin, a); tmax = b if tmax is None else max(tmax, b)
    by_type[t].append(dur)
    if t in SKIP: continue
    if t == "command_execution":
        inp = j.get("input")
        cmd = (inp.get("command") if isinstance(inp, dict) else inp) or j.get("title") or ""
        key = f"shell:{norm_shell(str(cmd))}"; detail = str(cmd)[:160].replace("\n"," ")
    elif t == "dynamic_tool":
        key = f"mcp:{j.get('toolName') or '(unnamed)'}"; detail = json.dumps(j.get("input"))[:160]
    elif t == "subagent":
        key = f"subagent:{j.get('driver') or '?'}"; detail = (j.get("prompt") or "")[:140].replace("\n"," ")
    elif t == "user_input_request":
        key = "wait:user_input_request"; detail = ""
    elif t == "assistant_message":
        key = "model:assistant_message"; detail = ""
    elif t == "reasoning":
        key = "model:reasoning"; detail = ""
    elif t == "web_search":
        key = "web_search"; detail = str(j.get("patterns"))[:120]
    elif t == "file_search":
        key = "file_search"; detail = str(j.get("pattern"))[:120]
    elif t == "file_change":
        key = "file_change"; detail = j.get("fileName") or ""
    else:
        key = t; detail = (j.get("title") or "")[:120]
    groups[key].append(dur); gstatus[key][status] += 1
    singles.append((dur, key, status, detail))

def pct(v,p):
    s=sorted(v); return s[min(len(s)-1,int(len(s)*p))] if s else 0

rows = []
for k,v in groups.items():
    rows.append({"tool":k,"n":len(v),"total":round(sum(v),1),"mean":round(statistics.mean(v),2),
                 "p50":round(pct(v,.5),2),"p90":round(pct(v,.9),2),"max":round(max(v),1),
                 "status":dict(gstatus[k])})
rows.sort(key=lambda r:-r["total"])
top_slow = sorted(singles, reverse=True)[:40]

data = {
  "window": f'{datetime.fromtimestamp(tmin):%Y-%m-%d} to {datetime.fromtimestamp(tmax):%Y-%m-%d}',
  "byType": [{"type":t,"n":len(v),"total":round(sum(v)),"mean":round(statistics.mean(v),2),
              "p50":round(pct(v,.5),2),"p90":round(pct(v,.9),2)} for t,v in
             sorted(by_type.items(), key=lambda kv:-sum(kv[1]))],
  "tools": rows,
  "slowest": [{"dur":round(d,1),"tool":k,"status":s,"detail":x} for d,k,s,x in top_slow],
}
with open(r"F:\task-tracker\t3data.json","w") as f:
    json.dump(data,f)
print("wrote t3data.json;", len(rows), "tool groups;", len(singles), "calls")
