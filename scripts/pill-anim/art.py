"""Cabeça, mãos e arma em traço limpo, redesenhadas sobre a arte original (docs/img/pilula-sprites-alinhados.webp).
Cada forma da cabeça tem os mesmos pontos em duas vistas: 3/4 (medidos no quadro 31) e frente (quadro 61). Girar é interpolar os pontos."""
from raster import *

HAIR, HAIR_HI, HAIR_GL, HAIR_SH, BEARD = map(srgb, ('241a16', '372924', '4f3d33', '150f0c', '261b16'))
FACE, FACE_HI, FACE_SH, FACE_INK, LIP = map(srgb, ('f0b992', 'fbd2b0', 'cf8c68', '5b2f1e', 'b8705a'))
FRAME, LENS, LENS_HI, LENS_GL = map(srgb, ('0c0c0f', '1b2026', '39434d', '66737f'))
FS = .647


def turn(p, a):
    c, s = np.cos(a), np.sin(a)
    p = np.asarray(p, float)
    return np.stack([p[..., 0] * c - p[..., 1] * s, p[..., 0] * s + p[..., 1] * c], -1)


def soft(q, r=.30):
    """Polígono de cantos arredondados."""
    q = np.asarray(q, float)
    a, b = np.roll(q, 1, 0), np.roll(q, -1, 0)
    s = np.linspace(0, 1, 6)[:, None]
    return np.vstack([(1 - s) ** 2 * (c + (p - c) * r) + 2 * s * (1 - s) * c + s ** 2 * (c + (n - c) * r) for p, c, n in zip(a, q, b)])


