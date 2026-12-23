"""Recorta da arte original as peças que o boneco articulado reaproveita (cabeça, mãos, arma, pílula)."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
SHEET = Image.open(ROOT / 'docs/img/pilula-sprites-alinhados.webp').convert('RGBA')
CW, CH = 168, 189


def cell(f):
    r, c = divmod(f, 8)
    return SHEET.crop((c * CW, r * CH, c * CW + CW, r * CH + CH))


def cut(f, poly):
    """Recorta o polígono (coordenadas do quadro) e deixa o alfa binário, sem franja."""
    im = cell(f)
    m = Image.new('L', (CW * 4, CH * 4), 0)
    ImageDraw.Draw(m).polygon([(x * 4, y * 4) for x, y in poly], fill=255)
    m = np.array(m.resize((CW, CH), Image.BOX)) > 127
    a = np.array(im)
    a[..., 3] = np.where(m & (a[..., 3] > 150), 255, 0)
    return a


HEAD_Q = [(58, 20), (114, 20), (114, 60), (107, 67), (102, 74), (95, 78), (86, 78), (77, 74), (72, 70), (66, 68), (58, 62)]
HAND_NEAR = [(48, 121), (66, 121), (67, 137), (48, 137)]
HAND_FAR = [(107, 121), (116, 121), (117, 137), (105, 137)]
GUN = [(118, 74), (158, 60), (158, 110), (140, 110), (120, 112)]
HEAD_F = [(40, 15), (135, 15), (135, 80), (124, 92), (117, 102), (108, 114), (100, 118), (88, 118), (78, 112), (70, 104), (66, 98), (66, 80), (66, 70), (62, 68), (55, 62), (52, 58)]
HAND_BIG = [(2, 58), (40, 56), (58, 62), (59, 69), (65, 74), (67, 88), (67, 122), (76, 121), (84, 128), (84, 138), (76, 144), (60, 152), (48, 160), (30, 160), (6, 146), (2, 130)]

if __name__ == '__main__':
    import sys
    out = Path(sys.argv[1])
    k = 7
    tiles = [(31, HEAD_Q), (31, HAND_NEAR), (31, HAND_FAR), (4, GUN), (63, HEAD_F), (63, HAND_BIG)]
    ims = []
    for f, p in tiles:
        a = cut(f, p)
        ys, xs = np.where(a[..., 3] > 0)
        im = Image.fromarray(a).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
        print(f, xs.min(), ys.min(), im.size)
        ims.append(im.resize((im.width * k, im.height * k), 0))
    W = sum(i.width + 20 for i in ims)
    s = Image.new('RGBA', (W, max(i.height for i in ims)), (120, 130, 150, 255))
    x = 0
    for i in ims:
        s.alpha_composite(i, (x, 0)); x += i.width + 20
    s.convert('RGB').save(out / 'parts.png')
