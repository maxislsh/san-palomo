'use strict';
/* Картинка: сцена рисуется в буфер, поверх идут мягкие тени в углах, свечение, лучи солнца, дымка, цвет и размытие.
   Уровни: 2 — всё, 1 — свечение и цвет, 0 — почти как есть */
const GFX = {
  ok: false, w: 0, h: 0, k: 1, spd: 0, dof: 0, noise: 0,
  get lv() { return Math.min(OPT.fx ?? (TOUCH ? 1 : 2), this.k); },
  init() {
    this.k = 2; if (!R3.capabilities.isWebGL2) return; const V = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', U = (o = {}) => { const r = {}; for (const k in o) r[k] = { value: o[k] }; return r; };
    const mk = (f, u, add) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: 'varying vec2 u;\n' + f, uniforms: U(u), depthTest: false, depthWrite: false, toneMapped: false, transparent: !!add, blending: add ? THREE.AdditiveBlending : THREE.NoBlending });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2)); this.q = new THREE.Mesh(g); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q); this.c = new THREE.Camera();
    const Z = 'uniform sampler2D d;uniform vec2 nf;float Z(vec2 p){float v=texture2D(d,p).x;return nf.x*nf.y/(nf.y-v*(nf.y-nf.x));}\n';
    this.mAO = mk(Z + `uniform vec2 tn,px;const float N=11.;vec3 P(vec2 p){return vec3((p*2.-1.)*tn,-1.)*Z(p);}
      void main(){float z=Z(u);if(z>140.){gl_FragColor=vec4(1.);return;}vec3 p=P(u),a=P(u+vec2(px.x,0.))-p,b=p-P(u-vec2(px.x,0.)),c=P(u+vec2(0.,px.y))-p,e=p-P(u-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
      vec2 q=mod(floor(gl_FragCoord.xy),4.);float r0=fract(52.9829189*fract(dot(q,vec2(.06711056,.00583715))*17.)),s=0.,R=min(.95/(z*tn.y*2.),.16);
      for(float i=0.;i<N;i++){float k=(i+r0+.3)/N,t=(i+r0)*2.39996*1.7+r0*6.283;vec3 v=P(u+vec2(cos(t)*tn.y/tn.x,sin(t))*R*k)-p;float l=dot(v,v);s+=max(dot(v,n)-.012-.0016*z,0.)/(l+.05)*step(l,2.6);}
      float o=clamp(1.-s*1.15/N,0.,1.);gl_FragColor=vec4(mix(o,1.,smoothstep(70.,140.,z)));}`, { d: null, nf: null, tn: new THREE.Vector2(), px: new THREE.Vector2() });
    this.mBl = mk(Z + `uniform sampler2D t;uniform vec2 px;void main(){float z=Z(u),s=0.,w=0.;for(float i=-1.5;i<2.;i++)for(float j=-1.5;j<2.;j++){vec2 p=u+vec2(i,j)*px;float k=1./(.02+abs(Z(p)-z)/z*8.);s+=texture2D(t,p).x*k;w+=k;}gl_FragColor=vec4(s/w);}`, { d: null, nf: null, t: null, px: new THREE.Vector2() });
    this.mBr = mk(`uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=min(min(texture2D(t,u+px).rgb,texture2D(t,u-px).rgb),vec3(1.))*.5+(texture2D(t,u+vec2(px.x,-px.y)).rgb+texture2D(t,u+vec2(-px.x,px.y)).rgb)*.25;float m=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(th,th+.22,m),1.);}`, { t: null, px: new THREE.Vector2(), th: .8 });
    this.mDn = mk(`uniform sampler2D t;uniform vec2 px;void main(){gl_FragColor=vec4((texture2D(t,u).rgb*4.+texture2D(t,u+px).rgb+texture2D(t,u-px).rgb+texture2D(t,u+vec2(px.x,-px.y)).rgb+texture2D(t,u+vec2(-px.x,px.y)).rgb)/8.,1.);}`, { t: null, px: new THREE.Vector2() });
    this.mUp = mk(`uniform sampler2D t;uniform vec2 px;uniform float k;void main(){vec3 c=texture2D(t,u+vec2(px.x,0.)).rgb+texture2D(t,u-vec2(px.x,0.)).rgb+texture2D(t,u+vec2(0.,px.y)).rgb+texture2D(t,u-vec2(0.,px.y)).rgb+(texture2D(t,u+px*.5).rgb+texture2D(t,u-px*.5).rgb+texture2D(t,u+vec2(px.x,-px.y)*.5).rgb+texture2D(t,u+vec2(-px.x,px.y)*.5).rgb)*2.;gl_FragColor=vec4(c/12.*k,1.);}`, { t: null, px: new THREE.Vector2(), k: 1 }, true);
    this.mRy = mk(`uniform sampler2D t,d;uniform vec2 s;uniform float a;void main(){vec2 v=(s-u)/22.;float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5),r=0.,w=1.;vec2 p=u+v*j;for(int i=0;i<22;i++){if(texture2D(d,p).x>.99999){vec2 e=(p-s)*vec2(a,1.);r+=w*smoothstep(.62,.0,length(e));}w*=.955;p+=v;}gl_FragColor=vec4(vec3(r/15.),1.);}`, { t: null, d: null, s: new THREE.Vector2(), a: 1 });
    this.mFn = mk(Z + `uniform sampler2D t,ao,bl,ry;uniform vec3 sc,sv,hz;uniform vec2 tn,px;uniform float kA,kB,kR,ng,sp,tm,ff,df,fd,ins;uniform mat3 cm;
      float hs(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
      void main(){vec3 c=texture2D(t,u).rgb;float dz=texture2D(d,u).x,z=nf.x*nf.y/(nf.y-dz*(nf.y-nf.x)),sky=step(.99999,dz);
      if(df>0.){float R=clamp(abs(z-fd)/z-.12,0.,1.)*df*.016;vec3 s=c;float w=1.;for(float i=1.;i<30.;i++){float a=i*2.39996,r=sqrt(i/30.)*R;vec2 p=u+vec2(cos(a)*tn.y/tn.x,sin(a))*r;float q=step(min(z,fd)*.86,Z(p))+.02;vec3 b=texture2D(t,p).rgb;q*=.6+dot(b,b);s+=b*q;w+=q;}c=s/w;}
      if(sp>0.){vec2 v=u-vec2(.5,.46);float e=smoothstep(.16,.75,length(v))*sp;if(e>.004){vec3 s=c;float j=hs(gl_FragCoord.xy);for(float i=1.;i<8.;i++)s+=texture2D(t,u-v*e*(i-j)/8.*.16).rgb;c=s/8.;}}
      if(kA>0.){float o=mix(1.,texture2D(ao,u).x,kA*(1.-smoothstep(ff*.2,ff*.6,z)));c*=mix(vec3(o*.92,o*.95,min(o*1.05,1.)),vec3(1.),smoothstep(.0,1.,o));}
      if(ins>0.){vec3 v=normalize(cm*vec3((u*2.-1.)*tn,-1.));float s=max(dot(v,sv),0.),f=smoothstep(30.,ff,z)*(1.-sky);c=mix(c,hz,f*.12*ins);c+=sc*(pow(s,10.)*.32+pow(s,3.)*.08)*f*ins*(1.-c*.6);}
      vec3 b=texture2D(bl,u).rgb*kB;c=1.-(1.-min(c,1.))*(1.-min(b,1.));if(kR>0.)c+=sc*texture2D(ry,u).x*kR*(1.-c*.55);
      float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.1);vec3 k=c*c*(3.-2.*c);c=mix(c,k,.24);c+=mix(vec3(-.012,.006,.018),vec3(-.004,.002,.03),ng)*(1.-l)*(1.-l)+vec3(.022,.008,-.02)*l*l*(1.-ng);
      c+=(hs(gl_FragCoord.xy+tm)-.5)/180.;gl_FragColor=vec4(c,1.);}`, { t: null, d: null, ao: null, bl: null, ry: null, nf: null, sc: new THREE.Color(), sv: SUND, hz: new THREE.Color(), tn: new THREE.Vector2(), px: new THREE.Vector2(), kA: 0, kB: 0, kR: 0, ng: 0, sp: 0, tm: 0, ff: 600, df: 0, fd: 5, ins: 0, cm: new THREE.Matrix3() });
    const nf = new THREE.Vector2(cam.near, cam.far); this.nf = nf; for (const m of [this.mAO, this.mBl, this.mFn]) m.uniforms.nf.value = nf; const w = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); this.white = w; this.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.ok = true;
  },
  free() { if (this.R) { for (const r of this.R) { r.depthTexture?.dispose(); r.dispose(); } this.R = null; } },
  size(w, h, lv) {
    if (this.R && this.w === w && this.h === h && this.l === lv) return; this.free(); this.w = w; this.h = h; this.l = lv; const L = THREE.LinearFilter, o = { minFilter: L, magFilter: L, depthBuffer: false, stencilBuffer: false }, rt = k => new THREE.WebGLRenderTarget(Math.max(2, w / k | 0), Math.max(2, h / k | 0), o); this.R = [];
    const m = this.main = new THREE.WebGLMultisampleRenderTarget(w, h, { minFilter: L, magFilter: L, stencilBuffer: false }); m.samples = Math.min(4, R3.capabilities.maxSamples || 4); m.texture.encoding = THREE.sRGBEncoding; const d = m.depthTexture = new THREE.DepthTexture(w, h); d.type = THREE.UnsignedIntType; d.format = THREE.DepthFormat; this.R.push(m); if (!lv) return; this.B = [2, 4, 8, 16, 32].map(rt); this.R.push(...this.B); if (lv > 1) { this.A = [rt(2), rt(2)]; this.Y = rt(4); this.R.push(...this.A, this.Y); }
  },
  pass(m, to) { this.q.material = m; R3.setRenderTarget(to || null); R3.render(this.s, this.c); },
  render() {
    const lv = this.lv; if (!this.ok || lv < 1 && !(PHOTO.on && this.dof)) { if (this.R) this.free(); R3.setRenderTarget(null); R3.render(scene, cam); return; }
    const w = canvas.width, h = canvas.height; this.size(w, h, Math.max(lv, 1)); const M_ = this.main, F = this.mFn.uniforms, night = W.night, ins = !!IN.cur, rain = WX.rain || 0, tn = Math.tan(cam.fov * Math.PI / 360); R3.setRenderTarget(M_); R3.render(scene, cam); const ac = R3.autoClear, sh = R3.shadowMap.autoUpdate; R3.autoClear = false; R3.shadowMap.autoUpdate = false; this.nf.set(cam.near, cam.far);
    F.tn.value.set(tn * cam.aspect, tn); const D = M_.depthTexture; let b = this.B; const Bp = (m, s, t, k) => { m.uniforms.t.value = s.texture; m.uniforms.px.value.set(k / s.width, k / s.height); this.pass(m, t); };
    this.mBr.uniforms.th.value = ins ? .8 : lerp(.9, .62, night); Bp(this.mBr, M_, b[0], .75); for (let i = 1; i < b.length; i++) Bp(this.mDn, b[i - 1], b[i], 1); this.mUp.uniforms.k.value = .85; for (let i = b.length - 1; i > 0; i--) Bp(this.mUp, b[i], b[i - 1], 1.5); F.bl.value = b[0].texture; F.kB.value = ins ? .3 : lerp(.15, .56, night);
    let ray = 0; F.kA.value = 0; F.ao.value = this.white; F.ry.value = this.black; F.ins.value = 0;
    if (lv > 1) { const a = this.mAO.uniforms; a.d.value = D; a.tn.value.copy(F.tn.value); a.px.value.set(1 / w, 1 / h); this.pass(this.mAO, this.A[0]); const l = this.mBl.uniforms; l.d.value = D; Bp(this.mBl, this.A[0], this.A[1], 1); F.ao.value = this.A[1].texture; F.kA.value = .82;
      if (!ins) { const v = _gv.copy(SUND).multiplyScalar(900).add(cam.position).project(cam), f = cam.getWorldDirection(_gd).dot(SUND); if (f > .25) { ray = smooth(.25, .75, f) * (1 - night * .85) * (1 - rain * .9) * (.24 + .3 * smooth(.6, .13, SUND.y)); const y = this.mRy.uniforms; y.d.value = D; y.t.value = M_.texture; y.s.value.set(v.x * .5 + .5, v.y * .5 + .5); y.a.value = cam.aspect; this.pass(this.mRy, this.Y); F.ry.value = this.Y.texture; } F.ins.value = (1 - night * .7) * (1 - rain * .7); } }
    F.kR.value = ray; F.t.value = M_.texture; F.d.value = D; F.sc.value.copy(sky.material.uniforms.sc.value); F.hz.value.copy(scene.fog.color); F.ng.value = night; F.ff.value = scene.fog.far; F.cm.value.setFromMatrix4(cam.matrixWorld); F.tm.value = (this.noise = (this.noise + 7.13) % 97); const c = player.car, s = G.on && c && !G.menu && !G.cut ? smooth(24, 62, c.speed) * (c.s.heli ? .5 : 1) + (c.nosOn ? .5 : 0) : 0; this.spd = lerp(this.spd, s, .08); F.sp.value = this.spd > .01 ? this.spd : 0; F.df.value = PHOTO.on ? this.dof : 0; F.fd.value = PHOTO.d || 5;
    this.pass(this.mFn, null); R3.autoClear = ac; R3.shadowMap.autoUpdate = sh;
  }
};
const _gv = new THREE.Vector3(), _gd = new THREE.Vector3();