def head(cv, at, tau, ang=0.0):
    """Cabeça: `at` = deslocamento da base do pescoço; tau 0 = 3/4, 1 = de frente. Devolve (máscara, lentes)."""
    neck = np.array([0., -101.])
    at = cv.snap(neck + np.asarray(at, float)) - neck
    ang = 0.0 if abs(ang) < .04 else ang

    def P(q, f):
        a = np.array(q, float) - (86, 180)
        b = (np.array(f, float) - (91.4, 106)) * FS + (0, -103)
        assert a.shape == b.shape, (q, f)
        return turn(a * (1 - tau) + b * tau - neck, ang) + neck + np.asarray(at, float)
    blob = lambda q, f, n=6: cv.poly(smooth(P(q, f), n))

    def lock(q, f, w):      # mecha: traço que afina nas pontas
        c = smooth(P(q, f), 5, closed=False)
        return cv.limb(c, w * np.sin(np.linspace(.12, np.pi - .12, len(c))) ** .8)

    def wavy(c, n, amp, out=None):      # contorno ondulado: gomos para fora
        s = np.linspace(0, 1, len(c))
        t = np.gradient(c, axis=0)
        nrm = np.stack([t[:, 1], -t[:, 0]], -1) / (np.hypot(*t.T)[:, None] + 1e-9)
        w = np.abs(np.sin(np.pi * n * s)) ** .7 * amp * (.72 + .28 * np.sin(23 * s + 1)) * (1 if out is None else out(s))
        return c + nrm * w[:, None]
    before = cv.a.copy()
    cv.a[:] = False
    # cabelo inteiro, orelha de lá e rosto
    skull = cv.poly(wavy(smooth(P([(75, 66.5), (69.5, 66), (65.5, 62.5), (64.3, 56), (62.9, 50), (63.2, 40), (66, 32.5), (71.5, 28.7), (79, 26.3), (92, 26.5), (99.5, 29.8), (104, 33.6), (106, 37), (105.6, 42.5), (103.6, 45.5), (95, 50), (80, 60)],
                                  [(69, 80), (67, 74), (64, 68.5), (61, 64), (60, 55.5), (60.3, 44.7), (64, 36.3), (70, 30.3), (79, 25.5), (99, 25.5), (109, 29), (116, 36.3), (120.2, 44), (121.6, 54), (119, 66), (110, 75), (90, 80)]), 12),
                         15, 1.35, lambda s: np.clip((s - .12) / .08, 0, 1) * np.clip((.80 - s) / .06, 0, 1)))
    cv.shape(skull, HAIR)
    cv.shape(blob([(103, 53), (102.5, 52), (101, 53), (101, 60), (102, 60), (103, 57)], [(122, 66.3), (119, 64.6), (115.5, 66.5), (115.2, 84), (119, 82.5), (121.8, 75)]), FACE_SH, ink=FACE_INK)
    face = blob([(72, 48), (80, 37), (103.5, 38), (103.6, 52), (103, 62.5), (101.3, 69.5), (97, 73.8), (88.5, 74.6), (81, 71.4), (75, 65.5), (72, 58)],
                [(67.3, 58), (75, 40), (109, 40), (116, 60), (115.6, 80), (113, 92), (105.5, 102), (91.3, 106.2), (77, 102), (69.6, 92), (67.2, 78)])
    # barba das laterais: fina perto da orelha, engrossa até o cavanhaque
    stub = blob([(73.6, 57), (75.8, 63), (80.8, 68.4), (87.5, 71.6), (97.4, 71.2), (100.2, 68.4), (101.8, 64), (102.6, 58), (107, 58), (106, 72), (97, 80), (85, 80), (72, 72), (69, 57)],
                [(69, 78), (70.4, 86), (74.8, 94), (82.6, 100), (100, 100), (107.8, 94), (112.2, 86), (113.6, 78), (120, 78), (118, 98), (104, 112), (78, 112), (64, 98), (62, 78)])
    goat = blob([(87.4, 72), (90.6, 70.7), (94.6, 70.7), (98, 71.2), (98.6, 76), (89, 77), (84.6, 74)], [(82.6, 100.4), (87.4, 98.6), (94.6, 98.6), (99.6, 100.4), (101, 109), (81, 109), (78.5, 103)])
    under = blob([(74, 50), (80, 41.5), (90, 45), (97, 47), (104, 47), (106, 40), (90, 34), (74, 36)], [(69, 58), (76, 47.5), (90, 52.5), (102, 55.5), (115, 57), (118, 44), (92, 36), (68, 40)])
    cv.shape(face, FACE, ink=FACE_INK, details=[(under, FACE_SH), (lock([(79, 60.5), (81.5, 63), (84, 64.5)], [(72, 83), (74, 87), (77, 90)], 1.6), FACE_HI), (stub, BEARD), (goat, BEARD)])
    # franja sobre a testa, com mechas
    line_q = [(72.5, 60), (72.6, 51), (75.2, 44), (80, 39.3), (84.5, 40), (89.5, 42.6), (95, 44.8), (97, 43.8), (102.8, 45.4), (103.8, 47)]
    line_f = [(68, 66), (67.4, 58.5), (69, 49.7), (75.5, 44.5), (85, 44.7), (92, 49.6), (101.6, 52.6), (106, 48.8), (113.8, 52), (115.6, 64)]
    front = wavy(smooth(P(line_q, line_f), 10, closed=False), 8, -.95, lambda s: np.clip((s - .25) / .1, 0, 1))
    fringe = cv.poly(np.vstack([front, P([(105, 42), (103, 34), (92, 28), (79, 28), (68, 34), (65, 45), (67, 57)], [(120, 54), (114, 37), (99, 27), (79, 27), (66, 36), (61.5, 48), (62, 62)])]))
    cv.paint(fringe & (skull | face), HAIR)
    cv.paint(cv.line(front, .9) & (skull | face), HAIR_SH)
    crown = erode(skull) & (fringe | ~face)
    for q, f, w, c in (
            ([(75, 39), (79, 35), (85, 34.4), (90, 36.5)], [(70.5, 42), (76, 36.5), (84, 35), (91, 38)], .9, HAIR_SH),
            ([(90, 38), (95, 39), (99.5, 42)], [(95, 39.5), (101, 42), (106, 46)], .8, HAIR_SH),
            ([(66, 44), (66.5, 49), (67, 54)], [(66, 47), (66, 52), (66, 57)], .7, HAIR_SH),
            ([(69.5, 41), (72.5, 34.8), (79, 31.2), (85.5, 31)], [(65.5, 43.5), (69, 36.5), (76, 31.5), (84, 30.5)], 1.2, HAIR_HI),
            ([(92.5, 30.2), (98, 32.2), (101.6, 36), (102.8, 40.5)], [(100, 30.5), (108, 33.5), (113.5, 39), (116, 46)], 1.1, HAIR_HI),
            ([(68.4, 46), (69.3, 50), (69.6, 55), (70, 58.5)], [(63.8, 50), (63.8, 54), (64.3, 58), (65, 62)], .9, HAIR_HI),
            ([(85.5, 39.4), (90, 40.6), (94.5, 42.8)], [(88, 44), (94, 46), (100, 50)], .8, HAIR_HI),
            ([(84, 27.8), (88, 27.4), (92, 28.4)], [(86, 27.4), (92, 27.2), (98, 28.2)], .5, HAIR_GL)):
        cv.paint(lock(q, f, w) & crown, c)
    # cachos: meia-lua clara com sombra por baixo
    for q, f, r, a in (((71.2, 38.5), (68.2, 42), 3.0, -.9), ((77.5, 34.2), (75, 36.4), 3.9, -.45), ((86, 31.6), (86, 32), 3.4, .1), ((95.2, 33.4), (100, 34.4), 4.0, .45),
                       ((102, 40), (112.6, 44), 2.6, .95), ((83.4, 37), (82, 40.6), 3.2, -.15), ((92.6, 38.8), (95.4, 41.8), 3.5, .35), ((67.2, 47), (63.8, 52), 2.5, -1.2)):
        th = np.linspace(np.pi * 1.08, np.pi * 1.95, 9)
        c = lambda rr, dy: turn(np.stack([np.cos(th) * rr, np.sin(th) * rr * .8 + dy], -1), a + ang) + P([q], [f])[0]
        fat = np.sin(np.linspace(.1, np.pi - .1, 9))
        cv.paint(cv.limb(c(r * .72, 1.0), .8 * fat) & crown, HAIR_SH)
        cv.paint(cv.limb(c(r, 0), .85 * fat) & crown, HAIR_HI)
        cv.paint(cv.limb(c(r, -.1)[2:6], .42 * fat[2:6]) & crown, HAIR_GL)
    # orelha de cá
    cv.shape(blob([(66.2, 51.5), (69.5, 50.3), (71.8, 53), (72, 60), (69, 61.4), (66.8, 57.5)], [(60.3, 66.3), (63.5, 64.6), (67.5, 66.5), (67.8, 84), (63.5, 82.5), (60.6, 75)]), FACE, ink=FACE_INK,
             details=[(lock([(68.4, 53), (69.8, 54.5), (69.6, 58.5)], [(62.6, 69), (64.8, 71), (64.6, 79)], .8), FACE_SH)])
    # nariz, bigode, boca
    cv.paint(lock([(94, 54), (94.6, 57), (94.8, 60)], [(91, 69), (91, 75), (91, 81)], .9), FACE_HI)
    cv.paint(blob([(91.2, 58), (91.4, 61.3), (93.6, 62.4), (96.6, 61.8), (96.4, 60.4), (93.4, 60.8)], [(85.5, 79), (85, 82.8), (88, 85), (95.5, 84.6), (97.2, 82), (91, 83.4)]), FACE_SH)
    cv.paint(blob([(84.2, 67.2), (85.7, 64.3), (88.8, 62.8), (92.6, 63.4), (95.6, 62.8), (97.6, 64.1), (98.4, 67.2), (96, 66.1), (92.6, 65.5), (88.2, 66)],
                  [(78.6, 92), (81, 88.2), (86, 85.7), (91, 86.8), (96, 85.7), (101.4, 88.2), (103.8, 92), (100.6, 92), (91, 89), (81.8, 92)]), BEARD)
    near = cv.k > Z * 1.25      # de longe, poucos pixels: a boca é só uma linha curta
    if near:
        cv.paint(lock([(90, 69.7), (92, 70), (94.5, 69.6)], [(87.5, 96.6), (91, 97), (94.5, 96.6)], .75), LIP)
    if near:
        cv.paint(lock([(88.8, 68.2), (92.4, 68.5), (95.8, 67.9)], [(86, 94), (91, 94.5), (96.2, 93.7)], .55), FACE_INK)
    else:
        c = np.round(cv.xy(P([(92.8, 69.2)], [(91, 95.6)])[0])).astype(int)
        cv.rgb[c[1], c[0] - 2:c[0] + 2] = srgb('9a5740')
    # sobrancelhas e óculos
    for q, f in (([(79.2, 49.6), (85, 48.9), (91, 50.2), (91, 51.4), (80, 51)], [(71, 62.9), (79, 62.5), (87.4, 65), (87, 66.4), (77, 64.3)]),
                 ([(95.6, 50.2), (99.5, 48.9), (103.4, 49.4), (102.6, 51), (95.6, 51.4)], [(95.4, 65), (103.8, 62.5), (111.8, 62.9), (105.8, 64.3), (95.8, 66.4)])):
        cv.paint(blob(q, f) & erode(face), BEARD)
    for q, f, w in (([(70.5, 52.3), (79, 52.6)], [(67.2, 67), (69.5, 67)], 1.7), ([(91, 52.8), (95.6, 52.8)], [(87, 68), (96, 68)], 1.7), ([(105, 52.5), (105.5, 52.5)], [(114, 67), (116, 67)], 1.7)):
        cv.paint(cv.line(P(q, f), w), FRAME)
    lenses = np.zeros((H, W), bool)
    for q, f in (([(78, 51), (91.9, 51), (91.6, 56.5), (89.4, 59.9), (81, 59.9), (78.6, 56.5)], [(67.8, 65.2), (88.2, 65.8), (87.8, 73.5), (85, 79.3), (72.4, 79.5), (68.6, 73.5)]),
                 ([(95, 51), (106.2, 51), (106, 56), (104.6, 59.6), (96.8, 59.6), (95.3, 56)], [(94.8, 65.8), (115.2, 65.2), (114.4, 73.5), (110.6, 79.5), (98, 79.3), (95.2, 73.5)])):
        o = P(q, f)
        cv.paint(cv.poly(soft(o)), FRAME)
        i = (o - o.mean(0)) * (.84, .76) + o.mean(0) + (0, .25)
        L = cv.poly(soft(i))
        bi = lambda u, v: (i[0] * (1 - u) + i[1] * u) * (1 - v) + (i[4] * (1 - u) + i[3] * u) * v
        cv.paint(L, LENS)
        cv.paint(cv.poly([bi(.30, -.1), bi(.66, -.1), bi(.34, 1.1), bi(-.05, 1.1)]) & L, LENS_HI)
        cv.paint(cv.poly([bi(.36, .10), bi(.48, .10), bi(.28, .72), bi(.17, .72)]) & L, LENS_GL)
        lenses |= L
    m = cv.a.copy()
    cv.a |= before
    return m, lenses, P([(78, 51), (106.2, 59.6)], [(67.8, 65.2), (115.2, 79.5)])


