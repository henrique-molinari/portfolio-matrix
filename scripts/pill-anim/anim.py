"""A cena inteira: tempo, passos, gestos, casaco com inércia, portal. Gera a planilha, o roteiro e o vídeo de conferência."""
import json
import sys
from pathlib import Path
import numpy as np
from scipy.interpolate import PchipInterpolator
from PIL import Image
from rig import *

FPS = 60
T = 0.78                # duração de um ciclo de caminhada (dois passos)
L = 78.0                # avanço por ciclo (px de arte): 1,25 px nativo por quadro, passo regular
V = L / T
SWING, HALF = .32, .39  # tempo do pé no ar; intervalo entre passos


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
P_OPEN = .45
A0 = .22                # sai do portal já andando
P_CLOSE = (1.42, 1.88)
G = 1.06                # sem parar de andar: a mão entra no casaco com a arma...
PILL_OUT = G + .92      # ...e, lá dentro, troca pela pílula
B1 = G + 1.46           # começa a parar
S = B1 + .16            # vira de frente ainda no último passo
C = S + .60             # aproximação da câmera
END = C + 1.45

_t = np.arange(0, END + 1.2, 1 / 960)
_v = V * (_t > A0) * (1 - ease(_t, B1, B1 + .5))
_x = np.cumsum(_v) / 960
_x += -58 - _x[0]
X = lambda t: np.interp(t, _t, _x)
SP = lambda t: np.interp(t, _t, _v / V)

WALK_N, WALK_F = -9.0, 5.0
FR_N, FR_F = -17.0, 17.0


def plan(t0, t_end, first, pos, rest):
    """Lista de passos (sai, pousa, de, para) por pé. Cada pé pousa onde o quadril vai passar no meio do apoio."""
    steps = {'n': [], 'f': []}
    t, k = t0, first
    while t < t_end:
        land = t + SWING
        mid = land + (T - SWING) / 2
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
STEPS = plan(A0, C, 'n', p0, {'n': FR_N, 'f': FR_F})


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
    l, k = min((q[0][1], k) for k, q in STEPS.items())
    return ((t - l) / T + (0 if k == 'f' else .5)) % 1


# ---------------------------------------------------------------- gestos (relativos ao corpo)
AIM = (25, -80)
hand_n = track((0, AIM), (G, AIM), (G + .24, (13, -79)), (G + .46, (19, -82)), (G + .66, (19, -70)), (G + .82, (20, -69)), (G + .96, (20, -72)), (G + 1.14, (3, -83)), (G + 1.34, (25, -92)), (G + 1.46, (26, -92)),
               (S, (25, -91)), (S + .20, (-8, -72)), (S + .36, (-40, -71)), (S + .58, (-39, -92)), (C, (-39, -93)), (C + .62, (-28, -108)), (C + .82, (-28, -107)), (END + 2, (-28, -107)))
gun_rot = track((0, -.02), (G, -.02), (G + .24, -.18), (G + .48, .95), (G + .68, 1.42), (9, 1.42))
hand_f = track((G - .14, (27, -54)), (G + .16, (21, -83)), (G + .22, (21, -84)), (G + .46, (36, -86)), (G + .62, (36, -85)), (G + .86, (22, -83)), (G + 1.02, (23, -82)), (G + 1.16, (26, -78)), (G + 1.50, (28, -54)))
wg_f = lambda t: ease(t, G - .16, G + .10) * (1 - ease(t, G + 1.10, G + 1.52))      # peso do gesto sobre o balanço da caminhada
opened = lambda t: ease(t, G + .19, G + .47) * (1 - ease(t, G + .62, G + .88))
elbow_n = track((S + .06, (-34, -82)), (S + .28, (-36, -79)), (S + .48, (-34, -71)), (C, (-33, -70)), (C + .5, (-35, -66)), (END + 2, (-35, -66)))
zoom = lambda t: np.exp(np.log(ZOOM) * ease(t, C - .10, C + .74))
pill_s = track((0, .20), (G + 1, .20), (S, .22), (S + .4, .25), (C - .06, .25), (C + .32, .39), (C + .68, .575), (C + .88, .56), (END + 2, .56))

