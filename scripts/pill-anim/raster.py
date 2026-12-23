"""Rasterizador de pixel art: cada peça vira uma máscara binária na grade nativa, com contorno de 1 px e cores chapadas."""
import numpy as np
from PIL import Image, ImageDraw
from scipy.interpolate import RBFInterpolator, CubicSpline
from scipy.ndimage import distance_transform_edt, binary_dilation, binary_erosion, binary_fill_holes, gaussian_filter, label
import parts

ROOT = parts.ROOT

SS = 4          # superamostragem das formas
U = 2           # px nativos por unidade de desenho (contornos, folgas): 2 = alta definição
Z = 0.75 * U    # 1 px da arte original em px nativos (a grade é exibida em 1x)
W, H = 160 * U, 146 * U  # célula nativa
GROUND = 138 * U         # linha do chão na célula
CX = 74 * U              # x do personagem na célula


def srgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


# paleta desenhada a partir das cores da arte
INK, COAT, COAT_HI, COAT_SH, LINING = map(srgb, ('0b0b0e', '35373d', '484b53', '25262b', '17171b'))
EDGE, SHIRT, SHIRT_HI, PANTS, PANTS_HI, PANTS_SH = map(srgb, ('7d828c', '1b1c1f', '27292d', '2a2c32', '3a3d45', '1f2025'))
COAT_DEEP, COAT_GLOSS, LAPEL = map(srgb, ('1b1c20', '5f636d', '3f4249'))
BELT, BUCKLE, SHOE, SHOE_HI = map(srgb, ('121215', '9a9da3', '202126', '4a4d54'))
SKIN, SKIN_SH, SKIN_INK = map(srgb, ('e9ab82', 'b9714f', '4a2418'))


def smooth(pts, n=8, closed=True):
    """Contorno suave (spline) passando pelos pontos."""
    p = np.asarray(pts, float)
    if closed:
        p = np.vstack([p, p[:1]])
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T) ** .5 + 1e-6)]
    cs = CubicSpline(d, p, bc_type='periodic' if closed else 'natural')
    return cs(np.linspace(0, d[-1], n * len(pts)))


DISK = np.hypot(*np.mgrid[-U:U + 1, -U:U + 1]) <= U + .3     # espessura do contorno


class Canvas:
    def __init__(self, zoom=1.0, pan=(0, 0)):
        self.k = Z * zoom
        self.pan = pan
        self.rgb = np.zeros((H, W, 3), np.uint8)
        self.a = np.zeros((H, W), bool)

    def xy(self, p):
        p = np.asarray(p, float)
        return np.stack([p[..., 0] * self.k + CX + self.pan[0], p[..., 1] * self.k + GROUND + self.pan[1]], -1)

    # máscaras -------------------------------------------------------------
    def _bin(self, im):
        return np.asarray(im.resize((W, H), Image.BOX)) > 127

    def poly(self, *polys):
        im = Image.new('L', (W * SS, H * SS), 0)
        d = ImageDraw.Draw(im)
        for p in polys:
            d.polygon([tuple(q) for q in self.xy(p) * SS], fill=255)
        return self._bin(im)

    def limb(self, pts, radii):
        """União de cápsulas afuniladas ao longo dos pontos (braço ou perna)."""
        im = Image.new('L', (W * SS, H * SS), 0)
        d = ImageDraw.Draw(im)
        q = self.xy(pts) * SS
        r = np.asarray(radii) * self.k * SS
        for i, (c, rr) in enumerate(zip(q, r)):
            d.ellipse([c[0] - rr, c[1] - rr, c[0] + rr, c[1] + rr], fill=255)
            if i:
                a, b, ra, rb = q[i - 1], c, r[i - 1], rr
                v = b - a
                n = np.array([-v[1], v[0]]) / (np.hypot(*v) + 1e-6)
                d.polygon([tuple(a + n * ra), tuple(b + n * rb), tuple(b - n * rb), tuple(a - n * ra)], fill=255)
        return self._bin(im)

    def line(self, pts, w=1.0):
        im = Image.new('L', (W * SS, H * SS), 0)
        ImageDraw.Draw(im).line([tuple(q) for q in self.xy(pts) * SS], fill=255, width=max(1, int(w * U * SS)), joint='curve')
        return np.asarray(im.resize((W, H), Image.BOX)) > 95

    # pintura --------------------------------------------------------------
    def paint(self, mask, color, clip=None):
        m = mask if clip is None else mask & clip
        self.rgb[m] = color
        self.a |= m

    def shape(self, mask, color, ink=INK, clip=None, details=()):
        """Preenche, pinta os detalhes por dentro e fecha com o contorno."""
        m = mask if clip is None else mask & clip
        self.paint(m, color)
        for dm, dc in details:
            self.paint(dm & m, dc)
        if ink is not None:
            self.paint(m & ~binary_erosion(mask, DISK, border_value=1), ink)
        return m


