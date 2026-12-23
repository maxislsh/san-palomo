from PIL import Image,ImageDraw,ImageFilter;import numpy as np,pickle,sys
D='/tmp/hf/mhd/package/public/data/';O=pickle.load(open('/tmp/bk/out.pkl','rb'))
C=lambda f:D+f'proxies/clothes/{f}/textures/{f}_diffuse.png';H=lambda f:D+f'proxies/hair/{f}/textures/{f}_diffuse.png';S=lambda a,b:D+f'skins/{a}/textures/{b}_diffuse.png'
import glob
def sk(d): return [x for x in sorted(glob.glob(D+f'skins/{d}/textures/*.png'),key=len)][0]
cells=[sk('young_caucasian_male'),sk('young_asian_male'),sk('young_african_male'),sk('old_caucasian_male'),sk('young_caucasian_female'),sk('young_asian_female'),sk('young_african_female'),sk('old_caucasian_female')]
cl=['male_casualsuit06','male_casualsuit02','male_casualsuit03','male_casualsuit05','male_elegantsuit01','male_worksuit01','female_casualsuit01','female_casualsuit02','female_elegantsuit01','female_sportsuit01','shoes01','shoes05']
hr=['short01','short02','short03','short04','afro01','bob01','bob02','long01','ponytail01','Braid01']
CELL={};A=np.zeros((2048,4096,4),np.uint8)
def put(i,a): y,x=i//8*512,i%8*512;A[y:y+512,x:x+512]=a
def img(f): return np.array(Image.open(f).convert('RGBA').resize((512,512),Image.LANCZOS))
USE=['head','arm','leg','TS_tee','TS_long','TS_shirt','TS_jacket','TS_suit','TS_shorts','TS_work','BS_shorts','BS_suit','BS_tee']
UM={}
for s in O:
    m=Image.new('L',(512,512));d=ImageDraw.Draw(m)
    for n in USE:
        p=O[s]['pieces'].get(n)
        if p:
            for q in p['uv'][np.array(p['idx']).reshape(-1,3)]*[512,-512]+[0,512]: d.polygon([tuple(v) for v in q],fill=255)
    UM[s]=np.array(m.filter(ImageFilter.MaxFilter(7)))>0
for i,f in enumerate(cells):
    a=img(f);a[...,3]=255;u=UM['m' if i<4 else 'f'];a[~u]=np.median(a[u],0);put(i,a)
def lum(a): a=a[...,:3].astype(float)/255;return a@[.299,.587,.114]
def mask(pieces,cell):
    m={}
    for s in O:
        for n,p in O[s]['pieces'].items():
            if p['cell']!=cell or p['kind'] not in pieces: continue
            k=p['kind']
            if k not in m: m[k]=Image.new('L',(512,512));
            d=ImageDraw.Draw(m[k]);t=p['uv'][np.array(p['idx']).reshape(-1,3)]*[512,-512]+[0,512]
            for q in t: d.polygon([tuple(v) for v in q],fill=255)
    return {k:np.array(v.filter(ImageFilter.MaxFilter(5)))>0 for k,v in m.items()}
INFO={}
for i,c in enumerate(cl,8):
    a=img(C(c) if 'shoes' not in c else C(c));l=lum(a);ao=1.
    try: ao=lum(img(C(c).replace('_diffuse','_ao')))
    except Exception: pass
    out=a.copy();g=l.copy();M=mask({'top','bot','shoe'},c)
    for k,m in M.items():
        if k=='shoe': continue
        v=l[m]; me=np.median(v)
        if c=='male_elegantsuit01' or c=='female_elegantsuit01':
            x=np.where(l<.42,np.clip(l/max(me,.02)*.72,0,1),l)
        elif k=='bot': x=np.clip(.62*np.maximum(l/me,0)**.65,0,1)
        else: x=np.clip(l/me*.78,0,1)**.9
        g=np.where(m,x,g);INFO[c+k]=round(float(me),3)
    if 'shoes' in c:
        g=np.clip(l/np.median(l[M['shoe']])*.8,0,1);INFO[c]=float(np.median(l[M['shoe']]))
    g=np.clip(g*(1-.6*(1-ao)),0,1);out[...,:3]=(g*255)[...,None];out[...,3]=255;put(i,out);CELL[c]=i
for i,h in enumerate(hr,20):
    f=glob.glob(D+f'proxies/hair/{h}/textures/*_diffuse.png')[0];a=img(f);al=a[...,3]>60;l=lum(a);me=np.median(l[al]);g=np.clip(l/me*.62,0,1)**.8;a[...,:3]=(g*255)[...,None]
    # цвет под прозрачным: средний, чтобы не было каймы
    a[...,:3][~al]=int(.5*255);put(i,a);CELL[h]=i;INFO[h]=round(float(me),3)
e=np.zeros((512,512,4),np.uint8);r=lambda f:np.array(Image.open(f).convert('RGBA').resize((256,256),Image.LANCZOS))
e[:256,:256]=r(D+'proxies/eyes/Low-Poly/textures/brown_eye.png');e[:256,256:]=r(D+'proxies/eyes/Low-Poly/textures/blue_eye.png')
for x,b in((0,'001'),(256,'010')):
    q=r(D+f'proxies/eyebrows/eyebrow{b}/textures/eyebrow{b}.png');q[...,:3]=150;e[256:,x:x+256]=q
e[:256,:,3]=255;put(30,e)
rs=np.random.RandomState(1);n=rs.randint(225,256,(512,512));w=np.full((512,512,4),255,np.uint8);w[...,:3]=n[...,None];put(31,w)
def noem(ci,x0,y0,x1,y1):
    y,x=ci//8*512,ci%8*512;q=A[y+y0:y+y1,x+x0:x+x1,0];m=np.array(Image.fromarray(q).filter(ImageFilter.MedianFilter(35)).filter(ImageFilter.GaussianBlur(3))).astype(float);n=np.random.RandomState(2).normal(0,5,q.shape);yy,xx=np.mgrid[0:q.shape[0],0:q.shape[1]];w=np.clip(np.minimum(np.minimum(xx,q.shape[1]-xx),np.minimum(yy,q.shape[0]-yy))/8,0,1);r=np.clip(q*(1-w)+(m+n)*w,0,255);A[y+y0:y+y1,x+x0:x+x1,:3]=r[...,None]
q=A[512:1024,1024:1536];m_=np.array(Image.fromarray(q[...,0]).filter(ImageFilter.MedianFilter(21)));q[...,:3]=(q[...,0]*.35+m_*.65)[...,None].astype(np.uint8)
noem(9,215,5,330,125);noem(14,320,25,460,175);noem(15,320,25,460,175);noem(8,0,60,340,150)
Image.fromarray(A).save('/tmp/bk/atlas.webp',quality=86,method=4,exact=True);Image.fromarray(A).convert('RGB').resize((1600,800)).save('/tmp/bk/atlas.jpg');print(CELL,INFO)
im=Image.fromarray(A[:,:,3]).resize((800,400));im.save('/tmp/bk/al.png');pickle.dump(CELL,open('/tmp/bk/cell.pkl','wb'))