ZOOM, PANX, PANY = 1.58, 6 * U, 55 * U      # enquadramento final: cabe a mão de baixo inteira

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
        tau = ease(t, S, S + .46)
        # sobe e desce: mais baixo logo após o pouso, mais alto na passagem
        bob = sp * (1.0 + 1.5 * np.cos(4 * np.pi * (g - .05))) + (1 - sp) * (.3 + .3 * np.sin(2 * np.pi * t / 2.4))
        bob += 1.6 * np.sin(np.pi * np.clip((t - B1 - .35) / .45, 0, 1))
        bob = round(bob * Z) / Z
        lean = 2.2 * sp - 1.8 * np.sin(np.pi * np.clip((t - B1 - .2) / .5, 0, 1))
        sw = np.cos(2 * np.pi * (g + .02)) * sp    # >0: braço de perto à frente
        tw = 2.0 * sw * (1 - tau)

        def hang(sh, base, amp, fwd):
            a = np.radians(base + amp * fwd)
            r = 44.0 - 3.4 * max(0, fwd)
            return np.asarray(sh) + r * np.array([np.sin(a), np.cos(a)])
        fb = hang((lerp(19, 21, tau) - tw * .6 + lean * .8, -95 + bob), 11 - 5 * sp + 4 * tau, 24, -sw)
        off = np.array([lean * .8, bob])
        up = hand_n(t) + off + (0, .8 * np.sin(4 * np.pi * g) * sp)
        hn = up
        hf = lerp(fb, hand_f(t) + off, wg_f(t))
        big = pill_s(t) if t >= PILL_OUT else 0.0
        fN, fF = foot('n', t), foot('f', t)
        yawn = lerp(.55, -.55, ease(t, S + .02, S + .38)); yawf = lerp(1, .55, tau)
        zz = zoom(t)
        zp = (zz - 1) / (ZOOM - 1)
        root = int(round(x * Z))
        gx = root / Z       # o corpo anda de px em px; os pés ficam presos no mundo
        side_n = 1.0
        pose = dict(foot_n=(fN[0] - gx, fN[1], fN[2], float(yawn)), foot_f=(fF[0] - gx, fF[1], fF[2], float(yawf)), hand_n=hn, hand_f=hf, side_n=float(side_n),
                    side_f=float(lerp(lerp(-1, 1, min(1, sp + wg_f(t))), -1, tau)), bob=bob, lean=lean, twist=tw, tau=float(tau), stride=sp,
                    hem=np.stack([hx, -.10 * np.abs(hx) + np.array([0, .1, .1, 0]) * hx], -1), open=float(opened(t)), flap=hand_f(t) + off,
                    far_front=int(G - .02 < t < G + 1.18), gun=int(t < PILL_OUT), gap=float(lerp(5.5, 9, ease(t, G + .4, PILL_OUT - .02))) if t < PILL_OUT else None, gun_rot=gun_rot(t) + .04 * np.sin(4 * np.pi * g) * sp,
                    inside=int(G + .42 < t < G + 1.14), pill=big, pill_rot=float(track((0, .25), (S - .1, .12), (S + .24, .5), (S + .58, 0), (99, 0))(t)),
                    head=(1.0 * sp + .6 * np.sin(4 * np.pi * (g - .16)) * sp, .5 * np.sin(4 * np.pi * (g - .1)) * sp + 1.2 * np.sin(np.pi * np.clip((t - G - .2) / 1.0, 0, 1))),
                    head_rot=float(.02 * np.sin(np.pi * np.clip((t - G - .2) / 1.0, 0, 1)) + .008 * sw),
                    zoom=float(zz), pan=(float(np.round(PANX * zp)), float(np.round(PANY * zp))), elbow_n=(elbow_n(t) + off, float(ease(t, S + .08, S + .28))),
                    elbow_f=((33 + lean * .8, -76 + bob), float(ease(t, G - .1, G + .25) * (1 - ease(t, G + .95, G + 1.45)))))
        pose['front'] = (float(ease(t, S + .02, S + .30)), float(zp))
        if 0 <= t - (C + .84) <= .45:
            pose['glint'] = (t - C - .84) / .45
        out.append((t, root, pose))
    return out


# ---------------------------------------------------------------- pós: portal, sombra, luz
PW, PH = 76 * U, 146 * U
PCX, PCY = 38 * U, 75 * U       # centro do portal na célula dele; a célula tem o mesmo chão
PRX, PRY = 25.0 * U, 60.0 * U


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
    edge = 1 + .020 * np.sin(5 * th + 5 * t) + .022 * np.sin(8 * th - 6 * t) + .012 * np.sin(13 * th + 8 * t)
    q = r / edge
    arm = 2 * th + 7.2 * np.log(q + .16) + 6.5 * t                      # dois braços de espiral
    s = 1.05 * np.sin(arm) + .38 * np.sin(2 * arm + 1.1 * np.sin(3 * th - 2 * t)) + .30 * np.sin(5 * th + 11 * q - 3 * t)
    pal = [(24, 96, 44), (38, 140, 52), (72, 198, 66), (132, 240, 92), (214, 255, 176)]
    lvl = np.digitize(s + .5 * (q > .86) + .25 * (q < .16), [-.80, .02, .78, 1.40])
    inside = q <= 1
    for i, c in enumerate(pal):
        im[inside & (lvl == i)] = (*c, 255)
    im[inside & (q > .93)] = (*pal[3], 255)
    im[(q > 1) & (q <= 1 + 1.6 * U / (PRX * max(kx, .05)))] = (*pal[1], 255)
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
    gl = (((x + .5 - PCX) / (30 * U * k)) ** 2 + ((y + .5 - (GROUND + .5)) / (3.4 * U)) ** 2 < 1) & (im[..., 3] == 0)
    im[gl] = (90, 230, 90, 70)
    return im


