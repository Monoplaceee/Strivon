#!/usr/bin/env python3
"""Prints WCAG contrast ratios for the theme in public/css/app.css. Run after changing any colour."""
import re
css = open('public/css/app.css').read()
blocks = re.findall(r':root\s*\{([^}]*)\}', css)
def lum(h):
    h = h.lstrip('#'); r, g, b = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
def cr(a, b):
    x, y = sorted([lum(a), lum(b)], reverse=True); return (x + 0.05) / (y + 0.05)
pairs = [('text','bg'),('text','surface'),('muted','bg'),('muted','surface'),('on-accent','accent'),('link','bg'),('link','surface'),('err','surface'),('ok','surface'),('focus','bg'),('focus','surface'),('border','bg'),('border','surface')]
bad = 0
for name, blk in zip(('dark','light'), (blocks[0], blocks[1])):
    v = dict(re.findall(r'--([\w-]+):\s*(#[0-9a-fA-F]{6})', blk)); print(name)
    for a, b in pairs:
        c = cr(v[a], v[b]); need = 3 if a == 'border' else 4.5; grade = 'AAA' if c >= 7 else 'AA' if c >= 4.5 else 'UI-3:1' if c >= 3 else 'FAIL'
        if c < need: bad += 1
        print(f'  {a:10s} on {b:8s} {c:5.2f}  {grade}')
raise SystemExit(1 if bad else 0)