UP = 6          # ampliação interna das peças


def resize(a, n):
    return np.repeat(np.repeat(a, n, 0), n, 1)


# peças recortadas ----------------------------------------------------------
class Piece:
    """Recorte da arte reduzido à paleta e redesenhado em 6x com contornos lisos (cada cor é uma região); amostrado pela cor mais comum."""
    def __init__(self, rgba, k=18, seed=3, soft=.72):
        a = rgba[..., 3] > 0
        px = rgba[a][:, :3].astype(float)
        rng = np.random.default_rng(seed)
        c = px[rng.choice(len(px), k, replace=False)]
        for _ in range(25):
            i = ((px[:, None] - c[None]) ** 2).sum(-1).argmin(1)
            c = np.array([px[i == j].mean(0) if (i == j).any() else c[j] for j in range(k)])
        self.pal = np.vstack([c.round(), [[0, 0, 0]]]).astype(np.uint8)
        self.idx = np.full(a.shape, k)
        self.idx[a] = i
        self.k = k
        # cada cor vira uma região suave; vence a mais forte: aumenta sem borrar e sem degraus
        best = np.full((a.shape[0] * UP, a.shape[1] * UP), -1.)
        big = np.full(best.shape, k)
        for j in range(k):
            f = gaussian_filter(resize((self.idx == j).astype(float), UP), UP * soft)
            m = f > best
            best[m], big[m] = f[m], j
        big[gaussian_filter(resize(a.astype(float), UP), UP * 1.15) < .5] = k     # silhueta ainda mais lisa que o miolo
        self.idx = big

    def sample(self, sx, sy, grow=0):
        """sx, sy: coordenadas na peça com forma (H, W, SS*SS)."""
        ix, iy = np.floor(sx * UP).astype(int), np.floor(sy * UP).astype(int)
        ok = (ix >= 0) & (iy >= 0) & (ix < self.idx.shape[1]) & (iy < self.idx.shape[0])
        v = np.where(ok, self.idx[np.clip(iy, 0, self.idx.shape[0] - 1), np.clip(ix, 0, self.idx.shape[1] - 1)], self.k)
        cnt = np.zeros(v.shape[:2] + (self.k + 1,), np.int16)
        for s in range(v.shape[2]):
            np.put_along_axis(cnt, v[..., s:s + 1], np.take_along_axis(cnt, v[..., s:s + 1], 2) + 1, 2)
        mask = cnt[..., self.k] < v.shape[2] / 2
        return self.pal[cnt[..., :self.k].argmax(-1)], mask


_o = (np.arange(SS) + .5) / SS
GX = (np.arange(W)[None, :, None] + np.tile(_o, SS)[None, None, :]) * np.ones((H, 1, 1))
GY = (np.arange(H)[:, None, None] + np.repeat(_o, SS)[None, None, :]) * np.ones((1, W, 1))


def place(cv, piece, anchor, at, scale=1.0, rot=0.0, ink=None, clip=None, flip=False):
    """Desenha a peça com `anchor` (coordenada da peça) no ponto `at` (mundo)."""
    c = cv.xy(at)
    k = scale * cv.k
    dx, dy = (GX - c[0]) / k, (GY - c[1]) / k
    cs, sn = np.cos(rot), np.sin(rot)
    lx, ly = dx * cs + dy * sn, -dx * sn + dy * cs
    if flip:
        lx = -lx
    col, m = piece.sample(lx + anchor[0], ly + anchor[1])
    if clip is not None:
        m = m & clip
    if ink is not None:
        ring = binary_dilation(m, DISK) & ~m
        cv.paint(ring if clip is None else ring & clip, ink)
    cv.rgb[m] = col[m]
    cv.a |= m
    return m


