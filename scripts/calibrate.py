"""성공률 계산에 쓰는 상수를 공개 실측 자료에서 구한다. 결과는 web/engine.js 의 FIT 에 옮겨 적는다.

  git clone --depth 1 https://github.com/METR/eval-analysis-public metr
  python3 scripts/calibrate.py metr/reports/time-horizon-1-1/data/raw/runs.jsonl

METR Time Horizon 1.1 (CC BY 4.0): 모델 20개가 과제 228개를 여러 번 풀어 본 기록 약 2만 4천 건과 사람이 걸린 시간.
"""
import collections, json, sys
import numpy as np
from scipy.optimize import curve_fit, minimize

runs, minutes = collections.defaultdict(lambda: collections.defaultdict(list)), {}
for line in open(sys.argv[1]):
    r = json.loads(line)
    if r['alias'].lower() == 'human' or r['score_binarized'] is None: continue
    runs[r['alias']][r['task_id']].append(int(r['score_binarized'])); minutes[r['task_id']] = r['human_minutes']
models = list(runs); rate = {a: {k: np.mean(v) for k, v in t.items()} for a, t in runs.items()}

# 1. 사람 시간이 두 배가 될 때 성공률이 떨어지는 정도. 기울기는 모든 모델이 같고 절편만 모델마다 다르다.
x, y, g = map(np.array, zip(*[(np.log2(minutes[k]), p, i) for i, a in enumerate(models) for k, p in rate[a].items()]))
def loss(t): z = t[1 + g] - t[0] * x; return np.sum(np.logaddexp(0, z) - y * z) + .001 * np.sum(t ** 2)
t = minimize(loss, np.r_[.5, np.zeros(len(models))], method='BFGS').x; slope, cut = t[0], dict(zip(models, t[1:]))
print('사람 시간 두 배당 로짓', round(slope, 3)); print('반반이 되는 시간(분)', {a: round(2 ** (c / slope)) for a, c in cut.items()})
z = t[1 + g] - slope * x; p = 1 / (1 + np.exp(-z))
for lo, hi in ((0, .5), (.5, .7), (.7, .8), (.8, .9), (.9, .96), (.96, 1)): m = (p >= lo) & (p < hi); print(f'  계산 {p[m].mean():.2f} 실제 {y[m].mean():.2f} ({m.sum()}건)')

# 2. 같은 모델에게 다시 시키면
fail = win = 0
for a in models:
    for v in runs[a].values():
        n, s = len(v), sum(v)
        if n > 1: fail += (n - s) * (n - s - 1) / n / (n - 1); win += (n - s) * s / n / (n - 1)
print('실패한 뒤 같은 모델이 성공하는 비율', round(win / (win + fail), 3), '전체 성공률', round(y.mean(), 3))

# 3. 더 나은 모델에게 넘기면. q = 그 모델의 성공률 * 비율, 비율은 두 모델의 로짓 차이로 정해진다.
gap, ratio, final, best = [], [], [], []
for a in models:
    for b in models:
        if cut[b] - cut[a] < .1: continue
        ks = [k for k in rate[a] if k in rate[b]]; pa, pb = (np.array([rate[m][k] for k in ks]) for m in (a, b))
        gap.append(cut[b] - cut[a]); ratio.append(((1 - pa) * pb).sum() / (1 - pa).sum() / pb.mean()); final.append((pa + (1 - pa) * pb).mean()); best.append(pb.mean())
f = lambda d, r0, k: 1 - (1 - r0) * np.exp(-d / k); (r0, k), _ = curve_fit(f, gap, ratio, [.3, 1]); fit = f(np.array(gap), r0, k)
print('넘겼을 때 비율 = 1 - (1 - r0) exp(-차이 / k): r0', round(r0, 3), 'k', round(k, 3), 'R2', round(1 - np.var(ratio - fit) / np.var(ratio), 2)); print('더 나은 모델만 썼을 때', round(np.mean(best), 3), '싼 모델 먼저 쓰고 넘겼을 때', round(np.mean(final), 3))
