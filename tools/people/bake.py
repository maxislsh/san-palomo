import json,numpy as np,re,os,sys
D='/tmp/hf/mhd/package/public/data/';T='/tmp/mh/d/'
V0=[];UV=[];F=[];G=[];g=''
for l in open('/tmp/mh/base.obj'):
    s=l.split()
    if not s: continue
    if s[0]=='v': V0.append([float(x) for x in s[1:4]])
    elif s[0]=='vt': UV.append([float(x) for x in s[1:3]])
    elif s[0]=='g': g=s[1]
    elif s[0]=='f': F.append([tuple(int(q or 0)-1 for q in x.split('/')[:2]) for x in s[1:]]);G.append(g)
V0=np.array(V0);UV=np.array(UV);N=len(V0)
def tgt(f):
    d=np.zeros((N,3))
    for l in open(T+'targets/macrodetails/'+f+'.target'):
        s=l.split()
        if len(s)==4 and s[0][0]!='#': d[int(s[0])]=[float(x) for x in s[1:]]
    return d
sk=json.load(open(T+'rigs/default.mhskel'));W=json.load(open(T+'rigs/default_weights.mhw'))['weights'];BN=list(sk['bones']);BI={b:i for i,b in enumerate(BN)}
WM=np.zeros((N,len(BN)))
for b,l in W.items():
    for i,w in l: WM[i,BI[b]]=w
WM/=np.maximum(WM.sum(1,keepdims=True),1e-9)
GB=['root','torso','head','aL','fL','aR','fR','lL','sL','lR','sR'];PAR=[-1,0,1,1,3,1,5,0,7,0,9]
def gmap(b):
    s=b.endswith('.R');b0=b.split('.')[0]
    if re.match('upperarm',b0): return {5 if s else 3:1}
    if re.match('lowerarm|wrist|metacarpal|finger',b0): return {6 if s else 4:1}
    if re.match('upperleg',b0): return {9 if s else 7:1}
    if re.match('lowerleg|foot|toe',b0): return {10 if s else 8:1}
    if re.match('root|pelvis',b0): return {0:1}
    if b0=='spine05': return {0:.55,1:.45}
    if re.match('spine|breast|clavicle|shoulder',b0): return {1:1}
    if b0=='neck01': return {1:.6,2:.4}
    return {2:1}
GM=np.zeros((len(BN),11))
for b in BN:
    for k,v in gmap(b).items(): GM[BI[b],k]=v
