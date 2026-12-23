# бесшовные детальные текстуры: R,G — нормаль, B — яркость (128 = без изменений), A нет; шероховатость считается из яркости
import numpy as np;from PIL import Image
S=1024
def fbm(seed,beta,lo=1,hi=512,asp=1.):
    r=np.random.RandomState(seed);f=np.fft.fft2(r.normal(size=(S,S)));k=np.fft.fftfreq(S)*S;kx,ky=np.meshgrid(k,k*asp);q=np.hypot(kx,ky);q[0,0]=1;a=q**(-beta/2)*(q>=lo)*(q<=hi);n=np.real(np.fft.ifft2(f*a));return (n-n.mean())/n.std()
def blur(a,s):
    k=np.fft.fftfreq(S);kx,ky=np.meshgrid(k,k);return np.real(np.fft.ifft2(np.fft.fft2(a)*np.exp(-2*(np.pi*s)**2*(kx**2+ky**2))))
def vor(seed,n,jit=1.):
    r=np.random.RandomState(seed);g=S/n;P=(np.stack(np.meshgrid(np.arange(n),np.arange(n)),-1)+.5+(r.rand(n,n,2)-.5)*jit)*g;V=r.rand(n,n)
    yy,xx=np.mgrid[0:S,0:S];ci=(xx/g).astype(int);cj=(yy/g).astype(int);d1=np.full((S,S),1e9);d2=d1.copy();v=np.zeros((S,S))
    for a in(-1,0,1):
        for b in(-1,0,1):
            i=(ci+a)%n;j=(cj+b)%n;p=P[j,i];dx=(p[...,0]-xx+S/2)%S-S/2;dy=(p[...,1]-yy+S/2)%S-S/2;d=np.hypot(dx,dy);m=d<d1;d2=np.where(m,d1,np.minimum(d2,d));v=np.where(m,V[j,i],v);d1=np.where(m,d,d1)
    return d1/g,(d2-d1)/g,v
def save(n,h,alb,k):
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*k;gy=(np.roll(h,-1,0)-np.roll(h,1,0))*k;l=np.sqrt(gx*gx+gy*gy+1);alb=alb-alb.mean()
    o=np.stack([-gx/l*.5+.5,gy/l*.5+.5,np.clip(.5+alb,0,1)],-1);Image.fromarray((o*255).round().astype(np.uint8)).resize((SZ,SZ),Image.LANCZOS).save(n+'.webp',quality=88,method=5);print(n,alb.std().round(3))
SZ=512
# асфальт: щебень в битуме, трещины, пятна
d,e,v=vor(1,150,1);d2,e2,v2=vor(2,70,1);st=np.clip(e*3,0,1)*(v>.35);h=blur(st*(.5+v*.5),.8)+.6*blur(np.clip(e2*3,0,1)*(v2>.75),1);cr=np.abs(fbm(5,2.6,2,90));cr=np.exp(-(cr/.012)**2);cr*=np.clip(fbm(6,3,1,6)-.3,0,1);cr=blur(cr,.9)
save('asphalt',h-cr*2,(v-.5)*.26*st+(v2-.5)*.16*(v2>.75)+fbm(3,2.2,1,40)*.028-cr*.4+fbm(4,0,60,512)*.03,1.5)
# бетон, штукатурка
n=fbm(10,2.,2,400);p=vor(11,60,1);pit=np.clip(1-p[0]*5,0,1)*(p[2]>.8);save('plaster',n*.35+fbm(12,1.2,30,300)*.22-pit*1.2,fbm(13,2.6,1,60)*.045+fbm(14,.8,40,400)*.022-blur(pit,1)*.2,.9)
# песок
w=np.sin((np.mgrid[0:S,0:S][0]/S*TAU*14 if False else np.mgrid[0:S,0:S][0]/S*2*np.pi*13)+fbm(20,3.2,1,9)*1.5);save('sand',blur(w,2)*.55+fbm(21,.6,60,512)*.25+fbm(22,2.4,1,30)*.6,w*.022+fbm(23,2.4,1,40)*.035+fbm(24,0,120,512)*.045,1.1)
# скала
h=0;al=0
for i,(lo,hi,am) in enumerate([(2,14,1.),(5,40,.6),(14,120,.35),(40,400,.18)]):
    r_=1-np.abs(fbm(30+i,2.2,lo,hi));h=h+r_*am;al=al+r_*am*.045
st=np.sin(np.mgrid[0:S,0:S][0]/S*2*np.pi*11+fbm(36,3,1,12)*2.6);h=h+st*.35;save('rock',h*3.2,al+st*.03+fbm(33,2,2,200)*.03,1.0)
# трава: десятки тысяч травинок с тенями
r=np.random.RandomState(7);from PIL import ImageDraw
big=S*2;im=Image.new('F',(big,big),0);al=Image.new('F',(big,big),.18);di=ImageDraw.Draw(im);da=ImageDraw.Draw(al)
N=46000
for i in range(N):
    x,y=r.rand(2)*big;L=r.uniform(26,72);a=r.uniform(0,2*np.pi);b=a+r.uniform(-.7,.7);t=i/N;c=.16+t*.5+r.uniform(-.13,.16);w=r.randint(2,6);pts=[(x,y),(x+np.cos(a)*L*.5,y+np.sin(a)*L*.5),(x+np.cos(a)*L*.5+np.cos(b)*L*.5,y+np.sin(a)*L*.5+np.sin(b)*L*.5)]
    for ox in((0,) if 80<x<big-80 else(-big,0,big)):
        for oy in((0,) if 80<y<big-80 else(-big,0,big)):
            q=[(u+ox,v+oy) for u,v in pts];di.line(q,fill=t*1.0+r.uniform(0,.2),width=w);da.line(q,fill=c,width=w)
H=np.array(im.resize((S,S),Image.BOX));A=np.array(al.resize((S,S),Image.BOX));SZ=512;save('grass',blur(H,.6)*2.2,(A-A.mean())*.95+fbm(8,2.4,1,8)*.02,1.3)
# кора
f=fbm(40,1.6,2,300,.18);rd=np.abs(fbm(41,2,3,60,.16));save('bark',(f*.7-np.exp(-rd*7)*1.6).T,(f*.06-np.exp(-rd*8)*.2).T,1.)
