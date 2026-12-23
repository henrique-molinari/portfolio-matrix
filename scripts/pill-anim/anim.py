"""A cena inteira: tempo, passos, gestos, casaco com inércia, portal. Gera a planilha, o roteiro e o vídeo de conferência."""
import json
import sys
from pathlib import Path
import numpy as np
from scipy.interpolate import PchipInterpolator
from PIL import Image
from rig import *

FPS = 60
T = 0.9                 # duração de um ciclo de caminhada (dois passos)
L = 76.0                # avanço por ciclo: 76 px de arte = 57 px nativos exatos (o pé não escorrega)
V = L / T
SWING, HALF = .36, .45  # tempo do pé no ar; intervalo entre passos
CYC = int(T * FPS)


def ease(t, a, b):
    s = np.clip((t - a) / (b - a), 0, 1)
    return s * s * s * (s * (6 * s - 15) + 10)


def track(*keys):
    """Curva suave que passa pelas chaves (t, valor) e para nelas quando o valor se repete."""
    ts = [k[0] for k in keys]
    vs = np.array([np.atleast_1d(k[1]) for k in keys], float)
    f = PchipInterpolator(ts, vs, axis=0)
    one = vs.shape[1] == 1
    return lambda t: (lambda v: float(v[0]) if one else v)(f(np.clip(t, ts[0], ts[-1])))


# ---------------------------------------------------------------- roteiro (segundos)
P_OPEN = .62
A0, A1 = .50, 2.02      # sai do portal andando
P_CLOSE = (2.0, 2.55)
G = 2.10                # guarda a arma
O = 3.72                # ajeita os óculos
B0 = 4.55               # começa a caminhada
STEADY = 2              # ciclos em regime antes do gesto da pílula (o último é o que se repete)
R = B0 + .5 + STEADY * T        # começa a tirar a pílula
B1 = R + 1.35                   # começa a parar
S = B1 + .30                    # vira de frente
C = S + .85                     # aproximação da câmera
END = C + 1.62
LOOP0 = int(round((B0 + .4 + (STEADY - 1) * T) * FPS))

_t = np.arange(0, END + 1.2, 1 / 960)
_v = V * (np.where(_t < A1 - .1, 1 - ease(_t, A1 - .5, A1), 1 - ease(_t, A1 - .5, A1)) * (_t > A0) + ease(_t, B0, B0 + .4) * (1 - ease(_t, B1, B1 + .5)))
_x = np.cumsum(_v) / 960
_x += -58 - _x[0]
X = lambda t: np.interp(t, _t, _x)
SP = lambda t: np.interp(t, _t, _v / V)

REST_N, REST_F = -17.0, 10.0
WALK_N, WALK_F = -9.0, 5.0
FR_N, FR_F = -17.0, 17.0


def plan(t0, t_end, first, pos, rest):
    """Lista de passos (sai, pousa, de, para) por pé. Cada pé pousa onde o quadril vai passar no meio do apoio."""
    steps = {'n': [], 'f': []}
    t, k = t0, first
    while t < t_end:
        land = t + SWING
        mid = land + .27
        s = SP(mid)
        w = WALK_N if k == 'n' else WALK_F
        to = X(mid) + w * s + rest[k] * (1 - s)
        if abs(to - pos[k]) > .8:
            steps[k].append((t, land, pos[k], to))
            pos[k] = to
        t += HALF
        k = 'f' if k == 'n' else 'n'
    return steps


p0 = {'n': X(A0) + WALK_N - 14, 'f': X(A0) + WALK_F + 18}
S1 = plan(A0, B0 - .2, 'n', p0, {'n': REST_N, 'f': REST_F})
S2 = plan(B0 + .02, C, 'n', p0, {'n': FR_N, 'f': FR_F})
STEPS = {k: S1[k] + S2[k] for k in 'nf'}


def rolled(x, ang):
    """Tornozelo com o pé apoiado no calcanhar (ang < 0) ou na ponta (ang > 0)."""
    piv = np.array([9.0, 8.0]) if ang > 0 else np.array([-6.0, 8.0])
    return np.array([x, -8.0]) + piv - rot(piv, ang)


