"""Boneco articulado: recebe uma pose (dicionário de números) e desenha o quadro."""
import numpy as np
from raster import *
from art import head, pill_hand, gun_hand, fist


def lerp(a, b, t):
    return np.asarray(a, float) * (1 - t) + np.asarray(b, float) * t


# marcos do corpo relativos ao chão, sob a bacia: (3/4, frente)
M = {
    'sh_n': ((-20, -95), (-21, -95)), 'sh_f': ((19, -95), (21, -95)),
    'col_n': ((-19, -106), (-15, -106)), 'neck_n': ((-9, -107), (-11, -106)), 'neck_f': ((11, -106), (12, -106)), 'col_f': ((15, -106), (16, -106)),
    'out_n': ((-28, -96), (-27, -97)), 'arm_n': ((-24, -70), (-24, -68)), 'out_f': ((23, -97), (27, -97)), 'arm_f': ((24, -70), (24, -68)),
    'lap_n': ((-6, -73), (-10, -71)), 'lap_f': ((12, -73), (11, -71)),
    'wai_n': ((-7, -58), (-10, -58)), 'wai_f': ((13, -58), (11, -58)),
    'tip_n': ((-20, -93), (-20, -92)), 'tip_f': ((20, -93), (20, -92)),
    'hem_no': ((-33, -26), (-33, -26)), 'hem_ni': ((-12, -21), (-19, -19)), 'hem_fi': ((19, -21), (20, -19)), 'hem_fo': ((27, -26), (33, -26)),
}
L1, L2 = 21.0, 19.0       # braço, antebraço
T1, T2 = 24.4, 24.4       # coxa, canela