# preparo dos recortes --------------------------------------------------------
def _skin(a, red=False):
    """Mantém só pele (e pílula); tira sobras de casaco e fundo grudadas na mão."""
    r, g, b = (a[..., i].astype(int) for i in range(3))
    m = (a[..., 3] > 0) & (r - b > 34) & (r > 88)
    lab, n = label(m)
    if n:
        m = lab == np.bincount(lab[lab > 0]).argmax()
    m = binary_fill_holes(m)
    a = a.copy(); a[..., 3] = np.where(m, 255, 0)
    return a


def _head_front():
    full = parts.cut(61, parts.HEAD_F)
    r, g, b = (full[..., i].astype(int) for i in range(3))
    yy, xx = np.mgrid[:189, :168]
    white = (yy > 42) & (yy < 56) & (xx > 97) & (xx < 109) & (r > 120) & (r - b < 60)     # reflexo solto na franja
    full[white, :3] = (44, 32, 26)
    return full


def _clean_hair(a, y_max):
    """Escurece a franja clara que o fundo da imagem original deixou na borda do cabelo."""
    m = a[..., 3] > 0
    ring = m & ~binary_erosion(m, iterations=2) & (np.mgrid[:189, :168][0] < y_max) & (a[..., :3].max(-1) > 78)
    a[ring, :3] = (38, 28, 23)
    return a


HEAD_Q = Piece(_clean_hair(parts.cut(31, parts.HEAD_Q), 50), 18)
HEAD_F = Piece(_clean_hair(_head_front(), 62), 18)
FIST = Piece(_skin(parts.cut(31, parts.HAND_NEAR)), 6)
PALM = Piece(_skin(parts.cut(31, parts.HAND_FAR)), 5)
_g = parts.cut(4, parts.GUN)
_r, _gg, _b = (_g[..., i].astype(int) for i in range(3))
_g[(np.mgrid[:189, :168][1] < 122) & (_gg > _r + 25)] = 0
_r, _gg, _b = (_g[..., i].astype(int) for i in range(3))
_metal = (_g[..., 3] > 0) & (_gg - _r < 14) & ~((_yy0 := np.mgrid[:189, :168][0]) > 102)
_g[_metal, :3] = (_g[_metal, :3].mean(-1, keepdims=True) * np.array([.97, 1, 1.05])).clip(0, 255).astype(np.uint8)
GUN = Piece(_g, 20)
_h = _skin(parts.cut(62, parts.HAND_BIG))
HAND = Piece(_h, 12)


def _pill(p, cx=59.6, cy=102.6, rx=9.6, ry=19.6):
    """Redesenha a pílula por cima da mão: cápsula com contorno, sombra, brilho e emenda."""
    y, x = (np.mgrid[:p.idx.shape[0], :p.idx.shape[1]] + .5) / UP
    cap = lambda x0, y0, r, h: np.hypot(x - x0, np.maximum(np.abs(y - y0) - h, 0)) - r       # distância até a cápsula
    body = cap(cx, cy, rx, ry - rx)
    tones = [srgb(c) for c in ('5a1014', 'a81c22', 'dc2f30', 'f0504a', 'ffd9d0')]
    p.pal = np.vstack([p.pal[:p.k], tones, [[0, 0, 0]]]).astype(np.uint8)
    p.idx[p.idx == p.k] = p.k + 5
    b = body < -1.5
    seam = np.abs(y - cy - .10 * (rx ** 2 - (x - cx) ** 2) / rx) < .55
    for m, t in ((body < 0, 0), (b, 1), (b & (cap(cx - 1.7, cy - .8, rx - 2.0, ry - rx) < 0), 2), (b & (cap(cx - 3.4, cy - 1.4, 3.4, ry - rx - 1) < 0), 3),
                 (b & (cap(cx - 4.2, cy - 10.2, 1.25, 3.6) < 0), 4), (b & (cap(cx - 4.2, cy + 5.6, 1.0, 1.6) < 0), 4), (b & seam, 0)):
        p.idx[m] = p.k + t
    p.k += 5


