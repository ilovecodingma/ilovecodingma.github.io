/* 12/22 살아 있는 CG (사용자 「GIF처럼 생동감, 그림이 통째로 미끄러지는 느낌 말고」 「너가 만들어」)
   정지 그림 한 장을 WebGL 격자(메시)에 붙여 부위별로 따로 움직인다. 생성·모델 없음, 브라우저 계산만.
   v4(12/22): 일괄 GIF 용으로 손질 없이도 되게 바꿈
   ─ 전신(배경 지운 그림) 모드 fig
     - 숨: 가슴 둘레가 부풀고 어깨가 살짝 오르내림
     - 머리: 목을 축으로 살짝 끄덕이고 갸웃함 (머리 폭 안쪽만 → 어깨 위 무기는 안 돎)
     - 머리카락: 정수리 색을 재서 같은 색인 곳만 흔듦 (뿌리는 고정, 끝일수록 크게) → 칼·활은 안 휨
     - 망토·치마: HINT 에 cape:1 일 때만 아래 바깥 자락이 펄럭임
     - 발은 항상 고정, 그 밖에 휘면 안 되는 곳은 HINT pins 사각형
   ─ 장면(배경 있는 그림) 모드 scene: 가운데 숨 + 밝은 이펙트(빛·불꽃)만 일렁임. 일괄 GIF 는 사람을 오려 fig 로 돌림(tools/live)
   모든 움직임은 주기 P초(기본 4초)로 딱 맞게 돌아서 GIF 가 끊김 없이 반복됨.
   쓰는 법: const L=LIVE(img,'hero/BT0_gear'); L.draw(ctx,x,y,w,h,t,amp)  (img 는 배경을 지운 canvas 나 Image) */
