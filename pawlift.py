# %% [markdown]
# # PawLift | Which pledge would your gift save?
# A one-time challenge pays a fixed bonus when the crowd reaches a threshold.
# Matching the largest bonus now can use up a gift on a campaign likely to make it anyway.
# We learn the distribution of **other future gifts** and use an integer allocation model
# to compare two choices. This is a simulation study, with no observations of donor lift.
#
# The notebook needs Python, NumPy, scikit-learn and Matplotlib. No downloads, GPU, Kaggle secrets or attached data.
# Run all cells to recreate the browser model, metrics and independent test fixtures.
# A snapshot is frozen. Other donors' gifts are exogenous. All monetary model inputs are in **RM5 units**.
# %% 
import json, itertools, sys
from pathlib import Path
import numpy as np, sklearn
from sklearn.tree import DecisionTreeRegressor
from sklearn.metrics import roc_auc_score
print("Python", sys.version.split()[0], "NumPy", np.__version__, "scikit-learn", sklearn.__version__)
# %% [markdown]
# ## What is real?
# [Pawsitive Vibes Kuching](https://pawsitivevibesborneo.com/fundraisers/) lists ten Caring Paws
# and 21 PMVet amounts. Only scalar face values are used. Exclude the separate 41-cat quotation.
# No pet, beneficiary, donor, story, payment or listing is imported. These are clustered
# invoices from one organization, some for multiple cats. They anchor size, **not donor behavior**.
# We sample the first clinic for development and reserve the second for a transfer exercise.
# The silent counterfactual in every trial is no routed gift, with the same other gifts.
# %%
A = np.array([852.70,249,312,628.50,469,275,90,231,255,800])
B = np.array([158,295,280,330,807,461,20,180,65,690,80,200,240,52,449,463,282,195,252,250,320])
assert np.isclose(A.sum(),4162.2) and B.sum()==6069
for name,v in [('Caring Paws',A),('PMVet',B)]:
    print(name,'n =',len(v),'RM min, median, max =',np.quantile(v,[0,.5,1]))
# %% [markdown]
# ## Independent synthetic snapshots
# In each simulated channel, a latent audience rate and a short-lived attention shock
# drive recent gift counts. The same latent process partly persists to the deadline.
# The forecast sees only counts in 24h, counts in the last 6h, and hours left.
# Never use a row's realized future, underlying rate, or future shock as a feature.
# Donation tickets and sponsor contracts are assumptions. The cold and viral scenarios
# change future traffic abruptly, after the observed window. The forecast cannot foresee this.
# %%
def histories(rng, n, shock=1.0):
    perday = np.exp(rng.normal(.62,1.13,n)).clip(.05,32)
    pulse = rng.lognormal(-.18,.68,n)
    old = rng.poisson(.75*perday)
    recent = rng.poisson(.25*perday*pulse)
    hours = rng.integers(1,49,n)
    scale = rng.lognormal(-.16,.55,n)
    intensity = perday*(.35+.65*pulse**.72)*hours/24*scale*shock
    # Poisson splitting: counts at each ticket size, then total amount
    counts = rng.poisson(intensity[:,None]*np.array([.38,.29,.16,.10,.05,.02]))
    future = counts @ np.array([1,2,3,4,6,10])
    return np.column_stack([old+recent,recent,hours]),future

def trials(seed, n, invoices, shock=1., dense=False):
    rng = np.random.default_rng(seed)
    X,y = histories(rng,n,shock)
    # Unpaid balance is simulated. Round each invoice down to whole RM5 first.
    face = np.floor(rng.choice(invoices,n)/5).astype(int)
    gap = np.maximum(2,np.floor(face*rng.uniform(.15,.96,n)).astype(int))
    # A sponsor reserves a fixed, non-repeating amount inside that balance.
    bonus = rng.integers(1,np.minimum(gap,17))
    target = rng.integers(1,np.minimum(20,gap-bonus)+1)
    if not dense:
        bonus[rng.random(n)<.25]=0
    return X,y,gap,target,bonus
