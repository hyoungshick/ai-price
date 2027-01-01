# 작은 분류기(갈래)와 후보 고르기를 학습해 web/model.js 를 쓴다.
#   node scripts/learn/dump.mjs <자료 폴더> <작업 폴더>; python3 scripts/learn/learn.py <작업 폴더> --out web/model.js [--test]
# --test 는 시험용 문장(kt, et)으로 옛 규칙과 견준다. 시험용 문장은 학습에도, 값을 고르는 데에도 쓰지 않는다.
import json,sys,os,numpy as np,scipy.sparse as sp,warnings
from sklearn.linear_model import LogisticRegression
from scipy.optimize import minimize
warnings.filterwarnings('ignore')
DIR=next((a for a in sys.argv[1:] if os.path.isdir(a)),'.');ENV=lambda k,d:float(os.environ.get(k,d))
R=json.load(open(DIR+'/rows.json'));G=json.load(open(DIR+'/families.json'))
CL=['ANS','TALK','TR','WR','READ','CODE','DATA','PLAN','THINK','LOOK','X'];GI={g:i for i,g in enumerate(CL)}
GENERIC=['quickq','explain','g-ask','g-write','g-code','g-read','g-plan','g-analyze','g-look','data','roleplay','quicktrans','trans','general'];NF=52;CW=ENV('CW',2);MINE=('syn','mix','xs')
def X(rows,N):
    ii=[];jj=[];vv=[]
    for i,r in enumerate(rows):
        d={}
        for h in r['f']: k=h&(N-1);d[k]=d.get(k,0)+(1 if (h>>30)&1 else -1)
        s=1/np.sqrt(len(r['f']) or 1)
        for k,v in d.items(): ii.append(i);jj.append(k);vv.append(v*s)
    return sp.csr_matrix((vv,(ii,jj)),shape=(len(rows),N),dtype=np.float64)
def fit(tr,N,C): m=LogisticRegression(C=C,max_iter=800);m.fit(X(tr,N),[GI[r['y']] for r in tr],sample_weight=[CW if r['set'] in MINE else 1.0 for r in tr]);return m
def proba(m,rows,N):
    P=np.zeros((len(rows),len(CL)));p=m.predict_proba(X(rows,N))
    for j,k in enumerate(m.classes_): P[:,k]=p[:,j]
    return P
def phi(r,P):
    s=r['sig'];d={i:sc for i,sc in s['list']};c=list(d)+[g for g in GENERIC if g not in d];rule=s['rule'] if s['rule'] not in('','none') else None
    if rule and rule not in c: c.append(rule)
    c.append('X');top=s['list'][0][0] if s['list'] else None;ts=min(s['list'][0][1],1.2) if s['list'] else 0
    F=np.zeros((len(c),NF));none=float(s['rule']=='none');short=float(len(r['text'])<30);lp=np.log(np.clip(P,1e-3,1))
    for k,i in enumerate(c):
        f=F[k]
        if i=='X': f[46]=1;f[47]=lp[GI['X']];f[48]=none;f[51]=none*short;continue
        sc=min(d.get(i,0.0),1.2);g=G.get(i);gi=GI[g] if g else None;gen=i in GENERIC
        f[0]=sc;f[1]=sc*sc;f[2]=lp[gi] if gi is not None else -2.0;f[3]=float(i==top)
        if gen: f[24+GENERIC.index(i)]=1
        elif gi is not None: f[4+gi]=1;f[14+gi]=sc
        f[38]=float(i==rule);f[39]=float(i==rule and s['backrule']);f[40]=float(i=='explain' and s['explain']);f[41]=float(i=='quicktrans' and len(r['text'])<80);f[42]=float(i=='trans' and len(r['text'])>=80)
        f[43]=sc*(P[gi] if gi is not None else 0);f[44]=ts if gen else ts-sc;f[49 if g in('CODE','DATA') else 50 if g=='ANS' else 45]=none
    return c,F
def train_rank(rows,PP,l2,ws):
    D=[]
    for r in rows:
        c,F=phi(r,PP[id(r)]);y=np.array([i in r['ids'] for i in c])
        if y.any(): D.append((F,y,ws if r['set'] in MINE else 1.0))
    def loss(w):
        L=0;gr=np.zeros_like(w)
        for F,y,a in D:
            z=F@w;z-=z.max();p=np.exp(z);p/=p.sum();q=p*y;qs=q.sum();L-=a*np.log(qs+1e-12);gr+=a*(F.T@(p-q/qs))
        return L+l2*w@w/2,gr+l2*w
    return minimize(loss,np.zeros(NF),jac=True,method='L-BFGS-B',options=dict(maxiter=500)).x