(function(G){
/* 그림별 손질(없어도 됨): pins=[x0,y0,x1,y1](0~1) 안은 고정, neck=목 높이, cx=몸 중심, cape=1 망토 펄럭임, scene=1/0 강제 */
const HINT={
 'hero/BT0_gear':{pins:[[.62,.47,.97,.99],[.19,.62,.62,1]],neck:.2,cape:1},
 'ayame/BT0_gear':{cape:1},'saint/BT0_gear':{cape:1},
 'sakura/BT0_gear':{scene:1},
};
const NP=6,P0=4;
const VS=`attribute vec2 p;attribute float hw;uniform float t,a,asp,nk,cape,scn,W,hwd,sp,kick,trem,brf,lo,lr;uniform vec2 lg[6];uniform vec2 c;uniform vec4 hbx;uniform vec4 pin[${NP}];varying vec2 uv;
float ss(float e0,float e1,float x){x=clamp((x-e0)/(e1-e0),0.,1.);return x*x*(3.-2.*x);}
float box(vec4 r,vec2 u){float m=.025;return ss(r.x-m,r.x+m,u.x)*(1.-ss(r.z-m,r.z+m,u.x))*ss(r.y-m,r.y+m,u.y)*(1.-ss(r.w-m,r.w+m,u.y));}
vec2 rot(vec2 q,vec2 o,float an,float asp){vec2 r=vec2((q.x-o.x)*asp,q.y-o.y);vec2 rr=vec2(r.x*cos(an)-r.y*sin(an),r.x*sin(an)+r.y*cos(an));return vec2((rr.x-r.x)/asp,rr.y-r.y);}
float seg(vec2 q,vec2 a0,vec2 b0,float asp,out float u){vec2 A=vec2(a0.x*asp,a0.y),B=vec2(b0.x*asp,b0.y),Q=vec2(q.x*asp,q.y),e=B-A;u=clamp(dot(Q-A,e)/max(dot(e,e),1e-6),0.,1.);return length(Q-A-e*u);}
/* 12/22 v6 진짜 다리(자세 찾기 점)만: 허벅지는 엉덩이를 축으로, 정강이는 무릎을 축으로 흔듦 */
/* v7(12/23 사용자 「더 이상해짐」): 허벅지를 엉덩이 축으로 돌리면 무릎이 바닥에서 미끄러지고 사타구니가 찌그러짐.
   → 엉덩이·사타구니·무릎은 제자리, 정강이 끝(발 쪽)만 무릎을 축으로 파닥이고, 허벅지 가운데는 아주 작게 떨기만 */
vec2 legs(vec2 q,float T){vec2 o=vec2(0.);for(int i=0;i<2;i++){vec2 h=lg[i*3],k=lg[i*3+1],an=lg[i*3+2];if(h.x<-1.)continue;float ph=float(i)*2.4;
  float u1,u2;float d1=seg(q,h,k,asp,u1),d2=seg(q,k,an,asp,u2);
  float w1=(1.-ss(lr*.45,lr*.85,d1))*ss(.3,.5,u1)*(1.-ss(.6,.85,u1));/* 허벅지 가운데만 */
  float w2=(1.-ss(lr*.45,lr*.85,d2))*ss(.25,.7,u2);/* 정강이 아래쪽(발)으로 갈수록 */
  float bur=pow(max(0.,sin(T+ph)),2.);
  vec2 sh=vec2(.0025*sin(T*4.+ph),.0012*sin(T*3.+ph))*kick*a*w1;
  float a2=kick*a*(.07*sin(T*2.+ph)+.03*sp*bur*sin(T*5.+ph));
  vec2 m2=rot(q,k,a2,asp)*w2;o+=length(m2)>length(sh)?m2:sh;}return o;}
void main(){vec2 d=vec2(0.);float v=p.y,dx=abs(p.x-c.x),sd=sign(p.x-c.x),T=t*W;
 float br=sin(T*2.);
 if(scn>.5){
  /* 장면(사람을 못 오렸을 때만): 그림 전체는 안 움직임(사용자 「그림 전체가 움직이면 어떡하냐」), 가운데 숨만 */
  vec2 q=p;if(scn>1.5){uv=p;gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0.,1.);return;}/* scn=2: 배경 판 — 모양은 그대로, 빛만 일렁임 */
  float ch=exp(-pow((v-c.y)/.12,2.))*(1.-ss(.06,.25,dx));q.x+=(p.x-c.x)*.012*a*br*ch;q.y-=.003*a*br*(1.-ss(c.y-.05,c.y+.2,v))*(1.-ss(.1,.3,dx));
  uv=p;gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0.,1.);return;}
 /* 12/22 동작 종류: sp=목 졸릴 때 경련(발작 묶음+헐떡임), kick=다리 버둥, trem=떨림, brf=숨 세기(0=시신) */
 /* v5(12/22 사용자 「너무 이상하게 흔들림」): 빠른 떨림은 10장/초에서 덜덜 튐 → 한 바퀴에 5번 이하 느린 물결만, 폭도 줄임 */
 float bur=pow(max(0.,sin(T)),2.);/* 한 바퀴에 한 번 몰아치는 발작 */
 float jit=sin(T*5.)+.4*sin(T*3.+1.1);
 br=mix(br,sin(T*3.),min(1.,sp*1.2))*brf;/* 숨 막혀 가쁘게 */
 float body=(1.-ss(c.y+.3,c.y+.45,v));/* 허리 위 */
 d.x+=a*(sp*.0025*bur*jit+trem*.001*sin(T*6.+v*2.))*body;d.y+=a*(sp*.003*bur*sin(T*4.)+trem*.0007*sin(T*5.))*body;
 float leg=ss(c.y+.2,c.y+.5,v);vec2 dl=vec2(a*kick*leg*(.011*sin(T*2.+sd*1.6)+.004*sp*bur*sin(T*5.+sd)),-a*kick*leg*.004*max(0.,sin(T*2.+sd*1.6)));d+=dl;
 /* 숨: 가슴 둘레(c.y) 가로로 부풀고, 가슴 위는 함께 오르내림 */
 /* 몸통 폭 = 머리 반폭(hwd)의 1.6배 안쪽만 → 가슴을 가로지르는 무기는 덜 휨 */
 float ch=exp(-pow((v-c.y)/.08,2.))*(1.-ss(hwd*.9,hwd*1.6,dx));d.x+=(p.x-c.x)*.022*a*br*ch;
 d.y-=.004*a*br*(1.-ss(c.y-.05,c.y+.15,v))*(1.-ss(hwd*1.2,hwd*2.,dx));
 /* 머리: 목(c.x,nk)을 축으로 살짝 돌기 + 끄덕임. 머리 폭 안쪽만. 가로세로 비율(asp) 보정 회전 */
 float hd=(1.-ss(nk-.02,nk+.05,v))*ss(hbx.x-hwd*.3,hbx.x,p.x)*(1.-ss(hbx.z,hbx.z+hwd*.3,p.x))*ss(hbx.y-hwd*.6,hbx.y,v);/* 머리 상자 안만 */float ang=a*hd*((.018*sin(T)+.007*sin(T*2.+.6))*max(brf,.15)+sp*.008*bur*sin(T*4.)+trem*.003*sin(T*6.));
 vec2 r=vec2((p.x-c.x)*asp,v-nk);vec2 rr=vec2(r.x*cos(ang)-r.y*sin(ang),r.x*sin(ang)+r.y*cos(ang));
 d+=vec2((rr.x-r.x)/asp,rr.y-r.y)+vec2(0.,hd*a*.003*(.5-.5*br));
 /* 머리카락: 정수리 색과 같은 곳(hw)만. 뿌리 고정, 끝으로 갈수록 크게, 늦게 따라옴 */
 float tip=ss(nk-.1,nk+.35,v);d.x+=hw*a*(.004+.016*tip)*sin(T-v*5.+sd*.6);d.y+=hw*a*.002*tip*sin(T*2.-v*4.);
 /* 망토·치마 자락 (cape 일 때만): 아래쪽, 다리(가운데)보다 바깥일수록 */
 float wind=sin(T-v*5.)+.45*sin(T*2.-v*9.+1.3)+.25*sin(T+p.x*3.);
 float cp=cape*ss(.4,.9,v)*ss(.14,.3,dx);d.x+=cp*a*.02*wind;d.y+=cp*a*.004*sin(T*2.-p.x*5.);
 /* lo=1: 다리만 움직임(사용자 12/22 「다리만 움직여야지」) — 숨·머리·머리카락·몸 떨림 전부 끔 */
 if(lo>.5)d=lg[0].x<-1.&&lg[3].x<-1.?vec2(0.):legs(p,T);
 /* 고정: 발(맨 아래 가운데) + pins */
 float fix=lo>.5?0.:ss(.84,.92,v)*(1.-ss(.2,.32,dx))*(1.-min(1.,kick));
 for(int i=0;i<${NP};i++)fix=max(fix,box(pin[i],p));
 vec2 q=p+d*(1.-fix);
 uv=p;gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0.,1.);}`;
/* 장면 모드: 밝고 색 진한 곳(빛·불꽃·마법) 만 일렁이며 밝아졌다 어두워짐 */
const FS=`precision highp float;uniform sampler2D s;uniform float t,a,scn,W;varying vec2 uv;
void main(){vec4 c=texture2D(s,uv);if(scn>.5){float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));float fx=smoothstep(.72,.95,mx)*smoothstep(.18,.45,mx-mn);
 c.rgb+=c.rgb*fx*a*.28*sin(t*W*2.+uv.y*9.+uv.x*4.);}gl_FragColor=c;}`;
const NX=40,NY=60;
let gc=null,gl=null,pr=null,buf=null,nIdx=0,U={},V=null,aW=-1;
function init(){gc=document.createElement('canvas');gl=gc.getContext('webgl',{premultipliedAlpha:false,preserveDrawingBuffer:true,alpha:true});if(!gl)return false;
 const sh=(k,s)=>{const o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error('live.js',gl.getShaderInfoLog(o));return o};
 pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))console.error('live.js link',gl.getProgramInfoLog(pr));gl.useProgram(pr);
 const A=[];for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const x0=i/NX,x1=(i+1)/NX,y0=j/NY,y1=(j+1)/NY;A.push(x0,y0,x1,y0,x0,y1,x1,y0,x1,y1,x0,y1)}
 V=new Float32Array(A);nIdx=V.length/2;buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,V,gl.STATIC_DRAW);
 const l=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);aW=gl.getAttribLocation(pr,'hw');gl.enableVertexAttribArray(aW);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 ['t','a','asp','nk','c','pin','cape','scn','W','hbx','hwd','sp','kick','trem','brf','lo','lr','lg'].forEach(k=>U[k]=gl.getUniformLocation(pr,k));return true}
