# 가중치를 몇 비트로 줄이고 얼마나 덜어 내도 되는지 교차검증으로 잰다. 시험 문장은 쓰지 않는다. python3 scripts/learn/quant.py <작업 폴더>
import numpy as np,json,gzip,base64
from learn import *
N,C,L2,WS=4096,10,1.0,3.0
P=oof(N,C);PP={id(r):p for r,p in zip(lab,P)}
Xs=X(lab,N)
def Wb(m):
    W=np.zeros((len(CL),N));b=np.full(len(CL),-20.0)
    for j,k in enumerate(m.classes_): W[k]=m.coef_[j];b[k]=m.intercept_[j]
    return W,b
def q(W,bits,keep=1.0):
    W=W.copy()
    if keep<1: t=np.quantile(np.abs(W),1-keep);W[np.abs(W)<t]=0
    if not bits: return W,W
    L=2**(bits-1)-1;s=np.abs(W).max()/L;Q=np.clip(np.round(W/s),-L,L);return Q*s,Q
def sm(Z): Z=Z-Z.max(1,keepdims=True);E=np.exp(Z);return E/E.sum(1,keepdims=True)
ms=[fit([r for r,f in zip(lab,fold) if f!=k],N,C) for k in range(5)]
ws=[train_rank([r for r,f in zip(lab,fold) if f!=k],PP,L2,WS) for k in range(5)]
syn=lambda r:r['set'] in('syn','mix')
for bits,keep in [(0,1),(8,1),(6,1),(5,1),(4,1),(3,1),(2,1),(8,.5),(6,.5),(6,.3),(4,.5),(4,.3),(6,.2)]:
    pred=[None]*len(lab)
    for k in range(5):
        W,b=Wb(ms[k]);Wq,_=q(W,bits,keep);idx=[i for i,f in enumerate(fold) if f==k];Pq=sm(Xs[idx]@Wq.T+b)
        for i,p in zip(idx,Pq): pred[i]=choose(lab[i],p,ws[k])
    a=np.mean([p in r['ids'] for r,p in zip(lab,pred) if syn(r)]);b2=np.mean([p in r['ids'] for r,p in zip(lab,pred) if not syn(r)])
    W,b=Wb(fit(lab,N,C)) if bits==0 and keep==1 else (W,b);_,Q=q(W,bits,keep)
    raw=Q.astype(np.int8).T.tobytes() if bits else b''
    print(f'비트 {bits or "실수"} 남김 {keep:.1f}  만든 {a:.3f} 실제 {b2:.3f} 평균 {(a+b2)/2:.4f}  gzip {len(gzip.compress(raw,9))//1024 if bits else "-"}KB')
