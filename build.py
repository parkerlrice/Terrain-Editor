#!/usr/bin/env python3
"""Joins the files in src/ into the single-file app (index.html) and writes version.json.
Usage:  python build.py            (build from src/version.txt)
        python build.py --check    (build to memory and report whether index.html is up to date)"""
import os, sys
R = os.path.dirname(os.path.abspath(__file__))
def rd(p):
    return open(os.path.join(R, p), encoding='utf-8', newline='').read()
def build():
    build_no = rd('src/version.txt').strip()
    order = [l.strip() for l in rd('src/order.txt').split('\n') if l.strip()]
    js = ''.join(rd('src/' + n) for n in order).replace('@@BUILD@@', build_no)
    return build_no, rd('src/template.html').replace('@@CSS@@\n', rd('src/theme.css') + rd('src/layout.css')).replace('@@JS@@\n', js)
if __name__ == '__main__':
    n, html = build()
    out = os.path.join(R, 'index.html')
    if '--check' in sys.argv:
        cur = open(out, encoding='utf-8', newline='').read() if os.path.exists(out) else ''
        print('index.html is up to date' if cur == html else 'index.html is OUT OF DATE - run python build.py')
        sys.exit(0 if cur == html else 1)
    open(out, 'w', encoding='utf-8', newline='').write(html)
    open(os.path.join(R, 'version.json'), 'w', newline='').write('{"build":%s}\n' % n)
    print('built index.html, build', n, '(%d bytes)' % len(html.encode('utf-8')))