def choose(r,P,w): c,F=phi(r,P);return c[int((F@w).argmax())]
hit=lambda rows,pred:float(np.mean([p in r['ids'] for r,p in zip(rows,pred)]))
TRAIN=('syn','mix','kd','ed','xs','vk','vn','ve');TEST=('kt','et')
lab=[r for r in R if r['set'] in TRAIN and r['y'] in CL];fold=np.random.RandomState(1).randint(0,5,len(lab))
def oof(N,C):
    P=np.zeros((len(lab),len(CL)))
    for k in range(5):
        m=fit([r for r,f in zip(lab,fold) if f!=k],N,C);idx=[i for i,f in enumerate(fold) if f==k];P[idx]=proba(m,[lab[i] for i in idx],N)
    return P
def by(rows,pred,sets):
    o={}
    for s in sets:
        a=[(r,p) for r,p in zip(rows,pred) if r['set']==s]
        if a: o[s]=round(hit([x[0] for x in a],[x[1] for x in a]),3)
    return o
if __name__=='__main__':
    N,C,L2,WS=4096,10,1.0,ENV('WS',3)
    P=oof(N,C);PP={id(r):p for r,p in zip(lab,P)};pred=[None]*len(lab)
    for k in range(5):
        w=train_rank([r for r,f in zip(lab,fold) if f!=k],PP,L2,WS)
        for i,(r,f) in enumerate(zip(lab,fold)):
            if f==k: pred[i]=choose(r,PP[id(r)],w)
    mine=[i for i,r in enumerate(lab) if r['set'] in MINE];real=[i for i,r in enumerate(lab) if r['set'] not in MINE];acc=lambda ix,pr:round(float(np.mean([pr[i] in lab[i]['ids'] for i in ix])),3)
    print('교차검증: 새 방식',by(lab,pred,TRAIN),'지은 문장',acc(mine,pred),'실제 문장',acc(real,pred))
    if '--cv' in sys.argv: sys.exit()
    def export(rows,path):
        w=train_rank(rows,PP,L2,WS);m=fit(rows,N,C)
        W=np.zeros((len(CL),N));b=np.full(len(CL),-20.0)
        for j,k in enumerate(m.classes_): W[k]=m.coef_[j];b[k]=m.intercept_[j]
        # 가중치는 6비트(-31..31)로 줄여 글자 하나에 하나씩 적는다. 교차검증에서 실수 값과 차이가 없었다(quant.py).
        step=round(float(np.abs(W).max()/31),6);Q=np.clip(np.round(W/step),-31,31).astype(int);b=np.round(b,3);w=np.round(w,4)
        A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';code=''.join(A[v+31] for v in Q.T.reshape(-1))
        open(path,'w').write('// scripts/learn/learn.py 가 만든 파일. 손으로 고치지 않는다.\nexport const MODEL = '+json.dumps(dict(n=N,families=CL,generic=GENERIC,step=step,bias=b.tolist(),rank=w.tolist(),w=code),separators=(',',':'))+';\n')
        return Q*step,b,w
    # --folds: 다섯 몫으로 나눠, 몫마다 그 몫을 빼고 학습한 값을 따로 적는다. check.mjs 가 이것으로 브라우저 코드 전체를 학습에 안 쓴 문장으로 잰다.
    if '--folds' in sys.argv:
        for k in range(5): export([r for r,f in zip(lab,fold) if f!=k],f'{DIR}/fold{k}.js')
        json.dump({r['text']:int(f) for r,f in zip(lab,fold)},open(DIR+'/folds.json','w'),ensure_ascii=False);sys.exit()
    out=sys.argv[sys.argv.index('--out')+1] if '--out' in sys.argv else DIR+'/model.js';Wq,b,w=export(lab,out)
    def pq(rows):
        Z=X(rows,N)@Wq.T+b;Z-=Z.max(1,keepdims=True);E=np.exp(Z);return E/E.sum(1,keepdims=True)
    allr=[r for r in R if r['set'] not in TEST];json.dump([[r['text'],choose(r,p,w),[round(float(x),4) for x in p]] for r,p in zip(allr,pq(allr))],open(DIR+'/pred.json','w'),ensure_ascii=False)
    if '--test' in sys.argv:
        te=[r for r in R if r['set'] in TEST];pt=[choose(r,p,w) for r,p in zip(te,pq(te))]
        print('시험: 새 방식',by(te,pt,TEST),round(hit(te,pt),3));print('시험: 옛 규칙',by(te,[r['cur'] for r in te],TEST),round(hit(te,[r['cur'] for r in te]),3))
        json.dump([[r['set'],r['text'],r['ids'],p,r['cur']] for r,p in zip(te,pt)],open(DIR+'/test_pred.json','w'),ensure_ascii=False)
