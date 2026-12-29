import math, random, os
from PIL import Image, ImageDraw, ImageFilter
os.makedirs('asset/effects', exist_ok=True)
T = math.tau
class C:
    def __init__(s): s.im = Image.new('RGBA', (640, 640)); s.d = ImageDraw.Draw(s.im)
    def o(s, x, y, r, c): s.d.ellipse([(x-r)*2, (y-r)*2, (x+r)*2, (y+r)*2], fill=c)
    def p(s, pts, c): s.d.polygon([(x*2, y*2) for x, y in pts], fill=c, outline='#05070f', width=3)
    def l(s, pts, c, w): s.d.line([(x*2, y*2) for x, y in pts], fill=c, width=int(w*2), joint='curve')
def bolt(g, a, b, w, j=9):
    pts = [a] + [(a[0]+(b[0]-a[0])*k/5+random.uniform(-j, j), a[1]+(b[1]-a[1])*k/5+random.uniform(-j, j)) for k in range(1, 5)] + [b]
    g.l(pts, '#22d3ee', w); g.l(pts, '#ffffff', w/3)
def volt(c, g, t, pw, mouth, sp):
    pts = []
    for k in range(34):
        u = k/33
        if sp:
            a = u*T*1.7 + t*T
            pts.append((160+math.cos(a)*(35+u*75), 160+math.sin(a)*(35+u*75)*.8))
        else: pts.append((105+u*105+math.sin(u*8+t*T)*55*u**.4, 100+u*180))
    for k in range(33, 0, -1):
        x, y = pts[k]; r = 29*(1-k/46)
        c.o(x, y, r+2, '#05070f'); c.o(x, y, r, '#14204a'); c.o(x+4, y+4, r*.6, '#2b4a8c')
        if k % 3 == 0: c.p([(x+r*.6, y-r*.5), (x+r+15, y-r-8), (x+r*.9, y+4)], '#1d3570')
    g.l(pts[2:], '#22d3ee', 3)
    hx, hy = pts[0]
    for dx, dy in ((20, -52), (48, -32), (-4, -56)):
        g.l([(hx, hy-14), (hx+dx*.7, hy+dy*.4), (hx+dx*.3, hy+dy*.7), (hx+dx, hy+dy)], '#67e8f9', 5)
    c.p([(hx+28, hy-20), (hx-10, hy-24), (hx-62, hy-6), (hx-58, hy+3), (hx+20, hy+8)], '#1b2b63')
    c.p([(hx+20, hy+8), (hx-50, hy+8+mouth*30), (hx-12, hy+24+mouth*16), (hx+28, hy+18)], '#101a42')
    g.o(hx-14, hy-11, 6+pw*2, '#e0ffff')
    x, y = pts[6]; g.o(x, y, 11+pw*9, '#22d3ee'); g.o(x, y, 5+pw*4, '#ffffff')
    for i in range(int(2+pw*7)):
        x, y = random.choice(pts); bolt(g, (x, y), (x+random.uniform(-45, 45), y+random.uniform(-45, 45)), 2+pw*2)
def levi(c, g, t, pw, mouth, sp):
    amp = 75 if sp else 45
    pts = [(78+u/33*195, 135+math.sin(u/33*7-t*T)*amp*(.25+u/45)+u*1.6) for u in range(34)]
    x, y = pts[-1]; c.p([(x, y), (x+36, y-42), (x+22, y), (x+36, y+42)], '#0e7490')
    for k in range(33, -1, -1):
        x, y = pts[k]; r = 31*(1-k/44)
        if k % 4 == 2: c.p([(x-10, y-r*.6), (x+16, y-r-34), (x+18, y-r*.4)], '#0891b2')
        c.o(x, y, r+2, '#03121f'); c.o(x, y, r, '#0b3b66'); c.o(x, y+r*.45, r*.5, '#7dd3d8')
        if k % 3 == 0: g.o(x, y-r*.3, 3.5, '#2dd4bf')
    hx, hy = pts[0]
    for dy in (-58, -30, 40): c.p([(hx+8, hy), (hx+52, hy+dy), (hx+30, hy+dy*.2)], '#14b8a6')
    c.p([(hx+22, hy-28), (hx-14, hy-26), (hx-60, hy-4), (hx+16, hy+8)], '#0c4a78')
    c.p([(hx+16, hy+8), (hx-52, hy+6+mouth*30), (hx+4, hy+28+mouth*14), (hx+28, hy+18)], '#082f4f')
    for i in range(4): c.p([(hx-48+i*13, hy), (hx-44+i*13, hy+11), (hx-40+i*13, hy+1)], '#e0f2fe')
    g.o(hx-8, hy-13, 6+pw*3, '#a5f3fc')
    for i in range(int(3+pw*4)):
        r = 55+i*13; a = t*360+i*67
        g.d.arc([(170-r)*2, (165-r*.55)*2, (170+r)*2, (165+r*.55)*2], a, a+75, fill='#38bdf8', width=7)