def foot(k, t):
    """(x mundo, y, ângulo, 'yaw')"""
    st = STEPS[k]
    prev = [s for s in st if s[1] <= t]
    cur = [s for s in st if s[0] <= t < s[1]]
    nxt = [s for s in st if s[0] > t]
    UP, DOWN = -.30, .66

    def amt(s):
        return min(1.0, abs(s[3] - s[2]) / 60)
    if cur:
        s = cur[0]
        u = (t - s[0]) / (s[1] - s[0])
        a0, a1 = DOWN * amt(s), UP * amt(s)
        p, q = rolled(s[2], a0), rolled(s[3], a1)
        e = u * u * (3 - 2 * u) * .72 + u * .28
        ang = a0 + (a1 - a0) * ease(u, .12, .86)
        y = p[1] + (q[1] - p[1]) * e - (4.0 + 4.5 * amt(s)) * np.sin(np.pi * u) ** 1.25
        return p[0] + (q[0] - p[0]) * e, y, ang
    x = prev[-1][3] if prev else (st[0][2] if st else 0)
    ang = 0.0
    if prev:
        ang = UP * amt(prev[-1]) * (1 - ease(t, prev[-1][1], prev[-1][1] + .11))
    if nxt:
        ang += DOWN * amt(nxt[0]) * ease(t, nxt[0][0] - .27, nxt[0][0] + .06) / ease(0, -.27, .06)
    q = rolled(x, ang)
    return q[0], q[1], ang


def gait(t):
    """Fase da passada: 0 no pouso do pé de trás (longe), .5 no do pé de perto."""
    st = S1 if t < B0 else S2       # troca de referência só quando ele está parado
    l, k = min((q[0][1], k) for k, q in st.items())
    return ((t - l) / T + (0 if k == 'f' else .5)) % 1


# ---------------------------------------------------------------- gestos (relativos ao corpo)
AIM = (25, -80)
hand_n = track((0, AIM), (G, AIM), (G + .32, (15, -76)), (G + .62, (18, -80)), (G + .92, (17, -71)), (G + 1.12, (16, -70)), (G + 1.42, (2, -68)), (G + 1.78, (-28, -53)), (R, (-28, -53)))
gun_rot = track((0, -.02), (G, -.02), (G + .34, -.16), (G + .66, .95), (G + .95, 1.42), (9, 1.42))
hand_f = track((G - .18, (27, -54)), (G + .14, (21, -83)), (G + .22, (21, -84)), (G + .56, (36, -86)), (G + .95, (36, -85)), (G + 1.22, (20, -83)), (G + 1.36, (20, -82)),
               (O + .02, (31, -92)), (O + .28, (24, -123)), (O + .40, (22.5, -124)), (O + .62, (22.5, -125.5)), (O + .74, (25, -122)), (O + 1.12, (28, -54)))
wg_f = lambda t: ease(t, G - .2, G) * (1 - ease(t, O + .72, O + 1.2))      # peso do gesto sobre o balanço da caminhada
wg_n = lambda t: 1 - ease(t, G + 1.35, G + 1.8)
opened = lambda t: ease(t, G + .2, G + .58) * (1 - ease(t, G + .93, G + 1.24))

IN = (17, -78)
pill_n = track((R, (-10, -62)), (R + .30, (13, -80)), (R + .42, IN), (R + .60, IN), (R + .88, (22, -88)), (R + 1.05, (24, -92)), (S - .02, (23, -91)), (S + .26, (-8, -70)), (S + .46, (-41, -70)), (S + .74, (-39, -92)), (C, (-39, -93)), (C + .85, (-28, -107)), (END + 2, (-28, -107)))
elbow_n = track((S + .1, (-34, -82)), (S + .34, (-36, -79)), (S + .60, (-34, -71)), (C, (-33, -70)), (C + .6, (-35, -66)), (END + 2, (-35, -66)))
wp = lambda t: ease(t, R - .05, R + .28)
PILL_OUT = R + .52
zoom = lambda t: np.exp(np.log(1.72) * ease(t, C - .06, C + .98))
pill_s = track((0, .20), (R + .6, .20), (S, .22), (S + .5, .25), (C - .06, .25), (C + .4, .39), (C + .92, .56), (END + 2, .56))

GLOW = np.array([(214, 255, 170), (120, 240, 90), (62, 190, 60), (30, 120, 48)])


def portal_r(t):
    """Abertura do portal (0 a 1, com uma passadinha do ponto ao abrir)."""
    if t < P_OPEN:
        u = np.clip(t / P_OPEN, 0, 1)
        return 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2 if u > 0 else 0
    u = np.clip((t - P_CLOSE[0]) / (P_CLOSE[1] - P_CLOSE[0]), 0, 1)
    return max(0.0, 1 + .9 * u * u * (1 - u) * 1.2 - u ** 2.4)


