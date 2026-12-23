"""Boneco articulado: recebe uma pose (dicionário de números) e desenha o quadro."""
import numpy as np
from raster import *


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


def draw_arm(cv, sh, hand, side, base=COAT, hi=COAT_HI, wr=5.6, l=(L1, L2), clip=None, r0=8.0, wrist_gap=5.5, elbow=None, re=7.0):
    """Manga com punho. `hand` = centro da mão. Devolve o ângulo do antebraço."""
    sh, hand = np.asarray(sh, float), np.asarray(hand, float)
    el = ik(sh, hand, l[0], l[1] + wrist_gap, side)
    if elbow is not None:
        el = lerp(el, elbow[0], elbow[1])
    d = hand - el
    u = d / (np.hypot(*d) + 1e-9)
    wr_p = hand - u * wrist_gap
    pts = [sh, lerp(sh, el, .5), el, lerp(el, wr_p, .5), wr_p]
    rad = [r0, max(7.6, re * .95), re, (re + wr) / 2 + .4, wr + .5]
    m = cv.limb(pts, rad)
    n = np.array([-u[1], u[0]])
    cut = ((GX[..., 0] + .0 - cv.xy(wr_p + u * 1.2)[0]) * u[0] + (GY[..., 0] - cv.xy(wr_p + u * 1.2)[1]) * u[1]) < 0
    near_wrist = np.hypot(GX[..., 0] - cv.xy(wr_p)[0], GY[..., 0] - cv.xy(wr_p)[1]) < (wr + 3) * cv.k
    m = m & (cut | ~near_wrist)
    light = cv.limb([p + np.array([-1.8, -1.6]) for p in pts[:4]], [3.6, 3.2, 2.6, 1.6])
    c0 = wr_p - u * 5.5
    cuff = cv.line([c0 + n * 10, c0 - n * 10], 1)
    fold = cv.line([el + u * 1 + n * 5 * side, el + u * 3 - n * 1 * side], 1)
    cv.shape(m, base, clip=clip, details=[(light, hi), (fold, COAT_SH), (cuff, INK)])
    return np.arctan2(u[1], u[0]), el, wr_p


