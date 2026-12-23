"""Rasterizador: cada forma vira uma máscara binária na grade nativa, com contorno e cores chapadas."""
import numpy as np
from PIL import Image, ImageDraw
from scipy.interpolate import CubicSpline
from pathlib import Path
from scipy.ndimage import binary_dilation, binary_erosion, label

ROOT = Path(__file__).resolve().parents[2]

SS = 4          # superamostragem das formas
U = 1           # px nativos por unidade de desenho: 1 = pixel art, contorno de 1 px (4 dá traço de desenho animado)
Z = 0.75 * U    # 1 px da arte original em px nativos (cada px nativo vira ~2 px de tela)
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
SKIN, SKIN_SH, SKIN_INK = map(srgb, ('f0b992', 'cf8c68', '5b2f1e'))


def smooth(pts, n=8, closed=True):
    """Contorno suave (spline) passando pelos pontos."""
    p = np.asarray(pts, float)
    if closed:
        p = np.vstack([p, p[:1]])
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T) ** .5 + 1e-6)]
    cs = CubicSpline(d, p, bc_type='periodic' if closed else 'natural')
    return cs(np.linspace(0, d[-1], n * len(pts)))


DISK = np.hypot(*np.mgrid[-U:U + 1, -U:U + 1]) <= max(1, U * .8)     # espessura do contorno


def erode(m):
    """Tira a espessura do contorno; trabalha só no retângulo ocupado."""
    ys, xs = np.where(m.any(1))[0], np.where(m.any(0))[0]
    if not len(ys):
        return m
    b = np.s_[max(ys[0] - U, 0):ys[-1] + U + 1, max(xs[0] - U, 0):xs[-1] + U + 1]
    out = np.zeros_like(m)
    out[b] = binary_erosion(m[b], DISK, border_value=1)
    return out


class Canvas:
    def __init__(self, zoom=1.0, pan=(0, 0)):
        self.k = Z * zoom
        self.pan = pan
        self.rgb = np.zeros((H, W, 3), np.uint8)
        self.a = np.zeros((H, W), bool)

    def xy(self, p):
        p = np.asarray(p, float)
        return np.stack([p[..., 0] * self.k + CX + self.pan[0], p[..., 1] * self.k + GROUND + self.pan[1]], -1)

    def snap(self, p):
        """Leva o ponto (mundo) para o px inteiro mais próximo: a peça mantém o mesmo desenho enquanto anda."""
        c = self.xy(p)
        return np.asarray(p, float) + (np.round(c) - c) / self.k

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
        r = np.maximum(np.asarray(radii) * self.k, .56) * SS      # nunca mais fino que 1 px: linha não falha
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
        ImageDraw.Draw(im).line([tuple(q) for q in self.xy(pts) * SS], fill=255, width=max(SS, int(w * U * SS)), joint='curve')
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
            self.paint(m & ~erode(mask), ink)
        return m


GX = (np.arange(W)[None, :, None] + .5) * np.ones((H, 1, 1))
GY = (np.arange(H)[:, None, None] + .5) * np.ones((1, W, 1))
