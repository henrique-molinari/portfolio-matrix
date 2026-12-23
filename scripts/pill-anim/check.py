"""Procura saltos: compara cada par de quadros vizinhos e aponta os que mudam muito mais que a vizinhança."""
from anim import *

if __name__ == '__main__':
    ps, ims = build()
    key = lambda p: np.concatenate([np.ravel(p[k]) for k in ('foot_n', 'foot_f', 'hand_n', 'hand_f', 'hem', 'head')] + [[p['bob'], p['lean']]])
    d = np.abs(key(ps[LOOP0][2]) - key(ps[LOOP0 + CYC][2]))
    print('laco: dif max %.2f px, avanco %d' % (d.max(), ps[LOOP0 + CYC][1] - ps[LOOP0][1]))
    same = (ims[LOOP0] != ims[LOOP0 + CYC]).any(-1).sum()
    print('laco: pixels diferentes', same)
    for h in ('hand_n', 'hand_f'):
        v = [np.hypot(*(np.array(ps[i + 1][2][h]) - np.array(ps[i][2][h]))) for i in range(len(ps) - 1)]
        print(h, 'maior passo', round(max(v), 2), 'no quadro', int(np.argmax(v)))
    ch = []
    for i in range(len(ps) - 1):
        dx = ps[i + 1][1] - ps[i][1]
        a, b = ims[i], np.roll(ims[i + 1], 0, 1)
        ch.append(int((np.abs(a[..., :3].astype(int) - b[..., :3]).sum(-1) + 3 * np.abs(a[..., 3].astype(int) - b[..., 3]) > 60).sum()))
    ch = np.array(ch, float)
    med = np.array([np.median(ch[max(0, i - 4):i + 5]) for i in range(len(ch))])
    sp = [(round((c - m) / (m + 150), 2), i, int(c), int(m)) for i, (c, m) in enumerate(zip(ch, med)) if i > 40]
    print('picos (razao, quadro, mudou, vizinhanca):', sorted(sp)[::-1][:14])
    vel = np.diff([p[1] for p in ps])
    print('avanco por quadro (px nativo): max', vel.max(), 'min', vel.min(), '| percurso', ps[0][1], ps[-1][1])
