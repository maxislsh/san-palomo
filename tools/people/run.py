import sys;sys.path.insert(0,'/tmp/bk');exec(open('/tmp/bk/bake.py').read())
OUT={}
SEX={'m':dict(hip=.93,base=['caucasian-male-young','universal-male-young-averagemuscle-averageweight'],t={'fat':[('universal-male-young-averagemuscle-maxweight',1),('universal-male-young-averagemuscle-averageweight',-1)],'mus':[('universal-male-young-maxmuscle-averageweight',1),('universal-male-young-averagemuscle-averageweight',-1)],'thin':[('universal-male-young-averagemuscle-minweight',1),('universal-male-young-averagemuscle-averageweight',-1)],'afr':[('african-male-young',1),('caucasian-male-young',-1)],'asi':[('asian-male-young',1),('caucasian-male-young',-1)],'old':[('caucasian-male-old',1),('caucasian-male-young',-1)]},
 top={'tee':'male_casualsuit06','long':'male_casualsuit02','shirt':'male_casualsuit03','jacket':'male_casualsuit05','suit':'male_elegantsuit01','work':'male_worksuit01'},shoes={'lea':'shoes01','sne':'shoes05'},hair=['short01','short02','short03','short04','afro01']),
'f':dict(hip=.885,base=['caucasian-female-young','universal-female-young-averagemuscle-averageweight'],t={'fat':[('universal-female-young-averagemuscle-maxweight',1),('universal-female-young-averagemuscle-averageweight',-1)],'mus':[('universal-female-young-maxmuscle-averageweight',1),('universal-female-young-averagemuscle-averageweight',-1)],'thin':[('universal-female-young-averagemuscle-minweight',1),('universal-female-young-averagemuscle-averageweight',-1)],'afr':[('african-female-young',1),('caucasian-female-young',-1)],'asi':[('asian-female-young',1),('caucasian-female-young',-1)],'old':[('caucasian-female-old',1),('caucasian-female-young',-1)]},
 top={'tee':'female_casualsuit01','shorts':'female_casualsuit02','suit':'female_elegantsuit01','sport':'female_sportsuit01','shirt':'male_casualsuit03','jacket':'male_casualsuit05','long':'male_casualsuit02'},shoes={'lea':'shoes01','sne':'shoes05'},hair=['bob01','bob02','long01','ponytail01','Braid01','afro01','short03'])}
ST={}
def comp(n,FF):
    p=list(range(n))
    def f(x):
        while p[x]!=x:p[x]=p[p[x]];x=p[x]
        return x
    for q in FF:
        a=f(q[0][0])
        for v,_ in q[1:]:p[f(v)]=a
    return np.array([f(i) for i in range(n)])