def simulate():
    """Percorre o tempo resolvendo a inércia do casaco e devolve a pose de cada quadro."""
    n = int(round(END * FPS)) + 1
    sub = 8
    h = np.zeros((4, 1)); hv = np.zeros((4, 1))
    hx, hvx = np.zeros(4), np.zeros(4)
    lag = lagv = 0.0
    out = []
    for i in range(n):
        for j in range(sub):
            t = max(0, i + (j + 1 - sub) / sub) / FPS
            sp = SP(t); x = X(t); g = gait(t)
            fn, ff = foot('n', t)[0] - x, foot('f', t)[0] - x
            tau = ease(t, S, S + .55)
            rn, rf = WALK_N, WALK_F
            turn = np.sin(np.pi * np.clip((t - S) / .6, 0, 1))
            cn = (fn - rn) * sp; cf = (ff - rf) * sp
            tgt = np.array([-6 * sp + .20 * cn - 7 * turn, -7 * sp + .34 * cn - 4 * turn, -9 * sp + .24 * cf + 4 * turn, -7 * sp + .16 * cf + 8 * turn])
            dt = 1 / FPS / sub
            w, z = 12.5, .50
            hvx += (w * w * (tgt - hx) - 2 * z * w * hvx) * dt
            hx += hvx * dt
        t = i / FPS
        sp, x, g = SP(t), X(t), gait(t)
        tau = ease(t, S, S + .55)
        # sobe e desce: mais baixo logo após o pouso, mais alto na passagem
        bob = sp * (1.0 + 1.5 * np.cos(4 * np.pi * (g - .05))) + (1 - sp) * (.3 + .3 * np.sin(2 * np.pi * t / 2.4))
        bob += 1.6 * np.sin(np.pi * np.clip((t - B1 - .35) / .45, 0, 1)) + 1.0 * np.sin(np.pi * np.clip((t - B0 + .18) / .36, 0, 1))
        lean = 2.2 * sp - 1.6 * np.sin(np.pi * np.clip((t - A1 + .25) / .5, 0, 1)) - 1.8 * np.sin(np.pi * np.clip((t - B1 - .2) / .5, 0, 1))
        sw = np.cos(2 * np.pi * (g + .02)) * sp    # >0: braço de perto à frente
        tw = 2.0 * sw * (1 - tau)

        def hang(sh, base, amp, fwd):
            a = np.radians(base + amp * fwd)
            r = 44.0 - 3.4 * max(0, fwd)
            return np.asarray(sh) + r * np.array([np.sin(a), np.cos(a)])
        nb = hang((-20 + tw + lean * .8, -95 + bob), -11 + 8 * sp, 24, sw)
        fb = hang((lerp(19, 21, tau) - tw * .6 + lean * .8, -95 + bob), 11 - 5 * sp + 4 * tau, 24, -sw)
        off = np.array([lean * .8, bob])
        up = hand_n(t) + off + (0, .8 * np.sin(4 * np.pi * g) * sp)
        hn = lerp(nb, up, wg_n(t))
        hn = lerp(hn, pill_n(t) + off, wp(t))
        hf = lerp(fb, hand_f(t) + off, wg_f(t))
        big = pill_s(t) if t >= PILL_OUT else 0.0
        fN, fF = foot('n', t), foot('f', t)
        yawn = lerp(.55, -.55, ease(t, S + .02, S + .45)); yawf = lerp(1, .55, tau)
        zz = zoom(t)
        zp = (zz - 1) / .72
        rx = x * Z
        root = int(round(rx))
        side_n = 1.0
        pose = dict(foot_n=(fN[0] - x, fN[1], fN[2], float(yawn)), foot_f=(fF[0] - x, fF[1], fF[2], float(yawf)), hand_n=hn, hand_f=hf, side_n=float(side_n),
                    side_f=float(lerp(lerp(-1, 1, min(1, sp + wg_f(t))), -1, tau)), bob=bob, lean=lean, twist=tw, tau=float(tau), stride=sp,
                    hem=np.stack([hx, -.10 * np.abs(hx) + np.array([0, .1, .1, 0]) * hx], -1), open=float(opened(t)), flap=hand_f(t) + off,
                    far_front=int(G - .16 < t < O + 1.0), gun=int(t < G + 1.25), gun_rot=gun_rot(t) + .04 * np.sin(4 * np.pi * g) * sp,
                    inside=int(G + .5 < t < G + 1.42 or R + .30 < t < R + .80), pill=big, pill_rot=float(track((0, .25), (R + 1, .12), (S + .3, .5), (S + .74, 0), (99, 0))(t)),
                    head=(1.0 * sp + .6 * np.sin(4 * np.pi * (g - .16)) * sp, .5 * np.sin(4 * np.pi * (g - .1)) * sp + 1.2 * np.sin(np.pi * np.clip((t - G - .35) / 1.0, 0, 1))),
                    head_rot=float(.055 * np.sin(np.pi * np.clip((t - G - .3) / 1.05, 0, 1)) - .05 * np.sin(np.pi * np.clip((t - O - .2) / .6, 0, 1)) + .015 * sw),
                    zoom=float(zz), pan=(rx - root + 6 * zp, 72 * zp), elbow_n=(elbow_n(t) + off, float(ease(t, S + .10, S + .34))),
                    elbow_f=((33 + lean * .8, -76 + bob), float(ease(t, G - .1, G + .3) * (1 - ease(t, G + 1.2, O + .15)))))
        for a, d in ((O + .56, .42), (C + 1.0, .5)):
            if a <= t <= a + d:
                pose['glint'] = (t - a) / d
        out.append((t, root, pose))
    return out