def rot(a,b): # поворот a в b
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=a@b;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c)
def axr(ax,t): ax=ax/np.linalg.norm(ax);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def poser(V,hip,REF=None):
    J=lambda b,e='head': V[sk['joints'][b+'____'+e]].mean(0)
    foot=V[[v for f,gg in zip(F,G) if gg=='body' for v,_ in f]][:,1].min()
    hy=J('upperleg01.L')[1]-foot; k=hip/hy if REF is None else REF['k']
    o=np.array([0,-foot,0.]);o[2]=-J('spine05')[2]*1.
    A=lambda p:(p+o)*k
    if REF is None:
        ua=np.linalg.norm(J('upperarm01.L')-J('lowerarm01.L'))*k;fa=np.linalg.norm(J('lowerarm01.L')-J('wrist.L'))*k
        P={}; P[7]=A(J('upperleg01.L'));P[8]=A(J('lowerleg01.L'));P[8][0]=P[7][0]*.96; P[0]=np.array([0,P[7][1]+.03,0]);P[1]=A(J('spine05'));P[1][0]=0;P[2]=A(J('neck01'));P[2][0]=0
        P[3]=A(J('upperarm01.L'));P[4]=P[3]+[.012,-ua,.0]
        for a in (3,4,7,8): P[a+2]=P[a]*[-1,1,1]
        REF=dict(k=k,P=P,ua=ua,fa=fa,foot=(foot+0)*k)
    P=REF['P'];X=[None]*11
    for i in(0,1,2): X[i]=(np.eye(3)*k,o*k)
    # голова и торс: смещение под общий скелет
    for i,b in((2,'neck01'),(1,'spine05')): d=P[i]-A(J(b));d[0]=0;X[i]=(np.eye(3)*k,o*k+d*(1 if i==2 else 1))
    X[0]=(np.eye(3)*k,o*k)
    M={}
    for s,q in(('.L',0),('.R',2)):
        sh,el,wr=J('upperarm01'+s),J('lowerarm01'+s),J('wrist'+s)
        def seg(a,b,pa,pb): R=rot(b-a,pb-pa);L=np.linalg.norm(pb-pa)/np.linalg.norm(b-a)/k;u=(b-a)/np.linalg.norm(b-a);S=np.eye(3)*k+(L-1)*k*np.outer(u,u);return (R@S,pa-R@S@a)
        X[3+q]=seg(sh,el,P[3+q],P[4+q]);down=P[4+q]+np.array([0.0,-REF['fa'],.012]);X[4+q]=seg(el,wr,P[4+q],down)
        hj,kn,an=J('upperleg01'+s),J('lowerleg01'+s),J('foot'+s)
        X[7+q]=seg(hj,kn,P[7+q],P[8+q]);ank=P[8+q].copy();ank[1]=A(an)[1];ank[0]*=1.03;ank[2]=P[8+q][2]-.03;X[8+q]=seg(kn,an,P[8+q],ank)
        # стопа ровно: без наклона голени
        R=np.eye(3)*k;M['foot'+s]=(R,ank-R@an)
        # пальцы согнуты
        kn2,kn5=J('finger2-1'+s),J('finger5-1'+s);n=np.cross(kn2-wr,kn5-wr);n*= -1 if s=='.L' else 1
        for f in range(1,6):
            pr=X[4+q]
            for j,t in enumerate([.45,.6,.4] if f>1 else [.15,.25,.35],1):
                b=f'finger{f}-{j}{s}';h,tl=J(b),J(b,'tail');ax=np.cross(tl-h,n if s=='.L' else n);
                R=axr(ax,-t if CURL>0 else t);pr=(pr[0]@R,pr[0]@(h-R@h)+pr[1]);M[b]=pr
    Mb=[]
    for b in BN:
        s=b[-2:]
        if b in M: Mb.append(M[b]);continue
        if re.match('toe',b): Mb.append(M['foot'+s]);continue
        w=GM[BI[b]];Mb.append((sum(w[i]*X[i][0] for i in range(11) if w[i]),sum(w[i]*X[i][1] for i in range(11) if w[i])))
    RR=np.array([m[0] for m in Mb]);TT=np.array([m[1] for m in Mb])
    def ap(p,w): return np.einsum('ij,jkl,il->ik',w,RR,p)+w@TT
    return ap,REF
CURL=-1
def load(p):
    j=json.load(open(D+'proxies/'+p));n=len(j['vertices'])//3;m=j['metadata'];fa=j['faces'];uv=np.array(j['uvs'][0]).reshape(-1,2);i=0;FF=[]
    while i<len(fa):
        t=fa[i];q=4 if t&1 else 3;a=fa[i+1:i+1+q];i+=1+q
        if t&2:i+=1
        if t&4:i+=1
        u=[0]*q
        if t&8:u=fa[i:i+q];i+=q
        if t&16:i+=1
        if t&32:i+=q
        if t&64:i+=1
        if t&128:i+=q
        FF.append(list(zip(a,u)))
    r=j.get('ref_vIdxs') or m['ref_vIdxs'];w=j.get('weights') or m['weights'];o=j.get('offsets') or m['offsets']
    return dict(n=n,ref=np.array(r),w=np.array(w),off=np.array(o),F=FF,uv=uv,dele=np.array(m['deleteVerts']))
fit=lambda c,V: (V[c['ref']]*c['w'][:,:,None]).sum(1)+c['off']
def wfit(c): w=(WM[c['ref']]*c['w'][:,:,None]).sum(1);w=np.maximum(w,0);return w/w.sum(1,keepdims=True)