/* 몸 중심·가슴·목 높이, 장면 여부, 머리카락 지도: 작게 줄인 그림으로 어림 */
function measure(img,H){const w=96,h=Math.max(8,Math.round(96*img.height/img.width)),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(img,0,0,w,h);
 const M={cx:.5,cy:.45,nk:.2,scene:0,hair:null,w,h};let d;try{d=x.getImageData(0,0,w,h).data}catch(e){return M}
 const on=k=>d[k+3]>40&&!(d[k]>232&&d[k+1]>232&&d[k+2]>232);
 /* 가장자리가 거의 다 칠해져 있으면 배경 있는 장면 */
 let eo=0,en=0;for(let i=0;i<w;i++)for(const j of [0,h-1]){en++;if(on((j*w+i)*4))eo++}for(let j=0;j<h;j++)for(const i of [0,w-1]){en++;if(on((j*w+i)*4))eo++}
 if(eo/en>.6){M.scene=1;return M}
 let sx=0,n=0,top=h;for(let j=0;j<h;j++)for(let i=0;i<w;i++){if(on((j*w+i)*4)){if(j>h*.15&&j<h*.6){sx+=i;n++}if(j<top)top=j}}
 const ty=top/h;M.cx=n?sx/n/w:.5;M.cy=ty+(1-ty)*.26;M.nk=ty+(1-ty)*.16;
 /* 머리 상자(H.head, 일괄 도구가 애니 머리 찾기로 넣어 줌)가 있으면 그걸로 몸 중심·목·가슴을 잡음 */
 let hb=H&&H.head;if(hb){const hh=hb[3]-hb[1];M.cx=(hb[0]+hb[2])/2;M.nk=hb[3]+hh*.05;M.cy=hb[3]+hh*.95}
 else hb=[M.cx-.12,ty,M.cx+.12,ty+(1-ty)*.12];
 /* 정수리 색: 머리 상자 위쪽 40% 의 칠해진 점 가운데값 */
 const bx0=Math.max(0,Math.floor(hb[0]*w)),bx1=Math.min(w,Math.ceil(hb[2]*w)),by0=Math.max(0,Math.floor(hb[1]*h)),by1=Math.min(h,Math.ceil((hb[1]+(hb[3]-hb[1])*.4)*h));
 const R=[],Gc=[],B=[];for(let j=by0;j<by1;j++)for(let i=bx0;i<bx1;i++){const k=(j*w+i)*4;if(on(k)){R.push(d[k]);Gc.push(d[k+1]);B.push(d[k+2])}}
 if(R.length<3)return M;const med=a=>a.sort((p,q)=>p-q)[a.length>>1],hc=[med(R),med(Gc),med(B)];
 /* 머리카락 = 정수리 색과 맞는 점 중 머리 상자에서 이어진 덩어리만 (같은 색 갑옷·무기가 떨어져 있으면 제외) */
 const ok=new Uint8Array(w*h);for(let i=0;i<w*h;i++){const k=i*4;if(!on(k))continue;const dr=d[k]-hc[0],dg=d[k+1]-hc[1],db=d[k+2]-hc[2];
  const L=(dr+dg+db)/3,cd=Math.hypot(dr-L,dg-L,db-L);ok[i]=cd<30&&Math.abs(L)<60?1:0}
 let m=new Float32Array(w*h);const st=[];for(let j=by0;j<by1;j++)for(let i=bx0;i<bx1;i++){const q=j*w+i;if(ok[q]){m[q]=1;st.push(q)}}
 const lim=Math.min(h,Math.ceil((hb[3]+(hb[3]-hb[1])*4)*h));/* 머리 높이의 4배 아래까지만 */
 while(st.length){const q=st.pop(),X=q%w,Y=(q/w)|0;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const x2=X+a,y2=Y+b;if(x2<0||x2>=w||y2<0||y2>=lim)continue;const q2=y2*w+x2;if(ok[q2]&&!m[q2]){m[q2]=1;st.push(q2)}}}
 for(let p=0;p<2;p++){const o=new Float32Array(w*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){let s=0,c2=0;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const X=i+a,Y=j+b;if(X>=0&&X<w&&Y>=0&&Y<h){s+=m[Y*w+X];c2++}}o[j*w+i]=s/c2}m=o}
 M.hair=m;M.hc=hc;return M}
