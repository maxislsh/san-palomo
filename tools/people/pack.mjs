import fs from 'fs';import {MeshoptSimplifier as S} from './mo/node_modules/meshoptimizer/index.js';await S.ready;
const R=JSON.parse(fs.readFileSync('/tmp/bk/pieces.json'));const ch=[];let off=0;const H={};const push=a=>{const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength);const pad=(4-b.length%4)%4;ch.push(b,Buffer.alloc(pad));const o=off;off+=b.length+pad;return o};
const Q={head:[4600,1000],arm:[1500,260],leg:[700,200],top:[2000,420],bot:[1000,260],shoe:[800,160],hair:[2600,700],TS:[1700,320],BS:[900,160],eye:[172,172],brow:[192,0]};
let tot={};for(const s in R){H[s]={bones:R[s].bones,p:{}};tot[s]={};for(const n in R[s].p){const p=R[s].p[n],q=Q[n]||(n.startsWith('TS_')?Q.TS:n.startsWith('BS_')?Q.BS:Q[p.kind]);
 let P=new Float32Array(p.pos.flat()),I=new Uint32Array(p.idx);const N=P.length/3;
 const at=new Float32Array(N*5);for(let i=0;i<N;i++){at.set(p.nrm[i],i*5);at.set(p.uv[i],i*5+3)}
 const simp=(I,t,e,fl)=>t*3>=I.length?I:S.simplifyWithAttributes(I,P,3,at,5,[.35,.35,.35,.6,.6],null,t*3,e,fl)[0];
 let A=simp(I,q[0],.03,[]);let B=q[1]?simp(A,q[1],p.kind==='hair'?.5:.25,[]):new Uint32Array(0);if(q[1]&&B.length>q[1]*3*1.6&&n!=='eyes'){const c=S.simplifySloppy(A,P,3,null,q[1]*3,.4)[0];if(c.length)B=c}
 const mp=new Int32Array(N).fill(-1),L=[];for(const i of A)if(mp[i]<0){mp[i]=L.length;L.push(i)}const M=L.length,a=x=>new Uint16Array(x.map?Array.from(x,i=>mp[i]):0);
 const ps=new Int16Array(M*3),nr=new Int8Array(M*4),uv=new Uint16Array(M*2),bi=new Uint8Array(M*4),bw=new Uint8Array(M*4),tg=new Int16Array(M*3*p.T.length);let bad=0;
 L.forEach((o,k)=>{for(let c=0;c<3;c++){ps[k*3+c]=Math.round(p.pos[o][c]*16000);nr[k*4+c]=Math.round(p.nrm[o][c]*127);bi[k*4+c]=p.bi[o][c];bw[k*4+c]=Math.round(p.bw[o][c]*255);p.T.forEach((_,t)=>tg[(t*M+k)*3+c]=p.tg[t][o][c])}for(let c=0;c<2;c++){let v=p.uv[o][c];if(v<0||v>1)bad++;uv[k*2+c]=Math.round(Math.min(1,Math.max(0,v))*65535)}});
 H[s].p[n]={c:p.cell,n:M,T:p.T,a:[push(a(A)),A.length],b:[push(a(B)),B.length],ps:push(ps),nr:push(nr),uv:push(uv),bi:push(bi),bw:push(bw),tg:push(tg)};tot[s][n]=[M,A.length/3,B.length/3,bad]}}
const h=Buffer.from(JSON.stringify(H)),hp=Buffer.alloc((4-(h.length+4)%4)%4,32),l=Buffer.alloc(4);l.writeUInt32LE(h.length+hp.length);fs.writeFileSync('/tmp/bk/people.bin',Buffer.concat([l,h,hp,...ch]));console.log(tot,off);
