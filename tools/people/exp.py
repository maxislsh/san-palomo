import pickle,numpy as np,json
O=pickle.load(open('out.pkl','rb'));C=pickle.load(open('cell.pkl','rb'));R={}
SKC=0
for s in O:
    R[s]={'bones':O[s]['bones'],'p':{}}
    nb={}
    for n,p in O[s]['pieces'].items():
        if n in('T_sport','TS_sport','BS_sport','B_long','B_shirt','B_jacket','BS_long','BS_shirt','BS_jacket','T_long' if 0 else ''): continue
        if s=='f' and n in('B_tee_',): continue
        pos=p['pos']['base'];src=p['src'];idx=np.array(p['idx']).reshape(-1,3);m=src.max()+1
        N=np.zeros((m,3));a,b,c=[pos[idx[:,k]] for k in range(3)];fn=np.cross(b-a,c-a)
        for k in range(3): np.add.at(N,src[idx[:,k]],fn)
        nm=N[src];nm/=np.maximum(np.linalg.norm(nm,axis=1,keepdims=True),1e-9)
        w=p['w'];hw=w[:,2];f=np.clip((hw-.6)/.38,0,1);f=f*f*(3-2*f)
        T=['fat','mus']+(['afr','asi','old'] if n=='head' or p['kind'] in('eye','brow','hair') else [])
        tg=[np.round((p['pos'][t]-pos)*(f[:,None] if t in('afr','asi','old') else 1)*16000).astype(int).tolist() for t in T]
        o=np.argsort(-w,1)[:,:3];ww=np.take_along_axis(w,o,1);ww/=ww.sum(1,keepdims=True)
        uv=p['uv'].copy();cell=C.get(p['cell'],{'skin':-1,'eye':30,'brow_m':30,'brow_f':30}.get(p['cell']))
        if p['cell']=='eye': uv=uv*.5+[0,.5]
        if p['cell'].startswith('brow'): uv=uv*.5+[0 if s=='m' else .5,0]
        raw=[]
        R[s]['p'][n]=dict(cell=cell,kind=p['kind'],pos=pos.round(5).tolist(),nrm=nm.round(3).tolist(),uv=uv.round(5).tolist(),idx=idx.ravel().tolist(),T=T,tg=tg,bi=o.tolist(),bw=ww.round(4).tolist())
json.dump(R,open('pieces.json','w'));print({s:list(R[s]['p']) for s in R})
