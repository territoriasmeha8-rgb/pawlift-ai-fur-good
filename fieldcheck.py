"""Rebuild PawLift's external check from two original Goteo CSVs. See FIELD.md."""
import csv, hashlib, json, sys
from bisect import bisect_left
from collections import Counter, defaultdict
from datetime import datetime, timedelta
from pathlib import Path
import numpy as np

def extract(folder, model):
    """Use only launch, observation end, project key, time, matching flags and sign."""
    def rows(name, expected):
        path = folder / name
        if hashlib.md5(path.read_bytes()).hexdigest() != expected:
            raise ValueError(f'Expected the original Dataverse v3.0 file for {name}')
        with path.open(encoding='utf-8-sig', newline='') as f:
            yield from csv.DictReader(f)
    events = defaultdict(list)
    raw = 0
    for r in rows('gifts.csv', 'bdfd7772a3c75ca17c90a02d32f299e1'):
        raw += 1
        if r['D_MATCHES'] == 'NO' and r['D_MATCHER'] == 'NO' and float(r['D_AMOUNT']) > 0:
            events[r['PROJECT ID']].append(datetime.fromisoformat(r['D_DATETIME']))
    def predict(day, recent):
        total = 0
        for tree in model:
            node = tree
            while len(node) == 4:
                feature, cut, left, right = node
                node = left if (day, recent, 24)[feature] <= cut else right
            total += node[1]  # P(future gift units < 1)
        return total
    assert len(model) == 16 and raw == 75840
    audit = Counter()
    counts, clusters = Counter(), []
    for c in rows('campaigns.csv', '36140102edf72e644f84d0c7aadd972b'):
        start = datetime.fromisoformat(c['PUBLISHED'])
        stop = datetime.fromisoformat(c['FINISHED'])
        times = sorted(events[c['PROJECT ID']])
        if not times:
            audit['no linked events'] += 1
            continue
        if times[0] < start:
            audit['pre-launch records'] += 1
            continue
        if stop < start + timedelta(days=25):
            audit['short record'] += 1
            continue
        if start < datetime(2018,6,1):
            split = 0
        elif start >= datetime(2018,7,1):
            split = 1
        else:
            audit['gap'] += 1
            continue
        audit['test' if split else 'development'] += 1
        project = []
        for d in (3,10,17,24):
            at = start + timedelta(days=d)
            def pos(hours):
                return bisect_left(times, at + timedelta(hours=hours))
            day, recent = pos(0)-pos(-24), pos(0)-pos(-6)
            quiet = int(pos(24) == pos(0))
            if day > 60:
                audit['clipped windows'] += 1
            day, recent = min(day,60), min(recent,60)
            key = (split, day, recent, predict(day,recent))
            counts[key, quiet] += 1
            project.append((key, quiet))
        if split:
            clusters.append(project)
    table = [list(k)+[counts[k,0]+counts[k,1],counts[k,1]] for k in sorted({k for k,y in counts})]
    return table, clusters, dict(audit)

# ---- Offline scoring from sufficient statistics ----
def score(table):
    split, day, recent, numerator, n, quiet = np.array(table).T
    assert (recent <= day).all() and (quiet <= n).all()
    dev, test = split == 0, split == 1
    raw = numerator / 160000
    base = np.full(len(n), quiet[dev].sum() / n[dev].sum())
    bucket = np.minimum(day, 3)
    pace = base.copy()
    for k in range(4):
        use = dev & (bucket == k)
        pace[bucket == k] = (quiet[use].sum()+1) / (n[use].sum()+2)
    # Logistic recalibration, intercept unpenalized, unit L2 penalty on slope.
    X = np.column_stack([np.ones(len(n)), np.log(raw/(1-raw))])
    def fit(X):
        x = X[dev]
        beta, penalty = np.zeros(X.shape[1]), np.eye(X.shape[1])
        penalty[0,0] = 0
        for _ in range(30):
            p = 1/(1+np.exp(-(x @ beta)))
            grad = x.T @ (n[dev]*p - quiet[dev]) + penalty @ beta
            hess = (x.T * (n[dev]*p*(1-p))) @ x + penalty
            step = np.linalg.solve(hess, grad)
            beta -= step
            if np.max(abs(step)) < 1e-11:
                break
        assert np.max(abs(step)) < 1e-9
        return 1/(1+np.exp(-(X @ beta))), beta
    adjusted, beta = fit(X)
    # Exploratory comparator added after inspecting the original four scores.
    simple, _ = fit(np.column_stack([np.ones(len(n)),np.log1p(day),np.log1p(recent)]))
    pred = dict(constant=base, counts=pace, forest=raw, adjusted=adjusted, logistic=simple)
    def brier(p):
        return ((quiet*(1-p)**2+(n-quiet)*p**2)[test].sum() / n[test].sum())
    def auc(p):
        z = p[test]
        wins = (z[:,None]>z) + 0.5*(z[:,None]==z)
        a, b = quiet[test], (n-quiet)[test]
        return a @ wins @ b / (a.sum()*b.sum())
    print('Development / test windows:', n[dev].sum(), n[test].sum())
    print('Test quiet:',quiet[test].sum(), 'of', n[test].sum())
    print('Intercept and slope:', beta.round(5))
    print('Method       Brier     AUROC    Mean prediction')
    for name, p in pred.items():
        print(f'{name:12} {brier(p):.5f}   {auc(p):.5f}   {np.average(p[test],weights=n[test]):.1%}')
    groups = []
    print('Prior 24h    Quiet / total   Observed  Forest  Adjusted')
    for k in range(4):
        s = test & (bucket == k)
        a, b = int(quiet[s].sum()), int(n[s].sum())
        u,v = [np.average(p[s], weights=n[s]) for p in (raw,adjusted)]
        print(f'{["0","1","2","3+"][k]:10} {a:6} / {b:3}     {a/b:6.1%}   {u:6.1%}   {v:6.1%}')
        groups.append([a,b,float(u),float(v)])
    return pred, groups

# ---- Paired uncertainty requires original project membership ----
def uncertainty(table, projects, pred):
    lookup = {tuple(row[:4]): i for i,row in enumerate(table)}
    rng = np.random.default_rng(129)
    picks = rng.integers(len(projects), size=(10000,len(projects)))
    def loss(p):
        return np.array([np.mean([(p[lookup[key]]-y)**2 for key,y in proj]) for proj in projects])
    losses = {key: loss(p) for key,p in pred.items()}
    print('Paired Brier reduction (positive favors second model) and 95% percentile interval')
    for a,b in [('constant','forest'), ('forest','adjusted'), ('constant','adjusted'), ('counts','forest'), ('logistic','forest')]:
        delta = losses[a]-losses[b]
        lo,hi = np.quantile(delta[picks].mean(1), [0.025,0.975])
        print(f'{a:9} -> {b:9} {delta.mean():+.5f} [{lo:+.5f}, {hi:+.5f}]')

if __name__ == '__main__':
    table, projects, audit = extract(Path(sys.argv[1]), json.loads(Path(__file__).with_name('model.json').read_text()))
    print(audit)
    pred, groups = score(table)
    uncertainty(table, projects, pred)
    published = Path(__file__).with_name('field.json')
    if published.exists():
        assert json.loads(published.read_text()) == table, 'The aggregate table or model has changed'
        print('All aggregate rows agree with field.json')