def ik(a, b, l1, l2, side):
    """Junta do meio (cotovelo ou joelho). side: +1 dobra para um lado, -1 para o outro."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    n = np.hypot(*d) + 1e-9
    m = min(n, (l1 + l2) * .999)
    x = (l1 * l1 - l2 * l2 + m * m) / (2 * m)
    h = np.sqrt(max(l1 * l1 - x * x, 0))
    u = d / n
    return a + u * x * (n / m) + np.array([-u[1], u[0]]) * h * side


def rot(p, a):
    c, s = np.cos(a), np.sin(a)
    p = np.asarray(p, float)
    return np.stack([p[..., 0] * c - p[..., 1] * s, p[..., 0] * s + p[..., 1] * c], -1)


def draw_leg(cv, hip, foot, tau, near):
    fx, fy, ang, yaw = foot       # tornozelo e ângulo do pé; yaw: 1 = de perfil para a direita, -1 = esquerda
    ank = np.array([fx, fy])
    k = ik(hip, ank, T1, T2, -1 if tau < .5 else (-1 if yaw > 0 else 1))
    k = lerp(k, (np.asarray(hip) + ank) / 2, tau * .85)
    base, hi = (PANTS, PANTS_HI) if near else (PANTS_SH, PANTS)
    pts = [hip, lerp(hip, k, .5), k, lerp(k, ank, .5), ank]
    m = cv.limb(pts, [8.6, 8.0, 7.0, 6.4, 5.9])
    light = cv.limb([np.asarray(q) + (2.4, -.3) for q in pts], [3.4, 3.2, 2.6, 2.2, 1.8])
    cv.shape(m, base, details=[(light, hi)])
    # sapato
    toe = 9 + 7 * abs(yaw)
    s = 1 if yaw >= 0 else -1
    sole = [(-7, 8), (-7.5, 2), (-5.5, -3), (4.5, -3.5), (7, -1), (toe - 4, 1.5), (toe, 4.5), (toe, 8)]
    up = [(3, -1.5), (6.5, .3), (toe - 4, 2.8), (toe - 6, 4.2), (4, 2.5)]
    f = lambda q: rot(np.array(q) * (s, 1), ang * s) + ank
    cv.shape(cv.poly(f(sole)), SHOE, details=[(cv.poly(f(up)), SHOE_HI)])


_A = np.linspace(0, 2 * np.pi, 40)


def near_cuff(cv, c, wr):
    x, y = cv.xy(c)
    return np.hypot(GX[..., 0] - x, GY[..., 0] - y) < (wr * 2.4) * cv.k


class Panel:
    """Frente do casaco como tecido: u vai da costura lateral (0) à borda da frente (1); v do ombro (0), pela cintura (1), à barra (2).
    Tudo o que é desenhado nessas coordenadas acompanha o balanço da barra."""
    def __init__(self, cv, top, waist, hem):
        self.cv, self.rows = cv, [np.asarray(r, float) for r in (top, waist, hem)]

    def at(self, u, v):
        i = min(int(v), 1)
        a, b = self.rows[i], self.rows[i + 1]
        f = v - i
        return lerp(lerp(a[0], b[0], f), lerp(a[1], b[1], f), u)

    def fold(self, u0, v0, u1, v1, w, bend=.04):
        """Dobra em cunha: nasce fina em (u0, v0) e abre até a largura w em (u1, v1)."""
        s = np.linspace(0, 1, 7)
        mid = [u0 + (u1 - u0) * t + bend * np.sin(np.pi * t) for t in s]
        l = [self.at(m - w / 2 * t ** .8, v0 + (v1 - v0) * t) for m, t in zip(mid, s)]
        r = [self.at(m + w / 2 * t ** .8, v0 + (v1 - v0) * t) for m, t in zip(mid, s)]
        return self.cv.poly(l + r[::-1])

    def strip(self, u0, u1, v0=0, v1=2.1):
        s = np.linspace(v0, v1, 9)
        return self.cv.poly([self.at(u0, v) for v in s] + [self.at(u1, v) for v in s[::-1]])

    def line(self, pts, w=.6):
        return self.cv.line([self.at(*q) for q in pts], w)

    def dot(self, u, v, r):
        a = np.linspace(0, 2 * np.pi, 14)
        return self.cv.poly(self.at(u, v) + r * np.stack([np.cos(a), np.sin(a)], -1))

    def details(self, lit, extras=True):
        """Sombras, dobras, costuras, bolso e botões. `lit`: lado que recebe a luz (perto) ou o que fica na sombra (longe)."""
        d = []
        if lit:
            d += [(self.strip(-.1, .17), COAT_SH), (self.fold(.30, .75, .33, 2.1, .16), COAT_HI), (self.fold(.33, .95, .325, 2.1, .045), COAT_GLOSS)]
        else:
            d += [(self.strip(-.1, .26), COAT_SH), (self.fold(.62, .7, .60, 2.1, .15), COAT_HI)]
        d += [(self.fold(.52, 1.02, .52, 2.1, .15), COAT_SH), (self.fold(.55, 1.2, .555, 2.1, .06), COAT_DEEP),
              (self.fold(.12, 1.25, .20, 2.1, .07), COAT_DEEP), (self.fold(.74, 1.25, .76, 2.1, .10), COAT_HI if lit else COAT_SH),
              (self.fold(.80, .98, .40, .74, .10, 0), COAT_SH), (self.fold(.86, .9, .55, .58, .08, 0), COAT_SH)]          # repuxado na cintura
        d += [(self.line([(-.05, 1.88), (.5, 1.905), (1.05, 1.88)], .5), COAT_DEEP)]                                     # pesponto da barra
        d += [(self.line([(.86, .8), (.86, 1.4), (.86, 2.1)], .5), COAT_SH), (self.line([(.945, .75), (.945, 1.4), (.945, 2.1)], .9), EDGE)]
        if extras:
            a, b, c, e = (.20, 1.13), (.60, 1.07), (.60, 1.21), (.20, 1.27)
            d += [(self.cv.poly([self.at(*q) for q in (a, b, c, e)]), LAPEL), (self.line([a, b, c, e, a], .7), INK), (self.line([(.23, 1.165), (.57, 1.11)], .5), COAT_GLOSS if lit else COAT_HI)]
            for v in (.94, 1.36):
                d += [(self.dot(.77, v, 1.7), INK), (self.dot(.765, v - .003, .95), COAT_GLOSS)]
        return d


def collar(cv, neck, col, tip, lap, s, lit, tip0=None, top_clip=None):
    """Gola levantada e lapela recortada. s: -1 lado de perto (esquerda), 1 lado de longe. `tip0`: ponta em repouso (a gola não estica quando a aba abre)."""
    o = lambda p, x, y: np.asarray(p, float) + (x * s, y)
    tip0 = tip if tip0 is None else tip0
    notch = o(tip0, -6.0, -4.6)
    if top_clip is None:
        lapel = [o(neck, -1, 3), notch, o(tip, 1.4, -5.4), o(tip, .4, 0), lerp(o(tip, 0, 0), lap, .55) + (1.3 * s, 0), np.asarray(lap, float)]
        cv.shape(cv.poly(lapel), LAPEL if lit else COAT, details=[
        (cv.poly([o(neck, -1, 3), lerp(o(neck, -1, 3), notch, .55), lerp(notch, lap, .55), np.asarray(lap, float)]), COAT if lit else COAT_SH),
        (cv.line([o(tip, .1, -4.2), o(tip, -1.0, 0), lerp(o(tip, -1.6, 0), lap, .55), lerp(o(tip, -1.6, 0), lap, .9)], .5), EDGE if lit else COAT_GLOSS)])
    top = [o(neck, -.5, 4), o(neck, 0, -5.5), o(col, .5, -4.5), o(col, 4.0, 1.5), o(tip0, -.6, -7.0), notch]
    cv.shape(cv.poly(top), LAPEL if lit else COAT, clip=top_clip, details=[
        (cv.poly([o(neck, -1, 5), o(neck, -1, -6), o(neck, 2.6, -6), lerp(o(neck, 3.2, 0), notch, .8)]), COAT_SH),
        (cv.line([o(col, 2.8, 1.2), o(tip0, -1.6, -8.0)], .5), EDGE if lit else COAT_GLOSS)])


def draw_arm(cv, sh, hand, side, base=COAT, hi=COAT_HI, wr=5.6, l=(L1, L2), clip=None, r0=8.0, wrist_gap=5.5, elbow=None, re=7.0, sew=None, front=None):
    """Manga com punho. `hand` = centro da mão. Devolve o ângulo do antebraço.
    `sew` = (máscara do casaco, ponto da gola, até onde a manga se funde): a manga nasce do ombro do casaco, sem contorno próprio ali.
    `front` = (peso, cotovelo, raio do cotovelo, centro da boca, rx, ry): braço apontado para a câmera, com a boca da manga de frente."""
    sh, hand = np.asarray(sh, float), np.asarray(hand, float)
    el = ik(sh, hand, l[0], l[1] + wrist_gap, side)
    if elbow is not None:
        el = lerp(el, elbow[0], elbow[1])
    d = hand - el
    u = d / (np.hypot(*d) + 1e-9)
    wr_p = hand - u * wrist_gap
    pts = [sh, lerp(sh, el, .5), el, lerp(el, wr_p, .5), wr_p]
    rad = [r0, max(7.6, re * .95), re, (re + wr) / 2 + .4, wr + .5]
    fw = front[0] if front else 0.0
    if fw > 0:
        _, fe, fr, fc, frx, fry = front
        el = lerp(el, fe, fw)
        pts = [sh, lerp(sh, el, .5), el, lerp(pts[3], lerp(fe, fc, .5), fw), lerp(wr_p, fc, fw)]
        rad = [r0, *(float(lerp(a, b, fw)) for a, b in zip(rad[1:], ((r0 + fr) / 2, fr, (fr + fry) / 2 + 1, fry + 1.2)))]
    m = cv.limb(pts, rad)
    if fw > 0:
        oval = lambda k, dy=0.0: cv.poly(lerp(wr_p, fc, fw) + np.stack([np.cos(_A) * lerp(wr, frx, fw) * k, np.sin(_A) * lerp(wr, fry, fw) * k + dy], -1))
        m = m | oval(1.0, 1.2)
    if sew:     # o ombro desce da gola numa linha só
        m = m | cv.limb([sh, lerp(sh, sew[1], .55), sew[1]], [r0, r0 * .62, 2.2])
    n = np.array([-u[1], u[0]])
    cut = ((GX[..., 0] + .0 - cv.xy(wr_p + u * 1.2)[0]) * u[0] + (GY[..., 0] - cv.xy(wr_p + u * 1.2)[1]) * u[1]) < 0
    near_wrist = np.hypot(GX[..., 0] - cv.xy(wr_p)[0], GY[..., 0] - cv.xy(wr_p)[1]) < (wr + 3) * cv.k
    if fw < .35:
        m = m & (cut | ~near_wrist)
    big = wr / 5.6
    a1 = (el - sh) / (np.hypot(*(el - sh)) + 1e-9)
    lit = np.array([-.62, -.78])          # de onde vem a luz
    up = n if n @ lit > 0 else -n
    core = cv.limb([q + lit * r * .42 for q, r in zip(pts, rad)], [r * .86 for r in rad])      # o que sobra fora é a sombra
    lp = [lerp(sh, el, .22 if sew else 0)] + pts[1:4]
    light = cv.limb([q + lit * r * .40 for q, r in zip(lp, rad)], [r * f for r, f in zip(rad, (.22 if sew else .46, .42, .34, .20))])
    gloss = cv.limb([q + lit * r * .55 for q, r in zip(pts[1:4], rad[1:])], [r * f for r, f in zip(rad[1:], (.07, .15, .05))])
    inner = -(a1 - u) if np.hypot(*(a1 - u)) > .25 else -up      # lado de dentro da dobra
    inner = -inner / (np.hypot(*inner) + 1e-9)
    creases, soft = [], float(np.clip((10 - re) / 2, 0, 1))      # na manga ampliada do fim o braço já não está dobrado
    for k, (v, s) in enumerate(((-a1 * .55 + inner * .1, 1.0), (up * .35, .85), (u * .6 + inner * .1, .9))):
        if soft < .05:
            break
        o = el - inner * re * .95 + v * re * .5
        e = lerp(o, el + v * re * 1.25 * s + inner * re * .15, soft)
        creases.append(cv.poly([o + (-.7, -.7), o + (.7, .7), e]))
    c0, c1 = wr_p - u * 5.0 * big, wr_p - u * 4.0 * big
    band = cv.poly([c0 + n * 14 * big, c0 - n * 14 * big, wr_p + u * 6 - n * 14 * big, wr_p + u * 6 + n * 14 * big]) & near_cuff(cv, wr_p, wr)
    cuff = cv.line([c0 + n * 12 * big, c0 - n * 12 * big], .9)
    stitch = cv.line([c1 + n * 12 * big, c1 - n * 12 * big], .5)
    dark, mid = (COAT_DEEP, COAT_SH) if base == COAT else (COAT_DEEP, COAT_DEEP)
    det = [(~core, mid), (light, hi), (gloss, COAT_GLOSS if base == COAT else hi)] + [(q, dark) for q in creases] + [(band, base), (band & ~core, mid), (band & light, hi), (stitch, hi), (cuff, INK)]
    if fw >= .35:   # de frente: sem a faixa do punho; dobras saem da axila
        det = [(~core, mid), (light, hi)]
        for q, w in (((.30, 1.02), .9), ((.62, .92), .8), ((-.25, 1.08), .7)):
            o = fc + np.array([q[0] * frx, q[1] * fry])
            det.append((cv.poly([o + (-w, 0), o + (w, 0), lerp(o, el + (fr * .55, fr * .75), .62)]), dark))
    cv.shape(m, base, clip=clip, details=det)
    if sew:
        coat, _, reach = sew
        px, py = (GX[..., 0] - cv.xy(sh)[0]) / cv.k, (GY[..., 0] - cv.xy(sh)[1]) / cv.k
        L = np.hypot(*(el - sh)) + 1e-9
        t = (px * a1[0] + py * a1[1]) / L                       # posição ao longo do braço: 0 ombro, 1 cotovelo
        ex, ey = px - (el - sh)[0], py - (el - sh)[1]
        fore = (ex * u[0] + ey * u[1] > re * .5) & (np.abs(ex * n[0] + ey * n[1]) < re * 1.25) & (fw < .35)      # antebraço: continua contornado
        ring = m & ~erode(m) & erode(coat) & ~fore
        if clip is not None:
            ring &= clip
        cv.rgb[ring & (t < reach)] = COAT                       # tecido contínuo
        cv.rgb[ring & (t >= reach) & (t < reach + .45)] = COAT_DEEP     # dobra da axila
        nn = np.array([-a1[1], a1[0]])
        arc = np.linspace(-1, 1, 9)
        seam = cv.line([sh + a1 * (r0 * .30 + 2.0 * (1 - q * q)) + nn * r0 * .95 * q for q in arc], .7)
        cv.paint(seam & m & erode(m), COAT_SH, clip)     # costura da cava
    # boca da manga: elipse escura de onde a mão sai
    if fw >= .35:
        for k, dy, col in ((1.0, 0, INK), (.94, 0, LAPEL), (.80, -.7, INK), (.75, -.9, LINING)):
            cv.paint(oval(k, dy) & m, col, clip)
        if frx > 14:        # pesponto da boca, só de perto
            c = lerp(wr_p, fc, fw)
            cv.paint(cv.line(np.stack([c[0] + np.cos(_A) * frx * .885, c[1] + np.sin(_A) * fry * .885 - .3], -1), .5) & oval(.93) & ~oval(.82, -.7), EDGE, clip)
        return np.arctan2(u[1], u[0]), el, wr_p
    ang = np.linspace(0, 2 * np.pi, 20)
    mouth = cv.poly(wr_p + u * .4 + n * (wr - .4) * np.cos(ang)[:, None] + u * wr * .30 * np.sin(ang)[:, None])
    cv.paint(mouth & m, LINING, clip)
    return np.arctan2(u[1], u[0]), el, wr_p


def mitt(cv, at, ang, side=1.0):
    """Mão de trás, relaxada: palma, polegar e a divisão dos dedos. `side`: lado do polegar (1 = à frente, -1 = junto ao corpo, já de frente)."""
    f = lambda q, s=1.0: rot(np.array(q, float) * (s, 1), ang) + np.asarray(at, float)
    palm = cv.poly(f(smooth([(-3.8, -5), (3.6, -5), (4.8, 0), (4.3, 5), (2.4, 8.6), (-1.4, 8.8), (-4.0, 5.5), (-4.8, 0)])))
    shade = cv.poly(f([(-6, -6), (-2.6, -6), (-2.4, 2), (-1.2, 10), (-6, 10)]))
    cv.shape(palm, SKIN, ink=SKIN_INK, details=[(shade, SKIN_SH), (cv.line(f([(.9, 4.6), (.7, 8.8)]), .7), SKIN_INK), (cv.line(f([(-1.6, 5.0), (-1.7, 8.6)]), .7), SKIN_INK)])
    cv.shape(cv.poly(f(smooth([(2.2, -4), (5.0, -1.5), (6.0, 2.2), (4.6, 4.2), (3.0, 1.6)]), side if abs(side) > .05 else .05)), SKIN, ink=SKIN_INK)


def draw(p):
    """p: pose. Devolve RGBA (H, W, 4)."""
    cv = Canvas(p.get('zoom', 1.0), p.get('pan', (0, 0)))
    tau = p.get('tau', 0.0)
    bob, lean, tw = p.get('bob', 0.0), p.get('lean', 0.0), p.get('twist', 0.0)
    g = {k: lerp(a, b, tau) for k, (a, b) in M.items()}

    def body(q):  # sobe e desce com a bacia; inclina acima dela
        q = np.asarray(q, float)
        h = np.clip((-56 - q[..., 1]) / 50, 0, 1.3)
        return np.stack([q[..., 0] + lean * h, q[..., 1] + bob], -1)
    G = {k: body(v) for k, v in g.items()}
    for k in ('sh_n', 'out_n'):       # a gola não gira com os ombros: fica presa ao pescoço
        G[k] = G[k] + (tw, 0)
    for k in ('sh_f', 'out_f'):
        G[k] = G[k] - (tw * .6, 0)
    hem = p.get('hem', np.zeros((4, 2)))
    for i, k in enumerate(('hem_no', 'hem_ni', 'hem_fi', 'hem_fo')):
        G[k] = G[k] + hem[i]
    op = p.get('open', 0.0)
    tip0 = G['tip_f'].copy()
    if op > 0:  # aba do casaco aberta pela mão de trás
        fl = p['flap']
        G['lap_f'] = lerp(G['lap_f'], np.array(fl) + (-3, 5), op)
        G['wai_f'] = lerp(G['wai_f'], np.array(fl) + (-2, 30), op)
        G['hem_fi'] = lerp(G['hem_fi'], np.array(fl) + (0, 63), op)
        G['tip_f'] = lerp(G['tip_f'], np.array(fl) + (-2, -7), op)
        G['hem_fo'] = lerp(G['hem_fo'], np.array(fl) + (6, 59), op)
        G['arm_f'] = lerp(G['arm_f'], np.array(fl) + (5, 14), op)

    hip_n, hip_f = body(lerp((-7, -56), (-9.5, -56), tau)), body(lerp((8, -56), (9.5, -56), tau))
    s_n, s_f = G['sh_n'], G['sh_f']
    far_front = p.get('far_front', 0)

    fa = {}

    def far_arm():  # a manga fica sempre atrás do casaco; a mão passa para a frente nos gestos
        base = tuple(int(v) for v in lerp(COAT_SH, COAT, tau).round())
        hi = tuple(int(v) for v in lerp(COAT, COAT_HI, tau).round())
        fa['a'], _, _ = draw_arm(cv, s_f, p['hand_f'], p.get('side_f', -1), base, hi, r0=6.8, elbow=p.get('elbow_f'))
        if not far_front:
            mitt(cv, p['hand_f'], fa['a'] - np.pi / 2, 1 - 2 * tau)

    far_arm()
    # forro atrás das pernas
    lin = [G['lap_n'] + (0, -8), G['lap_f'] + (0, -8), G['wai_f'], G['hem_fi'] + (1, -6), (G['hem_ni'] + G['hem_fi']) / 2 + (0, -8), G['hem_ni'] + (-1, -6), G['wai_n']]
    cv.shape(cv.poly(lin), LINING)
    far_poly = [G['neck_f'], G['col_f'], G['out_f'], G['arm_f'], G['hem_fo'], (G['hem_fo'] + G['hem_fi']) / 2 + (0, 2), G['hem_fi'], G['wai_f'], G['lap_f'], (G['neck_f'] + G['lap_f']) / 2 + (0, -1)]

    far_cloth = Panel(cv, (G['out_f'], G['lap_f'] * (1, 0) + G['out_f'] * (0, 1)), (G['arm_f'] * (1, 0) + G['wai_f'] * (0, 1), G['wai_f']), (G['hem_fo'], G['hem_fi']))
    near_cloth = Panel(cv, (G['out_n'], G['lap_n'] * (1, 0) + G['out_n'] * (0, 1)), (G['arm_n'] * (1, 0) + G['wai_n'] * (0, 1) + (-1.5, 0), G['wai_n']), (G['hem_no'], G['hem_ni']))

    def far_panel(skirt_only=False, top_only=False):
        m = cv.poly(far_poly)
        clip = GY[..., 0] < cv.xy((0, -60 + bob))[1] if top_only else None
        cv.shape(m, COAT, clip=clip, details=far_cloth.details(False, extras=op <= 0 and tau > .5))
        if skirt_only:
            return
        cast = cv.poly([G['neck_f'], G['tip_f'] + (3, -4), G['tip_f'] + (1.5, 2.5), G['lap_f'] + (1.5, 3), G['lap_f']])
        cv.paint(cast & m & erode(m), COAT_DEEP, clip)
        collar(cv, G['neck_f'], G['col_f'], G['tip_f'], G['lap_f'], 1, False, tip0)

    walkish = p.get('stride', 0.0) > .02 and tau < .5
    if op <= 0:
        far_panel(True)
    draw_leg(cv, hip_f, p['foot_f'], tau, False)
    draw_leg(cv, hip_n, p['foot_n'], tau, True)
    # camiseta e cinto
    sh = [G['neck_n'] + (0, 4), G['neck_f'] + (0, 4), G['lap_f'] + (3 * (1 - op), 0) if op < .5 else body((14, -73)), body((14, -58)), body((-11, -58)), G['lap_n'] + (-4, 0)]
    cv.shape(cv.poly(sh), SHIRT, details=[(cv.poly([body((2, -98)), body((9, -98)), body((8, -80)), body((3, -84))]), SHIRT_HI), (cv.line([body((-4, -72)), body((6, -76))], 1), INK)])
    cv.shape(cv.poly([body((-11, -64)), body((14, -64)), body((14, -58)), body((-11, -58))]), BELT)
    bx = lerp(3.5, .5, tau)
    cv.paint(cv.poly([body((bx - 3.4, -62.8)), body((bx + 3.4, -62.8)), body((bx + 3.4, -59)), body((bx - 3.4, -59))]), BUCKLE)

    # frente do casaco, lado de perto
    near_poly = [G['neck_n'], G['col_n'], G['out_n'], G['arm_n'], (G['arm_n'] + G['hem_no']) / 2 + (-1, 0), G['hem_no'], (G['hem_no'] * .45 + G['hem_ni'] * .55) + (0, 3), G['hem_ni'], (G['wai_n'] + G['hem_ni']) / 2 + (1, 0), G['wai_n'], G['lap_n'], (G['neck_n'] + G['lap_n']) / 2 + (0, -1)]
    m = coat_n = cv.poly(near_poly)
    cv.shape(m, COAT, details=near_cloth.details(True))
    cast = cv.poly([G['neck_n'], G['tip_n'] + (-3, -4), G['tip_n'] + (-1.5, 2.5), G['lap_n'] + (-1.5, 3), G['lap_n']])
    cv.paint(cast & erode(m), COAT_DEEP)
    collar(cv, G['neck_n'], G['col_n'], G['tip_n'], G['lap_n'], -1, True)

    big = p.get('pill', 0.0)      # escala da mão com a pílula (0 = sem pílula)
    gun = p.get('gun', 0)

    def near_arm():
        hn = np.asarray(p['hand_n'], float)
        wr = 5.6 if not big else max(5.6, 5.6 * (big / .24) ** .95)
        gap = (p.get('gap') or 5.5) if not big else max(6.0, 45 * big)
        fw, ap = p.get('front', (0.0, 0.0))      # peso da pose de frente; quanto a câmera já se aproximou
        front = (fw, body(lerp((-32, -73), (-28, -73), ap)), float(lerp(8.0, 13.0, ap)), hn + np.array([-9.0, 42.0]) * big, 35.0 * big, 27.0 * big) if fw > 0 else None
        a, el, wp = draw_arm(cv, s_n, hn, p.get('side_n', 1), wr=wr, wrist_gap=gap, r0=8.4, re=7.0 + max(0, big - .26) * 13, elbow=p.get('elbow_n'), clip=ic,
                             sew=(coat_n, G['col_n'] + (1.5, 2.2), lerp(.55, .95, tau)), front=front)
        free = np.ones((H, W), bool) if hm is None else ~binary_dilation(hm, DISK)
        collar(cv, G['neck_n'], G['col_n'], G['tip_n'], G['lap_n'], -1, True, top_clip=free)      # a gola fica por cima do ombro
        if big:
            pill_hand(cv, hn, big * 1.14, p.get('pill_rot', 0.0), clip=ic)
        elif gun:
            gun_hand(cv, hn, p.get('gun_rot', 0.0), clip=ic)
        else:
            fist(cv, hn, a - np.pi / 2, clip=ic)

    inside = p.get('inside', 0)
    ic = hm = None
    if inside:  # mão dentro do casaco: o que passa da aba fica escondido atrás dela
        ic = cv.poly([(-60, -170), (G['out_f'][0] - 2, -170), G['out_f'] + (-2, 0), G['arm_f'] + (-2, 0), G['hem_fo'] + (-2, 0), (-60, G['hem_fo'][1])])
    if inside:
        near_arm()
    far_panel(top_only=op <= 0 and not (inside and gun))
    # pescoço e cabeça
    ho = np.asarray(p.get('head', (0, 0)), float) + (lean, bob)
    ho = cv.snap(np.array([0., -101.]) + ho) - (0, -101)      # cabeça e pescoço andam juntos, no mesmo pixel
    nk = lerp(1, 0, tau)
    cv.shape(cv.poly([(ho[0] + nk - 9, -112 + ho[1]), (ho[0] + nk + 9, -112 + ho[1]), (ho[0] + nk + 9, -101 + ho[1]), (ho[0] + nk + 1, -98 + ho[1]), (ho[0] + nk - 8, -101 + ho[1])]), SKIN_SH, ink=SKIN_INK)
    hm, lens, box = head(cv, ho, tau, p.get('head_rot', 0.0))
    gl = p.get('glint', -1)
    if gl >= 0:  # brilho correndo pela lente
        c = cv.xy(box)
        x0, x1, y0 = c[0, 0], c[1, 0], c[0, 1]
        band = np.abs((GX[..., 0] - x0) + (GY[..., 0] - y0) * .8 - gl * (x1 - x0 + 14 * U) + 4 * U) < 1.6 * U * p.get('zoom', 1)
        cv.rgb[lens & band] = (225, 240, 250)
    if far_front:
        fist(cv, p['hand_f'], fa['a'] - np.pi / 2, flip=True)
    if not inside:
        near_arm()
    # gola por trás do pescoço: preenche só o vão vazio entre ele e a gola, sem tocar no que já está desenhado
    back = cv.poly([G['neck_n'] + (-3, -7), G['neck_f'] + (3, -7), G['neck_f'] + (3, 6), G['neck_n'] + (-3, 6)])
    solid = cv.a > 0
    under = np.maximum.accumulate(solid, 0)                                      # tem cabeça acima
    between = np.maximum.accumulate(solid, 1) & np.maximum.accumulate(solid[:, ::-1], 1)[:, ::-1]     # e desenho dos dois lados
    gap = back & ~solid & under & between
    cv.rgb[gap] = COAT_SH
    cv.a[gap] = 1
    out = np.zeros((H, W, 4), np.uint8)
    out[..., :3] = cv.rgb
    out[..., 3] = cv.a * 255
    return out


REST = dict(foot_n=(-19, -8, 0, .35), foot_f=(9, -8, 0, .95), hand_n=(-28, -53), hand_f=(27, -54), side_n=1, side_f=-1)
FRONT = dict(foot_n=(-17, -8, 0, -.5), foot_f=(17, -8, 0, .5), hand_n=(-38, -92), hand_f=(33, -53), side_n=-1, side_f=-1, tau=1.0, pill=.24)

if __name__ == '__main__':
    import sys
    from PIL import Image
    ps = [REST, dict(REST, gun=1, hand_n=(26, -80), side_n=1), dict(REST, open=1, flap=(33, -82), far_front=1, hand_f=(33, -84), side_f=1, gun=1, gun_rot=1.4), dict(FRONT, tau=.5), FRONT,
          dict(FRONT, zoom=1.72, pill=.58, hand_n=(-28, -107), elbow_n=((-33, -66), 1), pan=(6, 72))]
    s = Image.new('RGBA', (W * 3, H * 2), (120, 130, 150, 255))
    for i, q in enumerate(ps):
        s.alpha_composite(Image.fromarray(draw(q)), (i % 3 * W, i // 3 * H))
    s.resize((s.width * 4, s.height * 4), 0).convert('RGB').save(sys.argv[1])
