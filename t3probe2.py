import sqlite3, json

db = r"C:\Users\myles\.t3\userdata\statev2.sqlite"
c = sqlite3.connect(db, timeout=5)
print("--- type/status counts ---")
for r in c.execute("SELECT type, status, COUNT(*) FROM orchestration_v2_projection_turn_items GROUP BY type, status ORDER BY 3 DESC LIMIT 40"):
    print(r)
print("--- sample payload keys per type ---")
seen = set()
for t, p in c.execute("SELECT type, payload_json FROM orchestration_v2_projection_turn_items"):
    if t in seen: continue
    seen.add(t)
    try:
        j = json.loads(p)
        print(t, "->", list(j.keys()) if isinstance(j, dict) else type(j))
    except Exception as e:
        print(t, "parse err", e)