def mitt(cv, at, ang, side=1.0):
    """Mão de trás, relaxada: palma, polegar e a divisão dos dedos. `side`: lado do polegar (1 = à frente, -1 = junto ao corpo, já de frente)."""
    f = lambda q: rot(np.array(q, float) * (side if abs(side) > .05 else .05, 1), ang) + np.asarray(at, float)
    palm = cv.poly(f(smooth([(-3.8, -5), (3.6, -5), (4.8, 0), (4.3, 5), (2.4, 8.6), (-1.4, 8.8), (-4.0, 5.5), (-4.8, 0)])))
    shade = cv.poly(f([(-6, -6), (-2.6, -6), (-2.4, 2), (-1.2, 10), (-6, 10)]))
    cv.shape(palm, SKIN, ink=SKIN_INK, details=[(shade, SKIN_SH), (cv.line(f([(.9, 4.6), (.7, 8.8)]), .7), SKIN_INK), (cv.line(f([(-1.6, 5.0), (-1.7, 8.6)]), .7), SKIN_INK)])
    cv.shape(cv.poly(f(smooth([(2.2, -4), (5.0, -1.5), (6.0, 2.2), (4.6, 4.2), (3.0, 1.6)]))), SKIN, ink=SKIN_INK)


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
    for k in ('sh_n', 'out_n', 'col_n'):
        G[k] = G[k] + (tw, 0)
    for k in ('sh_f', 'out_f', 'col_f'):
        G[k] = G[k] - (tw * .6, 0)
    hem = p.get('hem', np.zeros((4, 2)))
    for i, k in enumerate(('hem_no', 'hem_ni', 'hem_fi', 'hem_fo')):
        G[k] = G[k] + hem[i]
    op = p.get('open', 0.0)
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

    def far_panel(skirt_only=False, top_only=False):
        m = cv.poly(far_poly)
        clip = GY[..., 0] < cv.xy((0, -60 + bob))[1] if top_only else None
        edge = cv.line([G['lap_f'] + (1.3, 0), G['wai_f'] + (1.3, 0), G['hem_fi'] + (1.0, -2)], 1)
        shade = cv.poly([G['arm_f'] + (-3, 0), G['arm_f'] + (3, 0), G['hem_fo'] + (3, 3), G['hem_fo'] + (-4, 3)])
        cv.shape(m, COAT, clip=clip, details=[(shade, COAT_SH), (edge, EDGE)])
        if skirt_only:
            return
        lap = [G['neck_f'] + (0, 1), G['col_f'] + (1, 0), G['tip_f'] + (0, -5), G['tip_f'] + (-5, -2), G['tip_f'] + (0, 1), G['lap_f']]
        cv.shape(cv.poly(lap), COAT_HI)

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
    fold = cv.line([G['wai_n'] + (-7, 6), (G['hem_no'] + G['hem_ni']) / 2 + (1, -6)], 1)
    shade = cv.poly([G['arm_n'] + (-4, 0), G['arm_n'] + (4, 0), G['hem_no'] * .72 + G['hem_ni'] * .28 + (0, 4), G['hem_no'] + (-5, 4)])
    edge = cv.line([G['lap_n'] + (-1.3, 0), G['wai_n'] + (-1.3, 0), (G['wai_n'] + G['hem_ni']) / 2 + (-.3, 0), G['hem_ni'] + (-1.2, -2)], 1)
    cv.shape(cv.poly(near_poly), COAT, details=[(shade, COAT_SH), (fold, COAT_SH), (edge, EDGE)])
    lap = [G['neck_n'] + (0, 1), G['col_n'] + (-1, 0), G['tip_n'] + (0, -5), G['tip_n'] + (6, -2), G['tip_n'] + (1, 1), G['lap_n']]
    cv.shape(cv.poly(lap), COAT_HI)

    big = p.get('pill', 0.0)      # escala da mão com a pílula (0 = sem pílula)
    gun = p.get('gun', 0)

    def near_arm():
        hn = np.asarray(p['hand_n'], float)
        wr = 5.6 if not big else max(5.6, 5.6 * (big / .24) ** .95)
        gap = (p.get('gap') or 5.5) if not big else max(6.0, 45 * big)
        a, el, wp = draw_arm(cv, s_n, hn, p.get('side_n', 1), wr=wr, wrist_gap=gap, r0=8.4, re=7.0 + max(0, big - .26) * 13, elbow=p.get('elbow_n'), clip=ic)
        if big:
            place(cv, HAND, (49.4, 102), hn, big * 1.14, p.get('pill_rot', 0.0), SKIN_INK, clip=ic)
        elif gun:
            place(cv, GUN, (124, 105), hn, 1.0, p.get('gun_rot', 0.0), INK, clip=ic)
        else:
            place(cv, FIST, (57.5, 128), hn, 1.0, a - np.pi / 2, SKIN_INK, clip=ic)

    inside = p.get('inside', 0)
    ic = None
    if inside:  # mão dentro do casaco: o que passa da aba fica escondido atrás dela
        ic = cv.poly([(-60, -170), (G['out_f'][0] - 2, -170), G['out_f'] + (-2, 0), G['arm_f'] + (-2, 0), G['hem_fo'] + (-2, 0), (-60, G['hem_fo'][1])])
    if inside:
        near_arm()
    far_panel(top_only=op <= 0 and not (inside and gun))
    # pescoço e cabeça
    ho = np.asarray(p.get('head', (0, 0)), float) + (lean, bob)
    nk = lerp(1, 0, tau)
    cv.shape(cv.poly([(ho[0] + nk - 9, -112 + bob), (ho[0] + nk + 9, -112 + bob), (nk + lean + 9, -101 + bob), (nk + lean + 1, -98 + bob), (nk + lean - 8, -101 + bob)]), SKIN_SH, ink=SKIN_INK)
    hm = head(cv, ho, tau, p.get('head_rot', 0.0))
    gl = p.get('glint', -1)
    if gl >= 0:  # brilho correndo pela lente
        dark = hm & (cv.rgb.max(-1) < 75)
        L = lerp(WQ, WF, tau)
        c = cv.xy(L[5:10] + ho)
        x0, x1, y0, y1 = c[:, 0].min(), c[:, 0].max(), c[:, 1].min(), c[:, 1].max()
        band = np.abs((GX[..., 0] - x0) + (GY[..., 0] - y0) * .8 - gl * (x1 - x0 + 14 * U) + 4 * U) < 1.6 * U * p.get('zoom', 1)
        cv.rgb[dark & band & (GY[..., 0] > y0) & (GY[..., 0] < y1) & (GX[..., 0] > x0 + 2) & (GX[..., 0] < x1 - 1)] = (225, 240, 250)
    if far_front:
        place(cv, FIST, (57.5, 128), p['hand_f'], 1.0, fa['a'] - np.pi / 2, SKIN_INK, flip=True)
    if not inside:
        near_arm()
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
