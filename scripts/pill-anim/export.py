"""Gera public/pill/cena-N.webp (planilhas em ordem de tempo, quadros aparados) e public/pill/cena.json (roteiro quadro a quadro)."""
import hashlib
from anim import *

WIDTH, HEIGHT = 4096, 2048      # cada planilha cabe em qualquer celular; o site só mantém abertas a atual e a próxima


def trim(a):
    m = a[..., 3] > 0
    if not m.any():
        return None
    ys, xs = np.where(m.any(1))[0], np.where(m.any(0))[0]
    return int(xs[0]), int(ys[0]), a[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1]


if __name__ == '__main__':
    ps, ims = build()
    rects, sheets, seen = [], [], {}
    x = y = rowh = 0

    def fresh():
        global x, y, rowh
        sheets.append(np.zeros((HEIGHT, WIDTH, 4), np.uint8)); seen.clear()
        x = y = rowh = 0

    def add(a):
        global x, y, rowh
        t = trim(a)
        if t is None:
            return -1
        ox, oy, c = t
        h, w = c.shape[:2]
        k = hashlib.md5(c.tobytes() + b'%d,%d' % (ox, oy)).hexdigest()
        if k not in seen:
            if x + w > WIDTH:
                x, y, rowh = 0, y + rowh, 0
            if y + h > HEIGHT:
                fresh()
            sheets[-1][y:y + h, x:x + w] = c
            seen[k] = len(rects)
            rects.append([x, y, w, h, ox, oy, len(sheets) - 1])
            x += w; rowh = max(rowh, h)
        return seen[k]
    fresh()
    seq = [[add(im), root, add(portal(t)) if t < P_CLOSE[1] + .05 else -1] for (t, root, _), im in zip(ps, ims)]
    dst = ROOT / 'public/pill'
    for f in dst.glob('cena*.webp'):
        f.unlink()
    v = hashlib.md5()
    for i, s in enumerate(sheets):
        s = s[:np.where(s[..., 3].any(1))[0][-1] + 1]
        f = dst / f'cena-{i}.webp'
        Image.fromarray(s).save(f, lossless=True, quality=100, method=6)
        v.update(f.read_bytes())
        print(f.name, s.shape, f.stat().st_size // 1024, 'KB')
    last = ps[-1][2]
    k = Z * last['zoom']
    pill = [round((-28 + 10.2 * 1.14 * .56) * k + last['pan'][0]), round((-107 + .6 * .56) * k + last['pan'][1] + GROUND)]
    # v: muda o endereço das imagens a cada versão (cache)
    json.dump(dict(v=v.hexdigest()[:8], sheets=len(sheets), fps=FPS, w=W, h=H, cx=CX, ground=GROUND, portalX=PCX, walk=round(G * FPS), zoom=[round(C * FPS), round((C + .6) * FPS)], pill=pill, rects=rects, seq=seq),
              open(dst / 'cena.json', 'w'), separators=(',', ':'))
    print('quadros unicos', len(rects), 'json KB', (dst / 'cena.json').stat().st_size // 1024, 'pilula', pill)
