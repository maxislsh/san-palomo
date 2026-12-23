import numpy as np;from PIL import Image,ImageDraw,ImageFilter
r=np.random.RandomState(3);Z=2;im=Image.new('RGBA',(1024*Z,1024*Z),(0,0,0,0));d=ImageDraw.Draw(im);U=512*Z
def leaf(x,y,a,L,w,c,vein=True,dr=d):
    n=9;p=[];q=[]
    for i in range(n+1):
        t=i/n;W=w*np.sin(np.pi*t**.8)*(1-.25*t);cx=x+np.cos(a)*L*t;cy=y+np.sin(a)*L*t+0;p.append((cx-np.sin(a)*W,cy+np.cos(a)*W));q.append((cx+np.sin(a)*W,cy-np.cos(a)*W))
    c2=tuple(int(v*.8) for v in c);m=[(x+np.cos(a)*L*i/n,y+np.sin(a)*L*i/n) for i in range(n+1)]
    dr.polygon(p+m[::-1],fill=c+(255,));dr.polygon(q+m[::-1],fill=c2+(255,))
    if vein: dr.line([m[0],m[-1]],fill=tuple(min(255,int(v*1.25)) for v in c)+(255,),width=2)
def gc(b,j=.18):
    k=b*(1+r.uniform(-j,j));return tuple(int(np.clip(v*k*(1+r.uniform(-.06,.06)),0,255)) for v in(104,132,58))
# пальмовый лист: 0..1024 x 0..512
cy=256*Z
for i in range(120):
    t=i/120;x=(20+t*960)*Z;L=(np.sin(np.pi*min(1,t*.86+.12))*205+18)*Z
    for s in(-1,1):
        a=s*(1.12-.62*t+r.uniform(-.09,.09));leaf(x,cy,a,L*r.uniform(.86,1.04),7.5*Z,gc(.72+.35*r.rand()),False)
for t in np.linspace(0,1,200): x=(4+t*1000)*Z;w=(6*(1-t)+1.2)*Z;d.ellipse([x-w,cy-w,x+w,cy+w],fill=(150,140,78,255))
# ветка с листьями: 0..512 x 512..1024
cx,cy=256*Z,768*Z
for k in range(9):
    a=k/9*2*np.pi+r.uniform(-.3,.3);L=r.uniform(120,190)*Z;d.line([(cx,cy),(cx+np.cos(a)*L,cy+np.sin(a)*L)],fill=(84,66,44,255),width=3*Z)
N=330
for i in range(N):
    t=i/N;R=(1-t*.75)*205*Z*np.sqrt(r.rand()*.75+.25*(1-t));a=r.uniform(0,2*np.pi);x=cx+np.cos(a)*R;y=cy+np.sin(a)*R;leaf(x,y,a+r.uniform(-1.1,1.1),r.uniform(26,42)*Z,r.uniform(7,11)*Z,gc(.5+.62*t))
# хвоя: 512..1024 x 512..768 ветка; 768..1024 кора
cy=640*Z
def needles(x0,y0,x1,y1,n,L):
    a0=np.arctan2(y1-y0,x1-x0);d.line([(x0,y0),(x1,y1)],fill=(92,70,48,255),width=3*Z)
    for i in range(n):
        t=r.rand();x=x0+(x1-x0)*t;y=y0+(y1-y0)*t;s=r.choice([-1,1]);a=a0+s*r.uniform(.4,1.1);l=L*r.uniform(.7,1.1);k=.45+.5*r.rand();c=tuple(int(v*k) for v in(88,124,74));d.line([(x,y),(x+np.cos(a)*l,y+np.sin(a)*l)],fill=c+(255,),width=int(1.8*Z))
for i in range(13):
    t=i/13;x=(524+t*400)*Z;L=(1-t*.72)*150*Z
    for s in(-1,1): a=s*(.95-.3*t);needles(x,cy,x+np.cos(a)*L*.8,cy+np.sin(a)*L*.72,int(110*(1-t*.5)),20*Z)
needles(520*Z,cy,1000*Z,cy,300,24*Z)
b=np.array(Image.open('bark.webp').convert('RGB').resize((512*Z,256*Z)))[...,2].astype(float)
B=np.clip((b[...,None]/128)**1.6*np.array([118,98,76]),0,255);im.paste(Image.fromarray(np.dstack([B,np.full(b.shape,255)]).astype(np.uint8),'RGBA'),(512*Z,768*Z))
A=np.array(im.resize((1024,1024),Image.LANCZOS)).astype(float)
# цвет под прозрачным: размытый, без тёмной каймы
al=A[...,3:]/255;pm=A[...,:3];acc=pm*al;w=al.copy();I=lambda x:np.dstack([np.array(Image.fromarray((x[...,i]*(1 if x.max()>2 else 255)).clip(0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(9))) for i in range(x.shape[2])])
f=I(acc).astype(float)/np.maximum(I(np.repeat(w,3,2)).astype(float)/255,.004);raw=np.where(al>.5,pm,np.clip(f,0,255));Image.fromarray(np.dstack([raw,A[...,3]]).astype(np.uint8),'RGBA').save('leaf.webp',quality=86,exact=True,method=5)
bg=Image.new('RGB',(1024,1024),(170,200,230));q=Image.open('leaf.webp');bg.paste(q,(0,0),q);bg.save('leaf.jpg')