# %% [markdown]
# ## Distributional trees with independent leaf estimation
# Fit partitions to log(1 + gift units) on bootstrap samples. A **separate** sample
# estimates the empirical CDF in each leaf. A small amount of global shrinkage
# keeps sparse leaves stable. Each path estimates P(other future RM5 units < t)
# for t from 0 to 20. This is monotone by construction. Quantize leaf probabilities
# to ten-thousandths before validation so the app uses the same predictions.
# Capacity is fixed for small browser payloads. No holdout tuning.
# %%
Xfit,yfit = histories(np.random.default_rng(1201),24000)
Xleaf,yleaf = histories(np.random.default_rng(1202),16000)
cuts = np.arange(21)
events = (yleaf[:,None]<cuts)
global_rate=events.mean(0)
def fit_model():
    trees=[]
    for i in range(16):
        bag = np.random.default_rng(100+i).integers(len(yfit),size=len(yfit))
        reg = DecisionTreeRegressor(max_depth=6,min_samples_leaf=110,max_features=2,random_state=81+i)
        reg.fit(Xfit[bag],np.log1p(yfit[bag]))
        z = reg.apply(Xleaf)
        def pack(j):
            tree=reg.tree_
            if tree.children_left[j]<0:
                mask=z==j
                p=(events[mask].sum(0)+12*global_rate)/(mask.sum()+12)
                return np.rint(p*10000).astype(int).tolist()
            return [int(tree.feature[j]),int(np.floor(tree.threshold[j])),
                    pack(tree.children_left[j]),pack(tree.children_right[j])]
        trees.append(pack(0))
    return trees
model=fit_model()
def infer(X):
    out=np.zeros((len(X),21),dtype=np.int64)
    def walk(node,ii):
        if len(node)==21:
            out[ii]+=node
        else:
            f,t,l,r=node
            left=X[ii,f]<=t
            walk(l,ii[left])
            walk(r,ii[~left])
    for tree in model: walk(tree,np.arange(len(X)))
    assert (np.diff(out,axis=1)>=0).all() and not out[:,0].any()
    return out