# ---------------------------------------------------------------- pós: portal, sombra, luz
PW, PH = 76, 146
PCX, PCY = 38, 75       # centro do portal na célula dele; a célula tem o mesmo chão
PRX, PRY = 25.0, 60.0


def portal(t):
    """Redemoinho verde em tons chapados, com borda viva e respingos."""
    k = portal_r(t)
    im = np.zeros((PH, PW, 4), np.uint8)
    if k <= .02:
        return im
    y, x = np.mgrid[:PH, :PW]
    kx = k * (1 if t < P_CLOSE[0] else max(.12, k))
    u, v = (x + .5 - PCX) / (PRX * max(kx, .05)), (y + .5 - PCY) / (PRY * max(k, .05))
    r, th = np.hypot(u, v), np.arctan2(v, u)
    edge = 1 + .028 * np.sin(5 * th + 5 * t) + .022 * np.sin(8 * th - 6 * t) + .012 * np.sin(13 * th + 8 * t)
    q = r / edge
    arm = 2 * th + 7.2 * np.log(q + .16) + 6.5 * t                      # dois braços de espiral
    s = 1.05 * np.sin(arm) + .38 * np.sin(2 * arm + 1.1 * np.sin(3 * th - 2 * t)) + .30 * np.sin(5 * th + 11 * q - 3 * t)
    pal = [(24, 96, 44), (38, 140, 52), (72, 198, 66), (132, 240, 92), (214, 255, 176)]
    lvl = np.digitize(s + .5 * (q > .86) + .25 * (q < .16), [-.80, .02, .78, 1.40])
    inside = q <= 1
    for i, c in enumerate(pal):
        im[inside & (lvl == i)] = (*c, 255)
    im[inside & (q > .93)] = (*pal[3], 255)
    im[(q > 1) & (q <= 1 + 1.6 / (PRX * max(kx, .05)))] = (*pal[1], 255)
    # respingos girando em volta
    for n in range(9):
        a = n * 2 * np.pi / 9 + 1.4 * t + .5 * np.sin(3 * t + n * 2)
        if abs(np.cos(a)) < .42:  # em cima e embaixo sairiam do quadro
            continue
        d = 1.17 + .09 * np.sin(4.2 * t + n * 1.7) + .5 * (1 - min(k, 1))
        da = np.abs((th - a + np.pi) % (2 * np.pi) - np.pi)
        m = (np.abs(r - d) < .045 + .02 * np.sin(n * 5)) & (da < (.13 + .07 * np.sin(n * 3 + 2 * t)) * min(1, (abs(np.cos(a)) - .42) * 5))
        im[m & (r > 1.08)] = (*pal[3 if n % 2 else 2], 255)
    # luz no chão
    gl = (((x + .5 - PCX) / (30 * k)) ** 2 + ((y + .5 - (GROUND + .5)) / 3.4) ** 2 < 1) & (im[..., 3] == 0)
    im[gl] = (90, 230, 90, 70)
    return im