def finish(im, t, root, pose):
    """Recorte na boca do portal, luz verde e sombra no chão."""
    a = im[..., 3] > 0
    wx = (np.arange(W)[None, :] - CX + root + .5) / U
    yy = (np.arange(H)[:, None] + .5 - PCY) / PRY
    k = portal_r(t)
    if t < P_CLOSE[1] and root < 60 * U:
        mouth = -3 + 7 * np.sqrt(np.clip(1 - yy ** 2, 0, 1))        # a superfície do portal
        d = wx - mouth
        a = a & (d > 0)
        lab, n = label(a)
        if n > 1:  # nada de pontinhos soltos na boca do portal
            a = a & (np.bincount(lab.ravel())[lab] > 14 * U * U)
        im[(d > 0) & (d < 1.5) & a] = (*GLOW[0], 255)
        im[(d >= 1.5) & (d < 3) & a] = (*GLOW[1], 255)
        # luz de contorno: só a borda voltada para o portal
        out = ~a
        clear = out.copy()
        for q in range(1, 20 * U):      # vazio com espaço livre à esquerda: é por ali que a luz chega
            clear &= np.roll(out, q, 1)
        left = a & (d >= 3) & np.any([np.roll(clear, q, 1) for q in range(1, U + 1)], 0)
        lab, n = label(left, np.ones((3, 3)))
        left &= np.bincount(lab.ravel())[lab] > 3        # sem pontinhos soltos nas bordas quase horizontais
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
    c, rr = ((x0 + x1) / 2) * Z * zz + CX + pose['pan'][0], (x1 - x0) / 2 * Z * zz + 3 * U
    gy = GROUND + pose['pan'][1]
    sh = ((np.arange(W)[None, :] + .5 - c) / rr) ** 2 + ((np.arange(H)[:, None] + .5 - gy) / (3.2 * U)) ** 2 < 1
    if t < P_CLOSE[1] and root < 60 * U:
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


SW, SH = 400 * U, H


def scene(t, root, im, dx=40 * U, bg=(13, 18, 32, 255), w=SW):
    """Quadro completo (portal + chão + personagem) para o vídeo e para conferência."""
    s = Image.new('RGBA', (w, SH), bg)
    s.paste((40, 52, 80, 255), (0, GROUND, w, GROUND + U))
    s.alpha_composite(Image.fromarray(portal(t)), (dx + 0, 0)) if portal_r(t) > .02 else None
    x = dx + PCX + root - CX
    s.alpha_composite(Image.fromarray(im), (max(0, x), 0), (max(0, -x), 0))
    return s


if __name__ == '__main__':
    out = Path(sys.argv[2])
    print('marcos', {k: round(v * FPS) for k, v in dict(G=G, PILL=PILL_OUT, B1=B1, S=S, C=C, END=END).items()}, 'percurso', X(END) * Z)
    if sys.argv[1] == 'sheet':  # folha de contato: início fim passo
        a, b, st = map(int, sys.argv[3:6])
        ps, ims = build(list(range(a, b, st)))
        cols, cw = 7, 136 * U
        s = Image.new('RGBA', (cols * cw, -(-len(ims) // cols) * SH), (120, 130, 150, 255))
        for i, (q, im) in enumerate(zip(ps, ims)):
            f = scene(q[0], q[1], im, dx=40 * U, bg=(120, 130, 150, 255), w=900 * U)
            x0 = max(0, 40 * U + PCX + q[1] - 68 * U)
            s.paste(f.crop((x0, 0, x0 + cw, SH)), (i % cols * cw, i // cols * SH))
        s.resize((s.width * 2, s.height * 2), 0).convert('RGB').save(out)
    if sys.argv[1] == 'video':
        import subprocess
        ps, ims = build()
        k = 4
        ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{SW*k}x{SH*k}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p', str(out)], stdin=subprocess.PIPE)
        for (t, root, _), im in zip(ps, ims):
            ff.stdin.write(scene(t, root, im, dx=9 * U).resize((SW * k, SH * k), 0).convert('RGB').tobytes())
        ff.stdin.close(); ff.wait()
        print('px nativos percorridos', ps[-1][1] - ps[0][1], 'quadros', len(ps))