Q=10000*len(model)
print(len(model),"trees.",len(json.dumps(model,separators=(',',':'))),"model bytes")
# %% [markdown]
# ## Calibration, discrimination and misses
# Evaluate only cases with a live challenge. Score expiry probability before the donor acts.
# Brier score is the mean squared probability error (lower is better). Benchmarks are
# the development prior, a threshold-only empirical CDF, and a history-free CDF by
# deadline band and threshold. ECE uses ten equal-width bins. Transfer is to **simulated**
# campaigns anchored to a second clinic, not a validation on real campaigns.
# %%
def horizon_band(X):
    return np.minimum((X[:,2]-1)//6,7)
rates=np.array([events[horizon_band(Xleaf)==k].mean(0) for k in range(8)])
Xref,yref,_,tref,bref=trials(1203,10000,A)
prior=(yref[bref>0]<tref[bref>0]).mean()
def fmt(x): return round(float(x),5)
def evaluate(batch, detail=False):
    X,y,g,t,b=batch
    idx=b>0
    X,y,t=X[idx],y[idx],t[idx]
    o=y<t
    pred=infer(X)[np.arange(len(X)),t]/Q
    base=rates[horizon_band(X),t]
    def brier(p): return fmt(np.mean((p-o)**2))
    ece=0
    for k in range(10):
        mask=np.minimum(9,(pred*10).astype(int))==k
        if mask.any():
            ece+=mask.mean()*abs(pred[mask].mean()-o[mask].mean())
            if detail: print('decile',k,'n',mask.sum(),'mean P',fmt(pred[mask].mean()),'observed',fmt(o[mask].mean()))
    if detail:
        for label,mask in [('no prior gifts',X[:,0]==0),('1-5', (X[:,0]>=1)&(X[:,0]<=5)),('6+',X[:,0]>=6)]:
            print(label,'n',mask.sum(),'Brier',fmt(np.mean((pred[mask]-o[mask])**2)))
        j=np.argmax(abs(pred-o))
        print('Largest error (24h, 6h, time left)',X[j],'RM needed',5*t[j],'P(expire)',fmt(pred[j]),'other RM',5*y[j])
    return dict(n=len(o),expired=fmt(o.mean()),constant=brier(prior),threshold=brier(global_rate[t]),
                time=brier(base),forest=brier(pred),AUC=fmt(roc_auc_score(o,pred)),ECE=fmt(ece))
report={}
for i,(name,source,shock) in enumerate([('development-like',A,1),('transfer',B,1),('cold',B,.35),('viral',B,3)]):
    report[name]=evaluate(trials(500+i,12000,source,shock),name=='transfer')
    print(name,report[name])
# %% [markdown]
# ## Turn the CDF into a decision
# A case has room g, one-time bonus b and remaining threshold t. Cap donor
# contributions at g-b so the full sponsor amount always fits. At x donor units,
# the immediate bonus is b if x >= t. Expected *additional* sponsor units by expiry
# are b [F(t) - F(max(0,t-x))], where F(t)=P(other gifts < t).
# This is the chance of crossing **only because of** the routed gift, multiplied by b.
# Assumes no crowding out, independent pots, fixed traffic and no donor response to progress.
#
# Use dynamic programming. After case i and exact spend s keep only the best vector
# among all x for case i and the best previous state at s-x. Additive lexicographic
# rewards make that prefix sufficient. Complexity O(cases × budget²).
# Prioritize either immediate or expected incremental sponsor money, break ties with
# the other objective, then completed bills, then fewer splits. Spend no more than
# capacity. Stable tie order follows display order. No health or demographic ranking.
# %%
def key(row,x,mode):
    g,t,b,p=row
    now=b*int(x>=t)
    gain=b*(int(p[t])-int(p[max(0,t-x)]))
    return ((gain,now) if mode=='protect' else (now,gain))+(int(x+now==g),-int(x>0))
def plan(rows,budget,mode):
    budget=min(budget,sum(g-b for g,t,b,p in rows))
    dp={0:((0,0,0,0),[])}
    for row in rows:
        g,t,b,_=row
        nxt={}
        scores=[key(row,x,mode) for x in range(min(budget,g-b)+1)]
        for s,(value,alloc) in dp.items():
            for x,sx in enumerate(scores[:budget-s+1]):
                v=tuple(a+c for a,c in zip(value,sx))
                if s+x not in nxt or v>nxt[s+x][0]:
                    nxt[s+x]=(v,alloc+[x])
        dp=nxt
    return dp[budget][1]
def even(rows,budget,order=None):
    x=[0]*len(rows)
    for _ in range(budget):
        ok=[i for i,(g,t,b,p) in enumerate(rows) if x[i]<g-b]
        if not ok: break
        j=min(ok,key=lambda i:x[i] if order is None else order.index(i))
        x[j]+=1
    return x
def greedy(rows,budget):
    order=sorted(range(len(rows)),key=lambda i:-rows[i][2]/rows[i][1])
    x=[0]*len(rows)
    for i in order:
        g,t,b,_=rows[i]
        if b and t<=budget:
            x[i]=t
            budget-=t
    for i in order:
        g,t,b,_=rows[i]
        add=min(budget,g-b-x[i])
        x[i]+=add
        budget-=add
    return x
# %% [markdown]
# ## Paired gift replay
# Each donor sees a fresh board of four cases. All policies face identical caps,
# budgets and future gifts. Report RM *per offer* across all boards, including
# zero-bonus outcomes. Compare equal split, earliest deadline first (fill in order),
# and greedy bonus/threshold, plus two exact policies. Compare protected vs immediate
# on realized extra bonus by expiry. Include a clairvoyant upper bound using realized future
# gifts, only for measuring regret. Intervals resample independent boards, conditional on this simulator.
# %%
def benchmark(seed,n,shock=1.,density=.75,save=False):
    X,y,g,t,b=trials(seed,n*4,B,shock,dense=True)
    rng=np.random.default_rng(seed+70)
    b[rng.random(len(b))>=density]=0
    prob=infer(X)
    metrics=[]
    fixtures=[]
    for k in range(n):
        sl=slice(4*k,4*k+4)
        rows=[(int(a),int(d),int(c),p) for a,d,c,p in zip(g[sl],t[sl],b[sl],prob[sl])]
        budget=int(rng.choice([1,2,3,4,5,6,8,10,15,20]))
        now=plan(rows,budget,'now')
        protect=plan(rows,budget,'protect')
        actual=[(a,d,c,(u<cuts).astype(int)*Q) for (a,d,c,p),u in zip(rows,y[sl])]
        oracle=plan(actual,budget,'protect')
        if save and k<80:
            fixtures.append(dict(data=[list(r[:3])+h.tolist() for r,h in zip(rows,X[sl])],
                                 budget=budget,now=now,protect=protect,cdf=prob[sl].tolist()))
        outcomes=[]
        for x in [even(rows,budget),even(rows,budget,np.argsort(X[sl,2]).tolist()),greedy(rows,budget),now,protect,oracle]:
            assert sum(x)==min(budget,sum(g[sl]-b[sl])) and np.all(x<=g[sl]-b[sl])
            pay=b[sl]*(x>=t[sl])
            incremental=b[sl]*((y[sl]<t[sl]) & (y[sl]+x>=t[sl]))
            outcomes.append([5*sum(pay),5*sum(incremental),sum(x+pay==g[sl]),sum(np.array(x)>0)])
        metrics.append(outcomes)
    if save: Path('parity.json').write_text(json.dumps(fixtures,separators=(',',':')))
    arr=np.array(metrics)
    assert (arr[:,3,0]>=arr[:,:3,0].max(1)).all()
    assert (arr[:,5,1]>=arr[:,:5,1].max(1)).all()
    stats={m:list(map(fmt,line)) for m,line in zip(['even','soonest','greedy','now','protect','oracle'],arr.mean(0))}
    for tag,j,k,m in [('protected_minus_now',4,3,1),('now_minus_greedy',3,2,0)]:
        d=arr[:,j,m]-arr[:,k,m]
        boot=np.mean(rng.choice(d,(1000,n)),axis=1)
        stats[tag]=list(map(fmt,[d.mean(),*np.quantile(boot,[.025,.975])]))
        stats[tag+'_win_tie_loss']=list(map(fmt,[(d>0).mean(),(d==0).mean(),(d<0).mean()]))
    return stats
print('Immediate RM, incremental RM by expiry, bills closed, cases touched')
results=benchmark(812,3000,save=True)
for name,values in results.items(): print(name,values)
for i,(label,s,density) in enumerate([('cold',.35,.75),('viral',3,.75),('sparse',1,.2),('none',1,0)]):
    stress=benchmark(813+i,600,s,density)
    print(label,'protect - now',stress['protected_minus_now'],'now - greedy',stress['now_minus_greedy'])
# %% [markdown]
# ## Exhaustive correctness check and limitations
# Validate the dynamic program independently on small random boards by enumerating allocations.
# Check whether the browser consumes this exact artifact with the separate JS tests.
# Scores are conditional on assumptions. A policy can lose on individual boards. Sparse offers
# reduce the opportunity for routing. A pledge paid earlier may have been paid anyway,
# and reallocation cannot create a sponsor budget. No conversion uplift is assumed.
# %%
def check():
    rng=np.random.default_rng(727)
    for _ in range(200):
        rows=[]
        for j in range(4):
            room=int(rng.integers(1,6))
            bonus=int(rng.integers(0,6))
            rows.append((room+bonus,int(rng.integers(1,room+1)),bonus,np.sort(rng.integers(0,Q,21))))
        cap=min(int(rng.integers(1,13)),sum(r[0]-r[2] for r in rows))
        options=[a for a in itertools.product(*(range(g-b+1) for g,t,b,p in rows)) if sum(a)==cap]
        for mode in ['now','protect']:
            def score(a):
                return tuple(map(sum,zip(*(key(r,x,mode) for r,x in zip(rows,a)))))
            assert score(plan(rows,cap,mode))==max(map(score,options))
check()
print('400 independent exhaustive comparisons passed')
def write_json(filename,d):
    Path(filename).write_text(json.dumps(d,separators=(',',':'))+'\n')
write_json('model.json',model)
write_json('metrics.json',dict(forecast=report,policy=results))
# %% [markdown]
# ## Before real use
# Replace synthetic histories with permission-cleared, pre-decision event snapshots.
# Split by rescue and calendar time, keep one decision per window, and account for censoring
# when a campaign fills. Evaluate calibration by volume, region and channel.
# Keep the immediate policy as fallback. Randomize whole sponsor pools to prevent interference.
# Measure settled extra RM after refunds and costs per eligible visitor, completion,
# concentration and unspent sponsor commitments. Follow through expiry plus refund window.
# Pause for oversubscription, disputes or poor calibration. Never delay clinical care for a challenge.
# %% [markdown]
# ## Inspect a decision and the failure modes
# This is the exact RM30 example used by the event display. The example is intentionally
# chosen to illustrate different recommendations. The benchmark above includes all boards.
# %%
testX=np.array([[2,0,5],[9,3,26],[1,0,4],[0,0,3]])
testrows=[(g,t,b,p) for (g,t,b),p in zip([(6,2,4),(24,4,7),(19,3,5),(21,1,1)],infer(testX))]
print('Oyen, Kopi, Luna, Milo')
for m in ['now','protect']:
    split=plan(testrows,6,m)
    shares=[key(r,x,'now') for r,x in zip(testrows,split)]
    print(m, [x*5 for x in split], 'immediate RM',sum(v[0] for v in shares)*5,
          'modelled incremental RM',round(sum(v[1] for v in shares)*5/Q,2))
# %%
import matplotlib.pyplot as plt
fig,ax=plt.subplots(1,2,figsize=(12,4.6),layout='constrained')
for i,(name,shock,col) in enumerate([('Transfer',1,'#563594'),('Cold',.35,'#1f846b'),('Viral',3,'#bf5d24')]):
    X,y,_,t,b=trials(501+i,12000,B,shock)
    idx=b>0
    d=infer(X)[np.arange(len(X)),t][idx]/Q
    truth=(y<t)[idx]
    bins=np.minimum(9,(d*10).astype(int))
    a=[(d[bins==k].mean(),truth[bins==k].mean()) for k in range(10) if (bins==k).sum()>=30]
    ax[0].plot(*zip(*a),'.-',label=name,color=col)
ax[0].plot([0,1],[0,1],'--',color='grey',lw=1,label='Ideal')
ax[0].set(xlabel='Predicted expiry risk',ylabel='Fraction expiring',title='A sudden change in attention breaks calibration')
ax[0].legend(frameon=False)
names=['even','soonest','greedy','now','protect','oracle']
bars=ax[1].barh(['Equal','Earliest','Greedy','Most now','Protect','Oracle'],[results[k][1] for k in names],
     color=['#c6bdd9']*3+['#8560c5','#563594','#a1beb6'])
ax[1].bar_label(bars,fmt='%.2f',padding=4)
ax[1].set(xlim=(0,38),xlabel='Mean extra sponsor RM by expiry',title='Same budgets and same future gifts')
ax[1].invert_yaxis()
for a in ax:
    a.spines[['top','right']].set_visible(False)
fig.savefig('diagnostics.png',dpi=130)
plt.show()
# %% [markdown]
# The dashed line marks perfect bin calibration. The oracle uses future information
# and is not deployable. Compare the final two deployable bars with the paired interval above.
# A shelter can keep the immediate objective when channel history is unreliable.
#
# ## Sources and use
# - [Invoice amounts](https://pawsitivevibesborneo.com/fundraisers/), accessed 20 December 2026.
# - [Competition](https://www.kaggle.com/competitions/petfinder-ai-fur-good). Andy Koh,
#   Addison Howard and Martyna Plomecka, PetFinder.my – AI Fur Good, Kaggle, 2026.
# - [Karlan and List, 2007](https://doi.org/10.1257/aer.97.5.1774) motivates testing matches.
#   Its direct mail results do not estimate the response to a Malaysian digital challenge.
# - AI-assisted development. Code and model under MIT. Original text under CC BY 4.0.
