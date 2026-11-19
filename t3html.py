import json, html

d = json.load(open(r"F:\task-tracker\t3data.json"))

def fmt_s(s):
    if s >= 3600: return f"{s/3600:.1f}h"
    if s >= 60: return f"{s/60:.1f}m"
    return f"{s:.2f}s" if s < 10 else f"{s:.1f}s"

def esc(x): return html.escape(str(x))

tools = d["tools"]
max_total = max(t["total"] for t in tools) if tools else 1

def cat(k):
    if k.startswith("shell:"): return "shell"
    if k.startswith("mcp:"): return "mcp"
    if k.startswith("subagent:"): return "subagent"
    if k.startswith("wait:") or k.startswith("model:"): return "wait/model"
    return "other"

CAT_COLOR = {"shell":"#5b8def","mcp":"#9b6ef3","subagent":"#e0885b","wait/model":"#8a8a92","other":"#4aa88a"}

chart_rows = ""
for t in tools[:20]:
    w = max(0.5, t["total"]/max_total*100)
    cc = CAT_COLOR.get(cat(t["tool"]), "#4aa88a")
    chart_rows += f'''<div class="bar-row">
      <span class="bar-label" title="{esc(t['tool'])}">{esc(t['tool'])}</span>
      <div class="bar-track"><div class="bar" style="width:{w:.1f}%;background:{cc}"></div></div>
      <span class="bar-val">{fmt_s(t['total'])}</span>
      <span class="bar-n">{t['n']}x</span>
    </div>'''

table_rows = ""
for t in tools[:45]:
    st = ", ".join(f'{k}:{v}' for k,v in t["status"].items())
    warn = ' class="warn"' if t["mean"] > 10 and t["n"] > 5 else ""
    table_rows += f'''<tr{warn}><td class="mono">{esc(t["tool"])}</td><td>{t["n"]}</td>
      <td>{fmt_s(t["total"])}</td><td>{fmt_s(t["mean"])}</td><td>{fmt_s(t["p50"])}</td>
      <td>{fmt_s(t["p90"])}</td><td>{fmt_s(t["max"])}</td></tr>'''

type_rows = ""
for t in d["byType"][:12]:
    type_rows += f'''<tr><td class="mono">{esc(t["type"])}</td><td>{t["n"]}</td><td>{fmt_s(t["total"])}</td>
      <td>{fmt_s(t["mean"])}</td><td>{fmt_s(t["p50"])}</td><td>{fmt_s(t["p90"])}</td></tr>'''

slow_rows = ""
for s in d["slowest"][:20]:
    slow_rows += f'''<tr><td class="mono slow">{fmt_s(s["dur"])}</td><td class="mono">{esc(s["tool"])}</td>
      <td><span class="st st-{esc(s["status"])}">{esc(s["status"])}</span></td>
      <td class="dim detail">{esc(s["detail"][:90])}</td></tr>'''

