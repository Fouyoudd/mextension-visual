"""Draws the Mextension logo files. Needs fonttools and Figtree Bold. Run: python3 brand/make.py Figtree-Bold.ttf"""
import sys, pathlib
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
f = TTFont(sys.argv[1]); gs = f.getGlyphSet(); cmap = f.getBestCmap(); here = pathlib.Path(__file__).parent
U = 100 / f['OS/2'].sCapHeight            # capital M is 100 units tall
r = lambda v: f'{v:.2f}'.rstrip('0').rstrip('.')
def bounds(ch):
    p = BoundsPen(gs); gs[cmap[ord(ch)]].draw(p); return [v * U for v in p.bounds]
def glyph(ch, x):                          # x = where the ink starts
    b = bounds(ch); p = SVGPathPen(gs, r); gs[cmap[ord(ch)]].draw(TransformPen(p, (U, 0, 0, -U, x - b[0], 100))); return p.getCommands(), x + b[2] - b[0]
XH = f['OS/2'].sxHeight * U
def ess(x, y, b, g, left, mid, right):     # the stretched s: bar b, gap g, then widths of the three parts
    o, i = (2 * b + g) / 2, g / 2; m = x + left; e = m + mid; z = e + right; y1, y2, y3, y4, y5 = y + b, y + b + g, y + 2 * b + g, y + 2 * b + 2 * g, y + 3 * b + 2 * g
    R = r
    start = f'M{R(m)} {R(y)}H{R(x+o)}A{R(o)} {R(o)} 0 0 0 {R(x+o)} {R(y3)}H{R(m)}V{R(y2)}H{R(x+o)}A{R(i)} {R(i)} 0 0 1 {R(x+o)} {R(y1)}H{R(m)}ZM{R(x)} {R(y4)}H{R(m)}V{R(y5)}H{R(x)}Z'
    bars = ''.join(f'M{R(m)} {R(a)}H{R(e)}V{R(a+b)}H{R(m)}Z' for a in (y, y2, y4))
    end = f'M{R(e)} {R(y)}H{R(z)}V{R(y1)}H{R(e)}ZM{R(e)} {R(y2)}H{R(z-o)}A{R(o)} {R(o)} 0 0 1 {R(z-o)} {R(y5)}H{R(e)}V{R(y4)}H{R(z-o)}A{R(i)} {R(i)} 0 0 0 {R(z-o)} {R(y3)}H{R(e)}Z'
    return start, bars, end, z
# Space between the letters, set by eye
x, first = 0, ''
for ch, after in (('M', 6.5), ('e', 2.2), ('x', 2.6), ('t', 3.6), ('e', 7), ('n', 8.5)):
    d, x = glyph(ch, x); first += d; x += after
b = XH * .234; g = (XH - 3 * b) / 2
s0, bars, s1, x = ess(x, 100 - XH, b, g, 36, 150, 36)
barx = float(bars[1:].split(' ')[0]); last = s1
for ch, gap in (('i', 9), ('o', 6.5), ('n', 8.5)):
    d, x = glyph(ch, x + gap); last += d
top = min(0, 100 - bounds('i')[3]) - 1; H = 102.5 - top
def word(ink, bar): return f'<path class="a" fill="{ink}" d="{first}{s0}"/><path class="b" fill="{bar}" d="{bars}"/><path class="c" fill="{ink}" d="{last}"/>'
def svg(vb, body, extra=''): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}"{extra}>{body}</svg>\n'
vb = f'0 {r(top)} {r(x)} {r(H)}'
(here / 'logo.svg').write_text(svg(vb, word('#fff', '#ff9478')))
(here / 'logo-on-light.svg').write_text(svg(vb, word('#000', '#ff9478')))
(here / 'logo-inline.svg').write_text(svg(vb, word('currentColor', '#ff9478'), f' aria-hidden="true" style="--from:{r(barx)}px"').strip())
def icon(size, k, round_=0):               # the M: white, with its right leg cut into the three bars. Drawn on a 52 by 40 grid.
    X, Y = (size - 52 * k) / 2, (size - 40 * k) / 2
    pt = lambda x, y: f'{r(X + x * k)} {r(Y + y * k)}'
    white = 'M' + 'L'.join(pt(*p) for p in ((0, 0), (12, 0), (26, 19.5), (40, 0), (40, 16.5), (26, 36), (12, 16.5), (12, 40), (0, 40))) + 'Z'
    bars = ''.join('M' + 'L'.join(pt(*p) for p in ((40, y), (52, y), (52, y + 12), (40, y + 12))) + 'Z' for y in (0, 14, 28))
    return svg(f'0 0 {size} {size}', f'<rect width="{size}" height="{size}" rx="{round_}"/><path fill="#fff" d="{white}"/><path fill="#ff9478" d="{bars}"/>')
(here / 'icon.svg').write_text(icon(64, 1, 12))        # browser tab: on the pixel grid
(here / 'profile.svg').write_text(icon(1000, 12.5))    # fits inside a round crop
print('viewBox', vb, 'x-height', r(XH), 'bar', r(b), 'gap', r(g))
