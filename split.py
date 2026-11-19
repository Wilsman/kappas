h = open(r"F:\task-tracker\t3-report.min.html", encoding="utf8").read()
n = 4
size = (len(h) + n - 1) // n
for i in range(n):
    part = h[i*size:(i+1)*size]
    open(rf"F:\task-tracker\part{i}.txt", "w", encoding="utf8").write(part)
    print(i, len(part))