BF=[(f) for f,gg in zip(F,G) if gg=='body'];BV=np.array(sorted({v for f in BF for v,_ in f}))
for s,S in SEX.items():
    base=V0+sum(tgt(t) for t in S['base']);shapes={'base':base};
    for k,l in S['t'].items(): shapes[k]=base+sum(tgt(t)*c for t,c in l)
    ap,REF=poser(base,S['hip']);P_={k:poser(v,S['hip'],REF)[0] for k,v in shapes.items()}
    OUT[s]={'bones':[list(map(float,REF['P'][i])) for i in range(11)],'pieces':{}}
    posed={k:P_[k](v,WM) for k,v in shapes.items()};waist=OUT[s]['bones'][1][1]+.02
    bw=WM@GM
    def emit(name,vp,w,FF,uv,cell,kind,sel=None):
        # вершины по парам (позиция, uv)
        M={};idx=[];src=[];us=[]
        for q in FF:
            if sel is not None and not sel(q): continue
            r=[]
            for v,u in q:
                if (v,u) not in M: M[(v,u)]=len(src);src.append(v);us.append(uv[u])
                r.append(M[(v,u)])
            idx+= [r[0],r[1],r[2]]+([r[0],r[2],r[3]] if len(r)==4 else [])
        if not idx: return
        src=np.array(src);ww=w[src]
        OUT[s]['pieces'][name]=dict(cell=cell,kind=kind,idx=idx,src=src,uv=np.array(us),w=ww,pos={k:vp[k][src] for k in vp})
    dom=bw.argmax(1);headv=dom==2
    emit('head',posed,bw,BF,UV,'skin','skin',lambda q:all(headv[v] for v,_ in q))
    nh=lambda q:not all(headv[v] for v,_ in q)
    done={}
    for t,f in S['top'].items():
        c=load(f'clothes/{f}/{f}.json');w=wfit(c);vp={k:P_[k](fit(c,shapes[k]),w) for k in shapes};cc=comp(c['n'],c['F']);y=vp['base'][:,1]
        # верх и низ: по связным кускам
        bot=np.zeros(c['n'],bool)
        for r in np.unique(cc):
            m=cc==r;gw=(w@GM)[m].mean(0);bot[m]=gw[[7,8,9,10]].sum()>.35 if t!='work' else gw[[7,8,9,10]].sum()>.12
        print(s,t,'top',(~bot).sum(),'bot',bot.sum(),'yt',y[~bot].min().round(2) if (~bot).any() else None,'yb',y[bot].max().round(2) if bot.any() else None,'comps',len(np.unique(cc)))
        gb=w@GM;emit('T_'+t,vp,gb,c['F'],c['uv'],f,'top',lambda q:not bot[q[0][0]]);emit('B_'+t,vp,gb,c['F'],c['uv'],f,'bot',lambda q:bot[q[0][0]])
        dl=c['dele']>0;pb=posed['base'][:,1];up=lambda q:np.mean([pb[v] for v,_ in q])>waist or max(bw[q[0][0]][[3,4,5,6]])>.3
        emit('TS_'+t,posed,bw,BF,UV,'skin','skin',lambda q:nh(q) and up(q) and not all(dl[v] for v,_ in q));emit('BS_'+t,posed,bw,BF,UV,'skin','skin',lambda q:nh(q) and not up(q) and not all(dl[v] for v,_ in q) and pb[q[0][0]]>.1)
    if s=='m': # шорты и майка: тело под ними
        emit('leg',posed,bw,BF,UV,'skin','skin',lambda q:nh(q) and .09<pb[q[0][0]]<.62 and dom[q[0][0]] in(7,8,9,10));
    emit('arm',posed,bw,BF,UV,'skin','skin',lambda q:nh(q) and pb[q[0][0]]>.0 and bw[q[0][0]][[3,4,5,6]].sum()>.12)
    for t,f in S['shoes'].items():
        c=load(f'clothes/{f}/{f}.json');w=wfit(c);vp={k:P_[k](fit(c,shapes[k]),w) for k in shapes};emit('S_'+t,vp,w@GM,c['F'],c['uv'],f,'shoe')
    for f in S['hair']:
        c=load(f'hair/{f}/{f}.json');w=wfit(c);w=w*0+WM[7000]*0;w[:,BI['head']]=1;vp={k:P_[k](fit(c,shapes[k]),w) for k in shapes};emit('H_'+f,vp,w@GM,c['F'],c['uv'],f,'hair')
    for nme,p,cell,kd in(('eyes','eyes/Low-Poly/Low-Poly.json','eye','eye'),('brow','eyebrows/eyebrow001/eyebrow001.json' if s=='m' else 'eyebrows/eyebrow010/eyebrow010.json','brow_'+s,'brow')):
        c=load(p);w=wfit(c)*0;w[:,BI['head']]=1;vp={k:P_[k](fit(c,shapes[k]),w) for k in shapes};emit(nme,vp,w@GM,c['F'],c['uv'],cell,kd)
    print(s,'bones',np.round(OUT[s]['bones'],3).tolist(),'top y',posed['base'][BV][:,1].max())
import pickle;pickle.dump(OUT,open('/tmp/bk/out.pkl','wb'))
for s in OUT: print(s,{k:(len(p['src']),len(p['idx'])//3) for k,p in OUT[s]['pieces'].items()})