class Local:
    """Desenha em coordenadas da peça (as da arte original), levadas para o mundo."""
    def __init__(self, cv, anchor, at, scale=1.0, ang=0.0, flip=False, clip=None):
        self.cv, self.clip = cv, clip
        self.k = scale
        at, ang = cv.snap(at), round(ang / .12) * .12       # posição e giro em passos: sem tremor
        self.f = lambda q: turn((np.array(q, float) - anchor) * scale * (-1 if flip else 1, 1), ang) + np.asarray(at, float)

    def blob(self, q, n=6):
        return self.cv.poly(smooth(self.f(q), n))

    def poly(self, q):
        return self.cv.poly(self.f(q))

    def limb(self, q, r):
        return self.cv.limb(self.f(q), np.asarray(r, float) * self.k)

    def line(self, q, w):
        return self.cv.line(smooth(self.f(q), 5, closed=False), w * self.k)

    def shape(self, m, col, ink=FACE_INK, details=()):
        return self.cv.shape(m, col, ink=ink, clip=self.clip, details=details)

    def paint(self, m, col):
        self.cv.paint(m, col, self.clip)


def pill_hand(cv, at, scale, ang, clip=None):
    """Mão que oferece a pílula (desenhada sobre o quadro 62)."""
    d = Local(cv, (49.4, 102), at, scale, ang, clip=clip)
    if scale < .33:     # mão pequena: silhueta, dedos separados só por sombra, pílula sem emenda
        d.shape(d.blob([(8, 121), (12, 108), (22, 94), (33, 88), (36, 78), (42, 69), (52, 67), (61, 73), (62, 84), (58, 112), (66, 116), (73, 113), (78, 119), (74, 130), (60, 141), (46, 151), (30, 149), (16, 137)]), FACE,
                details=[(d.blob([(14, 132), (32, 134), (52, 128), (76, 126), (70, 142), (46, 156), (24, 150)]), FACE_SH), (d.line([(25, 101), (36, 110), (42, 124)], 2), FACE_SH), (d.line([(14, 114), (26, 121), (33, 133)], 2), FACE_SH)])
        d.paint(d.limb([(59.6, 91), (59.6, 114)], [11, 11]), srgb('8f161c'))
        d.paint(d.limb([(57.6, 91), (57.6, 112)], [7.5, 7.5]), srgb('e8393a'))
        d.paint(d.limb([(55, 89), (55, 92)], [2, 2]), srgb('fff0ea'))
        return
    w = .9
    palm = d.blob([(14, 106), (24, 92), (37, 88), (52, 92), (60, 108), (66, 122), (70, 130), (60, 137.5), (54, 146), (45, 151.5), (33, 151), (22, 144), (13, 133), (9, 122)])
    d.shape(palm, FACE_SH, details=[(d.blob([(46, 128), (58, 122), (66, 128), (58, 136), (52, 144), (42, 147), (38, 140)]), srgb('dda07a')), (d.line([(41, 137), (47, 133), (52, 126)], w), FACE_INK), (d.line([(30, 146), (40, 147.5), (50, 143)], w * .8), srgb('a8623f'))])
    thumb = d.blob([(54, 134), (58, 124), (65, 116.5), (72, 113.5), (77.5, 117), (77.8, 124), (72, 129.8), (63, 134), (57, 138)])
    d.shape(thumb, FACE, details=[(d.blob([(55, 139), (60, 130), (70, 126.5), (79, 124), (76, 132), (62, 139)]), FACE_SH), (d.limb([(69, 118), (73, 117)], [2.2, 1.8]), FACE_HI)])
    index = d.blob([(37.5, 100), (36, 90), (36, 79), (41, 70), (47, 67), (55, 67.4), (61, 72), (62.6, 79), (57, 84.5), (50.5, 85), (49.5, 96), (51, 110), (45, 112)])
    d.shape(index, FACE, details=[(d.blob([(42, 82), (47, 84), (51, 85), (52, 112), (44, 114), (41, 98)]), FACE_SH), (d.limb([(44, 74), (49, 71), (55, 71.6)], [1.6, 2.4, 1.6]), FACE_HI), (d.line([(41, 81.5), (46, 84), (52, 84.8)], w), FACE_INK), (d.line([(51, 74.4), (56, 74), (60, 75.5)], w * .7), FACE_SH)])
    for out, dark, hi in (
            ([(23, 97), (28, 90.5), (35, 89), (41, 95), (47, 105), (50, 115), (47.5, 122), (42, 123), (37, 115), (29, 106)], [(43, 103), (47, 104), (52, 116), (48, 124), (40, 124), (37, 114)], [(28.5, 95), (33, 94), (37.5, 100)]),
            ([(13, 111), (17, 103), (24, 100.5), (31, 105), (38, 113), (42.5, 122), (41, 129), (35.5, 131), (29, 125), (20, 118)], [(35, 114), (39, 113), (44, 123), (41, 132), (33, 131), (30, 123)], [(19, 106.5), (24, 105), (29.5, 109.5)]),
            ([(8.4, 121), (11, 113.5), (17, 111.5), (25, 117.5), (32, 125), (35, 131.5), (32, 135.5), (25, 135), (16, 130), (10, 127)], [(27, 125), (31, 123), (37, 132), (32, 138), (23, 136), (24, 130)], [(13, 117.5), (17, 116.6), (22, 121)])):
        d.shape(d.blob(out), FACE, details=[(d.blob(dark), FACE_SH), (d.limb(hi, [1.4, 2.0, 1.2]), FACE_HI)])
    # pílula
    cap = lambda x, y, r, h: d.limb([(x, y - h), (x, y + h)], [r, r])
    d.paint(cap(59.6, 102.6, 9.8, 10), srgb('4d0d11'))
    body = cap(59.6, 102.6, 9.8 - w * .9, 10)
    d.paint(body, srgb('ab1c22'))
    d.paint(cap(58.4, 102.2, 7.2, 9.8) & body, srgb('e03131'))
    d.paint(cap(56.4, 101.6, 3.6, 9.8) & body, srgb('f4605a'))
    d.paint(d.line([(50, 102.2), (59.6, 103.6), (69.2, 102.2)], w) & body, srgb('5e1015'))
    d.paint(cap(55.4, 92.4, 1.35, 3.6) & body, srgb('fff0ea'))
    d.paint(cap(55.4, 109, 1.1, 1.8) & body, srgb('ffd9d2'))