def root(c, g, t, pw, mouth, sp):
    lift = (math.sin(min(1, t*1.5)*math.pi) if sp else mouth*.6+pw*.3)*85
    for x in (125, 200): c.p([(x-25, 230), (x+22, 228), (x+30, 298), (x-32, 298)], '#57534e')
    c.p([(95, 105), (160, 82), (235, 108), (222, 190), (195, 240), (125, 240), (98, 185)], '#78716c')
    for s in (-1, 1):
        x = 165+s*88; fy = 232-lift
        c.p([(x-s*18, 120), (x+s*24, 132), (x+s*30, fy-30), (x-s*6, fy-25)], '#57534e')
        c.p([(x-30, 100), (x+5, 72), (x+34, 105), (x+22, 142), (x-24, 138)], '#8a817a')
        c.p([(x+s*8-32, fy-32), (x+s*8+28, fy-36), (x+s*8+34, fy+20), (x+s*8-28, fy+28)], '#a8a29e')
    c.p([(138, 58), (184, 56), (196, 96), (172, 114), (140, 108), (126, 88)], '#a8a29e')
    for x in (144, 172): g.o(x, 82, 5+pw*2, '#bbf7d0')
    for i in range(6):
        x0 = 100+i*25
        pts = [(x0+math.sin(j*1.3+i+t*T)*12, 105+j*27) for j in range(7)]
        c.l(pts, '#4a2c12', 7); c.l(pts, '#8b5a2b', 2)
    g.o(162, 160, 17+pw*10, '#22c55e'); g.o(162, 160, 8+pw*5, '#dcfce7')
    for x, y in ((118, 128), (205, 135), (132, 214), (196, 208)): g.l([(x, y), (x+8, y+12), (x-2, y+20)], '#4ade80', 2)
    r = random.Random(7)
    for i in range(70):
        x, y = r.choice(((88, 92), (240, 96), (160, 58), (130, 108), (205, 110)))
        x += r.uniform(-28, 28); y += r.uniform(-12, 14)+math.sin(t*T+i)*2
        c.o(x, y, r.uniform(3, 7), r.choice(('#3f6212', '#65a30d', '#84cc16')))
def render(fn, anim, i, n):
    random.seed(i*31+len(anim)); t = i/n; c, g = C(), C()
    pw = {'charge': t, 'special': 1, 'phase': 1, 'attack': .7}.get(anim, .25)
    mouth = math.sin(math.pi*t) if anim in ('attack', 'phase') else t*.5 if anim == 'charge' else .1
    fn(c, g, t, pw, mouth, anim == 'special')
    im = c.im
    for layer in (g.im.filter(ImageFilter.GaussianBlur(11)), g.im): im = Image.alpha_composite(im, layer)
    im = im.resize((320, 320), Image.LANCZOS)
    out = Image.new('RGBA', (320, 320))
    dx, dy = 0, math.sin(T*t)*5
    if anim == 'attack': dx = -16*math.sin(math.pi*t)
    if anim == 'hurt':
        dx = 9-i*3; a = im.getchannel('A'); im = Image.blend(im, Image.new('RGBA', im.size, 'white'), .45); im.putalpha(a)
    if anim == 'intro': t1 = (i+1)/n; dy = (1-t1)*75; im.putalpha(im.getchannel('A').point(lambda v: int(v*t1)))
    if anim == 'death':
        for y in range(0, 320, 20):
            s = im.crop((0, y, 320, y+20)); out.paste(s, (int((1 if y % 40 else -1)*t*55), int(y+t*t*60)))
        out.putalpha(out.getchannel('A').point(lambda v: int(v*(1-t*.95))))
        return out
    out.paste(im, (int(dx), int(dy)))
    if anim == 'phase':
        r = 30+t*125; ImageDraw.Draw(out).ellipse([160-r, 160-r, 160+r, 160+r], outline=(255, 255, 255, int(220*(1-t))), width=6)
    return out
ROWS = [('idle',8),('intro',10),('charge',10),('attack',12),('hurt',3),('phase',10),('death',12),('special',8)]
for name, fn in (('volt', volt), ('leviathan', levi), ('rootwarden', root)):
    sheet = Image.new('RGBA', (3840, 2560))
    for row, (anim, n) in enumerate(ROWS):
        for i in range(n): sheet.paste(render(fn, anim, i, n), (i*320, row*320))
    sheet.save(f'asset/bosses/boss_{name}_sheet.png', optimize=True)
    fx = Image.new('RGBA', (2048, 256))
    for i in range(8):
        random.seed(i); t = (i+1)/8; f = Image.new('RGBA', (256, 256)); d = ImageDraw.Draw(f); al = int(255*(1-t*.75))
        if name == 'volt':
            for k in range(3):
                pts = [(128+random.uniform(-28, 28), y) for y in range(0, 140, 22)] + [(128, 150)]
                d.line(pts, fill=(34, 211, 238, al), width=9-k*3); d.line(pts, fill=(255, 255, 255, al), width=2)
        for k in range(22):
            a = k/22*T; r = 20+t*90
            x, y = 128+math.cos(a)*r, 150+math.sin(a)*r*.5
            if name == 'leviathan':
                y -= math.sin(math.pi*t)*random.uniform(20, 90); d.ellipse([x-6, y-9, x+6, y+9], fill=(125, 211, 252, al))
            elif name == 'rootwarden':
                h = math.sin(math.pi*t*.8)*random.uniform(35, 105)
                d.polygon([(x-9, y+8), (x+random.uniform(-12, 12), y-h), (x+9, y+8)], fill=(120+k % 3*20, 80+k % 2*40, 40, al))
            else: d.line([(128, 150), (x, y)], fill=(165, 243, 252, al), width=3)
        fx.paste(f, (i*256, 0))
    fx.save(f'asset/effects/fx_{name}_sheet.png', optimize=True)
