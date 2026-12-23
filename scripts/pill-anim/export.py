"""Gera public/pill/cena.webp (planilha com quadros aparados) e public/pill/cena.json (roteiro quadro a quadro)."""
import hashlib
from anim import *

WIDTH = 2048
# tons da pílula vermelha -> azul (só a pílula usa essas cores: a segunda planilha sai por troca exata)
BLUE = {'4d0d11': '0b1f4d', '5e1015': '0e2a5e', '8f161c': '163c8f', 'ab1c22': '1c4bab', 'e03131': '2f73e0', 'e8393a': '3b82e8', 'f4605a': '5aa0f4', 'ffd9d2': 'd2e6ff', 'fff0ea': 'eaf4ff'}


def blue_pill(a):
    out, n = a.copy(), 0
    for red, blue in BLUE.items():
        m = (a[..., :3] == srgb(red)).all(-1) & (a[..., 3] > 0)
        out[..., :3][m] = srgb(blue)
        n += int(m.sum())
    assert n, 'nenhum pixel da pílula encontrado'
    return out


def trim(a):
    m = a[..., 3] > 0
    if not m.any():
        return None
    ys, xs = np.where(m)
    return int(xs.min()), int(ys.min()), a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


if __name__ == '__main__':
    ps, ims = build()
    rects, data, seen = [], [], {}

    def add(a):
        t = trim(a)
        if t is None:
            return -1
        x, y, c = t
        k = hashlib.md5(c.tobytes() + b'%d,%d' % (x, y)).hexdigest()
        if k not in seen:
            seen[k] = len(rects)
            rects.append([0, 0, c.shape[1], c.shape[0], x, y]); data.append(c)
        return seen[k]
    seq = []
    for i, ((t, root, _), im) in enumerate(zip(ps, ims)):
        seq.append([add(im), root, -1])
    for i, (t, _, _) in enumerate(ps):
        if t < P_CLOSE[1] + .05:
            seq[i][2] = add(portal(t))
    x = y = rowh = 0
    for r in rects:  # em ordem de tempo: quadros vizinhos ficam lado a lado e comprimem melhor
        if x + r[2] > WIDTH:
            x, y, rowh = 0, y + rowh, 0
        r[0], r[1] = x, y
        x += r[2]; rowh = max(rowh, r[3])
    sheet = np.zeros((y + rowh, WIDTH, 4), np.uint8)
    for r, c in zip(rects, data):
        sheet[r[1]:r[1] + r[3], r[0]:r[0] + r[2]] = c
    dst = ROOT / 'public/pill'
    for f in dst.glob('cena*.webp'):
        f.unlink()
    Image.fromarray(sheet).save(dst / 'cena.webp', lossless=True, quality=100, method=6)
    Image.fromarray(blue_pill(sheet)).save(dst / 'cena-azul.webp', lossless=True, quality=100, method=6)
    last = ps[-1][2]
    k = Z * last['zoom']
    pill = [round((-28 + 10.2 * 1.14 * .56) * k + last['pan'][0]), round((-107 + 1 * .56) * k + last['pan'][1] + GROUND)]
    v = hashlib.md5((dst / 'cena.webp').read_bytes()).hexdigest()[:8]   # muda o endereço da imagem a cada versão (cache)
    vb = hashlib.md5((dst / 'cena-azul.webp').read_bytes()).hexdigest()[:8]
    json.dump(dict(v=v, vb=vb, fps=FPS, w=W, h=H, cx=CX, ground=GROUND, portalX=PCX, walk=round(G * FPS), zoom=[round(C * FPS), round((C + .6) * FPS)], pill=pill, rects=rects, seq=seq),
              open(dst / 'cena.json', 'w'), separators=(',', ':'))
    print('quadros unicos', len(rects), 'planilha', sheet.shape, 'webp KB', (dst / 'cena.webp').stat().st_size // 1024, 'json KB', (dst / 'cena.json').stat().st_size // 1024, 'pilula', pill)