def gun_hand(cv, at, ang, clip=None):
    """Arma do portal com a mão no cabo (desenhada sobre o quadro 4)."""
    d = Local(cv, (124, 105), at, 1.0, ang, clip=clip)
    d.shape(d.blob([(117.5, 109), (120, 103), (124, 100.5), (133, 101.5), (134, 107), (132, 113.5), (126, 116.5), (120, 115)]), FACE_SH)
    dome = d.blob([(130, 92), (130, 85), (132.4, 80.6), (135.3, 79.4), (138.2, 80.6), (140.6, 85), (140.6, 92)])
    d.shape(dome, srgb('9deb72'), ink=srgb('2f7a35'), details=[(d.limb([(138.6, 84), (139, 91)], [1.2, 1.4]), srgb('63c455')), (d.limb([(133.2, 84), (133, 89)], [1.2, .9]), srgb('ecffdc'))])
    body = d.poly([(121.5, 97), (124, 94), (129, 92), (152, 92), (154, 94), (154, 101), (152, 102.8), (124, 102.8), (121.5, 101)])
    d.shape(body, srgb('a4a9b0'), ink=INK, details=[(d.poly([(120, 99.8), (156, 99.8), (156, 104), (120, 104)]), srgb('6f757d')), (d.poly([(125, 94.2), (142.5, 94.2), (142.5, 95.8), (124, 95.8)]), srgb('dfe3e7')), (d.line([(143, 92), (143, 97), (143, 103)], .6), srgb('565b63'))])
    d.shape(d.poly([(145, 94.4), (152.2, 94.4), (152.2, 99.8), (145, 99.8)]), srgb('17301f'), ink=INK, details=[(d.poly([(146.4, 97.4), (150.8, 97.4), (150.8, 98.8), (146.4, 98.8)]), srgb('5fae6c'))])
    d.shape(d.poly([(129, 90.6), (141.6, 90.6), (142.2, 93.2), (128.4, 93.2)]), srgb('7c828a'), ink=INK)
    for a, b in (((125.5, 104.6), (131.6, 104.8)), ((125.2, 108.6), (131, 108.8)), ((124.6, 112.4), (129.4, 112.6))):
        d.shape(d.limb([a, b], [2.5, 2.4]), FACE)
    d.shape(d.limb([(120.6, 108), (121.4, 104), (125, 101.4)], [2.9, 2.6, 2.0]), FACE, details=[(d.limb([(120.4, 105.5), (122.6, 102.8)], [.9, .8]), FACE_HI)])


def fist(cv, at, ang, flip=False, clip=None):
    """Punho segurando a aba do casaco."""
    d = Local(cv, (57.5, 128), at, 1.0, ang, flip, clip)
    d.shape(d.blob([(50.6, 126), (53, 122), (59, 120.8), (64, 123.4), (65, 128.5), (63, 133.6), (57, 135.6), (52, 133)]), FACE,
            details=[(d.blob([(50, 131), (57, 132.4), (65, 129), (66, 137), (50, 137)]), FACE_SH), (d.limb([(54, 125), (58.4, 123.6)], [1.3, 1.1]), FACE_HI)] +
            [(d.line([(60.4, y), (62.6, y + .3), (65.5, y)], .75), FACE_INK) for y in (125, 128.2, 131.2)])
