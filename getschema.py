txt = open(r'C:\Users\myles\AppData\Local\Temp\devin.exe-overflows\c0343b33\content.txt', encoding='utf8', errors='replace').read()
out = open(r'F:\task-tracker\schema.txt', 'w', encoding='utf8')
for name in ['html_preview', 'html_render']:
    i = txt.find('"name": "%s"' % name)
    out.write('=== %s idx %d ===\n' % (name, i))
    if i >= 0:
        out.write(txt[i:i+2200])
        out.write('\n')
out.close()
print('done')