def finish(im, t, root, pose):
    """Recorte na boca do portal, luz verde e sombra no chão."""
    a = im[..., 3] > 0
    wx = np.arange(W)[None, :] - CX + root + .5
    yy = (np.arange(H)[:, None] + .5 - PCY) / PRY
    k = portal_r(t)
    if t < P_CLOSE[1] and root < 60:
        mouth = -3 + 7 * np.sqrt(np.clip(1 - yy ** 2, 0, 1))        # a superfície do portal
        d = wx - mouth
        a = a & (d > 0)
        lab, n = label(a)
        if n > 1:  # nada de pontinhos soltos na boca do portal
            a = a & (np.bincount(lab.ravel())[lab] > 14)
        im[(d > 0) & (d < 1.5) & a] = (*GLOW[0], 255)
        im[(d >= 1.5) & (d < 3) & a] = (*GLOW[1], 255)
        # luz de contorno: só a borda voltada para o portal
        left = a & (d >= 3)
        for q in range(1, 22):
            left &= ~np.roll(a, q, 1)
        lit = np.clip(k * (1 - (d - 3) / 62), 0, 1)
        im[left & (lit > .62)] = (*GLOW[1], 255)
        im[left & (lit > .28) & (lit <= .62)] = (*GLOW[2], 255)
        im[left & (lit > .05) & (lit <= .28)] = (*GLOW[3], 255)
    im[..., 3] = np.where(a, 255, 0)
    im[~a] = 0
    # sombra
    f1, f2 = pose['foot_n'], pose['foot_f']
    x0, x1 = min(f1[0], f2[0]) - 9, max(f1[0], f2[0]) + 17
    zz = pose['zoom']
    c, rr = ((x0 + x1) / 2) * Z * zz + CX + pose['pan'][0], (x1 - x0) / 2 * Z * zz + 3
    gy = GROUND + pose['pan'][1]
    sh = ((np.arange(W)[None, :] + .5 - c) / rr) ** 2 + ((np.arange(H)[:, None] + .5 - gy) / 3.2) ** 2 < 1
    if t < P_CLOSE[1] and root < 60:
        sh = sh & (wx > 2)
    im[sh & ~a] = (0, 0, 0, 84)
    return im


def build(sel=None):
    from concurrent.futures import ProcessPoolExecutor
    ps = simulate()
    if sel is not None:
        ps = [ps[i] for i in sel]
    with ProcessPoolExecutor() as ex:
        ims = list(ex.map(_one, ps, chunksize=8))
    return ps, ims


def _one(a):
    t, root, pose = a
    return finish(draw(pose), t, root, pose)


SW, SH = 400, H


def scene(t, root, im, dx=40, bg=(13, 18, 32, 255), w=SW):
    """Quadro completo (portal + chão + personagem) para o vídeo e para conferência."""
    s = Image.new('RGBA', (w, SH), bg)
    s.paste((40, 52, 80, 255), (0, GROUND, w, GROUND + 1))
    s.alpha_composite(Image.fromarray(portal(t)), (dx + 0, 0)) if portal_r(t) > .02 else None
    x = dx + PCX + root - CX
    s.alpha_composite(Image.fromarray(im), (max(0, x), 0), (max(0, -x), 0))
    return s


if __name__ == '__main__':
    out = Path(sys.argv[2])
    print('marcos', {k: round(v * FPS) for k, v in dict(G=G, O=O, B0=B0, R=R, B1=B1, S=S, C=C, END=END).items()}, 'LOOP0', LOOP0)
    if sys.argv[1] == 'sheet':  # folha de contato: início fim passo
        a, b, st = map(int, sys.argv[3:6])
        ps, ims = build(list(range(a, b, st)))
        cols, cw = 7, 136
        s = Image.new('RGBA', (cols * cw, -(-len(ims) // cols) * SH), (120, 130, 150, 255))
        for i, (q, im) in enumerate(zip(ps, ims)):
            f = scene(q[0], q[1], im, dx=40, bg=(120, 130, 150, 255), w=900)
            x0 = max(0, 40 + PCX + q[1] - 68)
            s.paste(f.crop((x0, 0, x0 + cw, SH)), (i % cols * cw, i // cols * SH))
        s.resize((s.width * 2, s.height * 2), 0).convert('RGB').save(out)
    if sys.argv[1] == 'video':
        import subprocess
        ps, ims = build()
        k = 3
        ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{SW*k}x{SH*k}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p', str(out)], stdin=subprocess.PIPE)
        for (t, root, _), im in zip(ps, ims):
            ff.stdin.write(scene(t, root, im, dx=2).resize((SW * k, SH * k), 0).convert('RGB').tobytes())
        ff.stdin.close(); ff.wait()
        print('px nativos percorridos', ps[-1][1] - ps[0][1], 'quadros', len(ps))