function hairW(M,cx){const H=new Float32Array(nIdx);if(!M.hair)return H;const{w,h,hair}=M;
 for(let i=0;i<nIdx;i++){const u=V[i*2],v=V[i*2+1],X=Math.min(w-1,Math.max(0,u*w-.5)),Y=Math.min(h-1,Math.max(0,v*h-.5)),x0=X|0,y0=Y|0,x1=Math.min(w-1,x0+1),y1=Math.min(h-1,y0+1),fx=X-x0,fy=Y-y0;
  const s=hair[y0*w+x0]*(1-fx)*(1-fy)+hair[y0*w+x1]*fx*(1-fy)+hair[y1*w+x0]*(1-fx)*fy+hair[y1*w+x1]*fx*fy,dx=Math.abs(u-cx);
  H[i]=s*Math.min(1,Math.max(0,(dx-.03)/.09))}return H}
G.LIVE=function(img,key,mm){/* mm: 다른 LIVE 의 .m 을 넘기면 같은 몸 위치·머리카락 지도를 씀(하얀 번쩍임 판용) */if(!gl&&!init())return {draw:(g,x,y,w,h)=>g.drawImage(img,x,y,w,h)};
 const tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
 [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER].forEach(k=>gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR));[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T].forEach(k=>gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE));
 const H=HINT[key]||{},M=mm||measure(img,H),C=[H.cx??M.cx,H.cy??M.cy],NK=H.neck??M.nk,asp=img.width/img.height,SC=H.scene??M.scene;
 const HB=new Float32Array(H.head||[C[0]-.12,Math.max(0,NK-.2),C[0]+.12,NK]);
 const LG=new Float32Array(12).fill(-9);(H.legs||[]).slice(0,2).forEach((l,i)=>LG.set(l,i*6));
 const PIN=new Float32Array(NP*4).fill(-9);(H.pins||[]).slice(0,NP).forEach((r,i)=>PIN.set(r,i*4));
 const hb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,hb);gl.bufferData(gl.ARRAY_BUFFER,SC?new Float32Array(nIdx):hairW(M,C[0]),gl.STATIC_DRAW);
 return {c:C,neck:NK,m:M,scene:SC,draw(g,x,y,w,h,t,a,P){w=Math.round(w);h=Math.round(h);if(gc.width!==w||gc.height!==h){gc.width=w;gc.height=h}gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,hb);gl.vertexAttribPointer(aW,1,gl.FLOAT,false,0,0);gl.bindTexture(gl.TEXTURE_2D,tx);
  gl.uniform1f(U.t,t);gl.uniform1f(U.a,a==null?1:a);gl.uniform1f(U.asp,asp);gl.uniform1f(U.nk,NK);gl.uniform2f(U.c,C[0],C[1]);gl.uniform4fv(U.pin,PIN);
  gl.uniform1f(U.cape,H.cape?1:0);gl.uniform4fv(U.hbx,HB);gl.uniform1f(U.hwd,(HB[2]-HB[0])/2);gl.uniform1f(U.scn,SC===2?2:SC?1:0);gl.uniform1f(U.W,6.2832/(P||P0));gl.uniform1f(U.sp,H.sp||0);gl.uniform1f(U.kick,H.kick||0);gl.uniform1f(U.trem,H.trem||0);gl.uniform1f(U.brf,H.brf??1);gl.uniform1f(U.lo,H.lo||0);gl.uniform1f(U.lr,H.lr||.06);gl.uniform2fv(U.lg,LG);
  gl.drawArrays(gl.TRIANGLES,0,nIdx);g.drawImage(gc,x,y,w,h)}}};
G.LIVE.HINT=HINT;
})(window);