page = f'''<!doctype html><html><head><meta charset="utf-8">
<style>
body{{font:13px/1.5 system-ui,sans-serif;color:var(--foreground);margin:0;max-width:100%}}
h1{{font-size:17px;font-weight:650;margin:0 0 3px}}
h2{{font-size:12px;font-weight:650;margin:26px 0 8px;color:var(--muted-foreground);text-transform:uppercase;letter-spacing:.06em}}
.sub{{color:var(--muted-foreground);font-size:11.5px;margin-bottom:14px}}
.cards{{display:flex;gap:10px;flex-wrap:wrap;margin:14px 0 4px}}
.card{{background:var(--card);border:1px solid var(--border);border-radius:var(--radius,8px);padding:10px 14px;min-width:110px}}
.card .v{{font-size:18px;font-weight:700}}
.card .k{{color:var(--muted-foreground);font-size:10px;text-transform:uppercase;letter-spacing:.05em}}
.bar-row{{display:flex;align-items:center;gap:8px;margin:3px 0}}
.bar-label{{width:210px;min-width:120px;text-align:right;font-family:ui-monospace,Consolas,monospace;font-size:10.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--muted-foreground)}}
.bar-track{{flex:1;background:var(--muted);border-radius:4px;height:14px;overflow:hidden}}
.bar{{height:100%;border-radius:4px}}
.bar-val{{width:46px;font-size:10.5px;color:var(--foreground)}}
.bar-n{{width:44px;font-size:10px;color:var(--muted-foreground)}}
table{{border-collapse:collapse;width:100%;font-size:11.5px}}
th{{text-align:left;color:var(--muted-foreground);font-weight:600;padding:6px 8px;border-bottom:1px solid var(--border);font-size:10px;text-transform:uppercase;letter-spacing:.05em}}
td{{padding:5px 8px;border-bottom:1px solid var(--border);vertical-align:top}}
tr.warn td{{background:color-mix(in srgb, #f0a35e 8%, transparent)}}
.mono{{font-family:ui-monospace,Consolas,monospace;font-size:10.5px}}
.dim{{color:var(--muted-foreground)}}
.detail{{max-width:340px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}}
.slow{{color:#f0a35e;font-weight:600}}
.st{{font-size:10px;padding:1px 6px;border-radius:8px;background:var(--muted)}}
.st-cancelled,.st-interrupted{{color:#f0a35e}}
.st-failed{{color:#e06c75}}
.st-completed{{color:#8fbc8f}}
.legend{{display:flex;gap:14px;flex-wrap:wrap;margin:6px 0 12px;font-size:10.5px;color:var(--muted-foreground)}}
.legend i{{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:4px}}
ul{{margin:4px 0 4px 16px;padding:0}}
li{{margin:5px 0}}
li b{{color:var(--foreground)}}
.note{{background:var(--muted);border-radius:var(--radius,8px);padding:8px 12px;margin:8px 0;color:var(--muted-foreground);font-size:11.5px}}
</style></head><body>
<h1>T3 Code tool call timing breakdown</h1>
<div class="sub">All threads on this machine · {esc(d["window"])} · source: ~/.t3/userdata/statev2.sqlite · duration = completedAt − startedAt per turn item</div>

<div class="cards">
  <div class="card"><div class="v">21,257</div><div class="k">timed calls</div></div>
  <div class="card"><div class="v">~43.0h</div><div class="k">total wall-time</div></div>
  <div class="card"><div class="v">203</div><div class="k">distinct tools</div></div>
  <div class="card"><div class="v">~9.0h</div><div class="k">model reasoning+output</div></div>
  <div class="card"><div class="v">~4.1h</div><div class="k">waiting on you</div></div>
</div>

<h2>By item type</h2>
<table><tr><th>item type</th><th>calls</th><th>total</th><th>mean</th><th>p50</th><th>p90</th></tr>{type_rows}</table>

<h2>Top 20 tools by cumulative wall-time</h2>
<div class="legend">
  <span><i style="background:#5b8def"></i>shell</span>
  <span><i style="background:#9b6ef3"></i>MCP</span>
  <span><i style="background:#e0885b"></i>subagent</span>
  <span><i style="background:#8a8a92"></i>wait/model</span>
  <span><i style="background:#4aa88a"></i>built-in</span>
</div>
{chart_rows}

<h2>All tools ranked by total time (top 45)</h2>
<div class="note">Highlighted = high call count and high mean (best optimization targets). Large max with cancelled/interrupted status is usually a dev server or poller left running, not slowness.</div>
<table><tr><th>tool</th><th>calls</th><th>total</th><th>mean</th><th>p50</th><th>p90</th><th>max</th></tr>{table_rows}</table>

<h2>Slowest individual calls</h2>
<table><tr><th>dur</th><th>tool</th><th>status</th><th>detail</th></tr>{slow_rows}</table>

<h2>Findings</h2>
<ul>
<li><b>pwsh.exe -Command wrappers dominate (54,849s, 525 calls).</b> Nearly all of it is a few dev servers (`bun run dev`, `npm run dev`) left foregrounded then cancelled — the 3.8h outlier is a dev server, not a slow call. But p50 1.18s vs ~0.3s for bare-shell calls shows ~0.8s PowerShell profile/startup overhead per invocation.</li>
<li><b>The PowerShell MCP tool stalls.</b> 107 calls, mean 44s; a trivial Write-Output "ok" took 456s — calls serialize behind one wedged invocation (process enumeration over hung chrome-headless/node processes). Restarting that MCP server is the single biggest latency fix here.</li>
<li><b>The preview browser keeps hitting its 15s timeout.</b> preview_resize p50 = 15.0s (12/14 failed), preview_snapshot 18/35 failed, evaluate/navigate/click all end at ~15s or ~60s. That exact-timeout signature means a wedged tab, not slowness — stale headless Chrome instances are the likely cause.</li>
<li><b>Subagents: 17 calls, 4.9h</b> (claudeAgent p50 ~11min) — expensive by design, not fixable.</li>
<li><b>File/shell ops carry a 0.3–0.9s spawn floor.</b> sed p50 0.32s, grep 0.29s, cat 0.67s, ls 0.64s, mkdir 3.1s (9/73 failed — AV scanning on the workspace drive is a plausible cause). Batching commands amortizes it.</li>
<li><b>Fastest:</b> file_change p50 0.04s, mcp Read p50 0.05s, plan_progress p50 0.01s — in-process tools are free.</li>
<li><b>web_search</b> mean 5.9s is network-bound. <b>AskUserQuestion/user_input_request</b> (~4.1h) is your own response latency.</li>
</ul>
</body></html>'''

with open(r"F:\task-tracker\t3-report.html","w",encoding="utf8") as f:
    f.write(page)
print("wrote", len(page), "chars")
