import sqlite3, sys

db = sys.argv[1] if len(sys.argv) > 1 else r"C:\Users\myles\.t3\userdata\statev2.sqlite"
c = sqlite3.connect(db, timeout=5)
tables = [r[0] for r in c.execute("SELECT name FROM sqlite_master WHERE type='table'")]
print(f"{len(tables)} tables in {db}")
for name in tables:
    try:
        n = c.execute(f'SELECT COUNT(*) FROM "{name}"').fetchone()[0]
        if n:
            print(f"{n:>10}  {name}")
    except Exception as e:
        print("ERR", name, e)