_pill(HAND)

# marcos do rosto para girar a cabeça de 3/4 para a frente (x, y no quadro de origem)
_LQ = np.array([(82, 26), (63.6, 41), (105.6, 39), (94, 44), (76, 43), (72, 52), (85, 59.5), (93, 53), (100, 59), (105.6, 52), (96, 60), (85, 66.6), (92, 62.6), (99, 65), (92.4, 69), (92, 76), (76, 69), (102, 68), (67, 52), (68, 62)], float)
_LF = np.array([(89, 21), (55, 50), (126, 50), (99, 54), (72.5, 44), (62.5, 69), (75, 82.5), (91, 70.6), (107.5, 82), (120, 69), (91, 86), (78, 99), (91, 92), (104, 99), (91, 103), (92.5, 116), (67, 106), (115, 106), (58, 70), (61, 89)], float)
_LF = (_LF - (90.5, 22)) * (.88, .852) + (91.2, 26)     # marcos medidos no quadro 63, levados para o 61
FS = .647  # escala da cabeça de frente
WQ = _LQ - (86, 180)
WF = (_LF - (91.5, 106)) * FS + (0, -103)
NECK = np.array([0., -101.])


def head(cv, at, tau, rot=0.0):
    """Cabeça: `at` = deslocamento da base do pescoço em relação ao repouso; tau 0 = 3/4, 1 = de frente."""
    c = cv.xy(np.asarray(at) + NECK)
    dx, dy = (GX - c[0]) / cv.k, (GY - c[1]) / cv.k
    cs, sn = np.cos(rot), np.sin(rot)
    lx, ly = dx * cs + dy * sn + NECK[0], -dx * sn + dy * cs + NECK[1]
    if tau <= .001:
        col, m = HEAD_Q.sample(lx + 86, ly + 180)
    elif tau >= .999:
        col, m = HEAD_F.sample(lx / FS + 91.5, (ly + 103) / FS + 106)
    else:
        L = WQ * (1 - tau) + WF * tau
        box = (np.abs(lx) < 45) & (ly > -170) & (ly < -92)

        def warp(src, pc):
            f = RBFInterpolator(L, src, kernel='thin_plate_spline', smoothing=.5)
            sx, sy = np.full(lx.shape, -99.), np.full(lx.shape, -99.)
            s = f(np.stack([lx[box], ly[box]], -1))
            sx[box], sy[box] = s[:, 0], s[:, 1]
            return pc.sample(sx, sy)
        w = np.clip((tau - .12) / .76, 0, 1)     # quanto da cabeça de frente já aparece
        if w <= 0 or w >= 1:
            col, m = warp(_LQ, HEAD_Q) if w <= 0 else warp(_LF, HEAD_F)
        else:  # funde as duas (rostos já alinhados pelos marcos) e volta para a paleta chapada
            (ca, ma), (cb, mb) = warp(_LQ, HEAD_Q), warp(_LF, HEAD_F)
            sd = lambda q: distance_transform_edt(q) - distance_transform_edt(~q)
            m = sd(ma) * (1 - w) + sd(mb) * w > 0
            wa, wb = (1 - w) * ma, w * mb
            tot = wa + wb
            m &= tot > 0
            mix = (ca[m] * wa[m][:, None] + cb[m] * wb[m][:, None]) / tot[m][:, None]
            pal = np.unique(np.concatenate([ca[ma], cb[mb]]), axis=0).astype(float)
            col = np.zeros_like(ca)
            col[m] = pal[((mix[:, None] - pal[None]) ** 2).sum(-1).argmin(1)]
    lab, n = label(m)
    if n > 1:
        m = lab == np.bincount(lab[lab > 0]).argmax()
    cv.rgb[m] = col[m]; cv.a |= m
    rim = binary_dilation(m, DISK) & ~m & ~cv.a
    cv.paint(rim, INK)
    return m
