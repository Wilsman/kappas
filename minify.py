import re
h = open(r"F:\task-tracker\t3-report.html", encoding="utf8").read()
h = re.sub(r"\n\s*", "", h)
open(r"F:\task-tracker\t3-report.min.html", "w", encoding="utf8").write(h)
print(len(h))
