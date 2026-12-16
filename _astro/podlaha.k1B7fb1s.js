import{t as e}from"./rolldown-runtime.DLP-1RW4.js";var t=e({FloorView:()=>s}),n=[{id:`dub`,name:`Dub přírodní`,lo:`#ad8659`,hi:`#d6b78e`,knot:`#4a2f1b`,knots:.75,vary:.11},{id:`svetly`,name:`Světlý dub`,lo:`#c3ad8f`,hi:`#e6d8c2`,knot:`#8a7052`,knots:.45,vary:.07},{id:`seda`,name:`Šedý dub`,lo:`#837a70`,hi:`#b5ada2`,knot:`#443d37`,knots:.55,vary:.09},{id:`orech`,name:`Ořech`,lo:`#4d2e1b`,hi:`#8d6041`,knot:`#1f110a`,knots:.5,vary:.16},{id:`koure`,name:`Kouřový dub`,lo:`#332b25`,hi:`#62564b`,knot:`#15110e`,knots:.5,vary:.13},{id:`sterka`,name:`Šedá stěrka`,lo:`#8c8b88`,hi:`#c0bfbb`,knot:`#000000`,knots:0,vary:0,stone:!0}],r=`#version 300 es
in vec2 p; out vec2 uv; void main(){ uv=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0.,1.); }`,i=`#version 300 es
precision highp float; precision highp int;
in vec2 uv; out vec4 o;
uniform sampler2D photo, mask, light, wood, stone;
uniform vec2 size; uniform vec3 cam; uniform float focal, t, split, roll;
uniform vec3 loA, hiA, knA, loB, hiB, knB;   // A = předchozí podlaha, B = nová
uniform vec4 pA, pB;                         // x: 0 původní, 1 prkna, 2 stromeček, 3 stěrka; y: suky; z: rozdíly mezi prkny
float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
const vec2 PL=vec2(1.28,.18); const vec2 HB=vec2(.6,.12);

// Najde prkno pod bodem: loc = poloha na prkně v metrech, id = číslo prkna, swapXY = leží napříč.
void plank(vec2 f, float kind, out vec2 loc, out vec2 id, out bool cross){
  cross=false;
  if(kind<1.5){
    float row=floor(f.y/PL.y); float off=h1(vec2(row,7.))*PL.x;
    float c=floor((f.x+off)/PL.x);
    loc=vec2(f.x+off-c*PL.x, f.y-row*PL.y); id=vec2(c,row);
  } else {
    const float n=5.; vec2 q=f/HB.y; vec2 c=floor(q);
    float k=floor(mod(c.x-c.y+.5,2.*n));
    if(k<n-.5){ loc=vec2(q.x-(c.x-k), q.y-c.y)*HB.y; id=vec2(c.x-k,c.y); }
    else { float m=2.*n-1.-k; loc=vec2(q.y-(c.y-m), q.x-c.x)*HB.y; id=vec2(c.x,c.y-m)+.5; cross=true; }
  }
}
vec3 surface(vec2 f, vec2 dx, vec2 dy, vec4 p, vec3 lo, vec3 hi, vec3 kn, out vec2 id){
  if(p.x>2.5){
    id=floor(f/.5);
    float a=textureGrad(stone,f/2.6,dx/2.6,dy/2.6).r, b=textureGrad(stone,f.yx/1.13+.37,dx.yx/1.13,dy.yx/1.13).r;
    return mix(lo,hi,clamp((a-.5)*.75+(b-.5)*.45+.5,0.,1.));
  }
  bool hb=p.x>1.5; float s=.70710678;
  if(hb){ mat2 r=mat2(s,-s,s,s); f=r*f; dx=r*dx; dy=r*dy; }
  vec2 loc; bool cr; plank(f,p.x,loc,id,cr);
  vec2 gx=cr?dx.yx:dx, gy=cr?dy.yx:dy, dim=hb?HB:PL;
  float a=h1(id+3.1), b=h1(id+17.7), c=h1(id+41.3);
  vec2 w=vec2(loc.x/PL.x, loc.y/dim.y); float sx=b>.5?-1.:1.;
  vec2 st=vec2(w.x*sx + (hb?c:0.), (floor(a*8.)+clamp(w.y,.012,.988))/8.);
  vec3 g=textureGrad(wood,st,vec2(gx.x/PL.x,gx.y/dim.y/8.),vec2(gy.x/PL.x,gy.y/dim.y/8.)).rgb;
  float k=clamp(g.g*.8+(1.-g.r)*.42-.1,0.,1.);
  vec3 col=mix(lo,hi,k);
  col=mix(col,kn,g.b*p.y);
  col*=1.+(c-.5)*2.*p.z;                     // každé prkno trochu jiné
  // Spára mezi prkny: úzká, v dálce se vyhladí.
  vec2 px=vec2(length(vec2(gx.x,gy.x)),length(vec2(gx.y,gy.y)));
  vec2 e=min(loc,dim-loc); vec2 wdt=max(px*.75,vec2(.0011));
  vec2 j=(1.-smoothstep(vec2(0.),wdt*1.6,e))*min(vec2(1.),vec2(.0024)/wdt);
  return col*(1.-.62*max(j.x,j.y));
}
void main(){
  vec3 ph=texture(photo,uv).rgb; float m=texture(mask,uv).r;
  if(m<.004){ o=vec4(ph,1.); return; }
  // Paprsek z kamery k podlaze.
  vec2 px=(uv-.5)*size; float cr=cos(roll), sr=sin(roll); px=vec2(px.x*cr-px.y*sr, px.x*sr+px.y*cr); float tilt=atan((.5-cam.x)*size.y,focal);
  float ct=cos(tilt), sn=sin(tilt);
  vec3 d=vec3(px.x, px.y*ct+focal*sn, focal*ct-px.y*sn);   // y dolů, z dopředu
  if(d.y<focal*.012){ o=vec4(ph,1.); return; }
  vec2 g=d.xz*cam.z/d.y; float cy=cos(cam.y), sy=sin(cam.y);
  vec2 f=vec2(g.x*sy+g.y*cy, g.x*cy-g.y*sy);
  vec2 dx=dFdx(f), dy=dFdy(f);
  vec2 idB=vec2(0.), idA; vec3 B=vec3(0.);
  if(pB.x>.5) B=surface(f,dx,dy,pB,loB,hiB,knB,idB); else idB=floor(f/.35);
  // Světlo z fotky: r = velké plochy, g = jemné odlesky.
  vec2 L=texture(light,uv).rg*2.;
  float shade=pow(max(L.r,.02),.92); float gloss=max(0.,L.g-L.r*1.12);
  B=pB.x>.5 ? B*shade+gloss*vec3(.62,.6,.56) : ph;
  vec3 A=ph;
  if(t<1. && pA.x>.5) A=surface(f,dx,dy,pA,loA,hiA,knA,idA)*shade+gloss*vec3(.62,.6,.56);
  // Pokládka: prkna přibývají zepředu dozadu.
  float when=clamp(g.y/7.5,0.,1.)*.72+h1(idB+9.)*.16;
  float q=smoothstep(when,when+.11,t);
  vec3 c=mix(A,B*(1.+.35*(1.-q)*step(.001,q)),q);
  if(split>=0.){ float l=(uv.x-split)*size.x; c=mix(ph,c,smoothstep(-.5,.5,l)); }
  o=vec4(mix(ph,clamp(c,0.,1.),m),1.);
}`,a=e=>[1,3,5].map(t=>parseInt(e.slice(t,t+2),16)/255),o=e=>new Promise((t,n)=>{let r=new Image;r.onload=()=>t(r),r.onerror=n,r.src=e}),s=class{canvas;gl;prog;u={};tex={};photo=document.createElement(`canvas`);mask=document.createElement(`canvas`);camera={horizon:.3,yaw:0,height:1.5};look={decor:null,pattern:`prkna`};prev={decor:null,pattern:`prkna`};t=1;raf=0;split=-1;static supported(){try{return!!document.createElement(`canvas`).getContext(`webgl2`)}catch{return!1}}constructor(e){this.canvas=e;let t=e.getContext(`webgl2`,{antialias:!1,alpha:!1,preserveDrawingBuffer:!1,powerPreference:`low-power`});if(!t)throw Error(`webgl2`);this.gl=t,this.setup(),e.addEventListener(`webglcontextlost`,e=>e.preventDefault()),e.addEventListener(`webglcontextrestored`,()=>{this.setup(),this.assets=null,this.ready().then(()=>{this.upload(`photo`,this.photo,0),this.maskChanged()})})}setup(){let e=this.gl,t=(t,n)=>{let r=e.createShader(t);if(e.shaderSource(r,n),e.compileShader(r),!e.getShaderParameter(r,e.COMPILE_STATUS)&&!e.isContextLost())throw Error(e.getShaderInfoLog(r)||`shader`);return r},n=this.prog=e.createProgram();e.attachShader(n,t(e.VERTEX_SHADER,r)),e.attachShader(n,t(e.FRAGMENT_SHADER,i)),e.bindAttribLocation(n,0,`p`),e.linkProgram(n),e.useProgram(n),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),this.tex={},[`photo`,`mask`,`light`,`wood`,`stone`].forEach((t,r)=>e.uniform1i(e.getUniformLocation(n,t),r));for(let t of[`size`,`cam`,`focal`,`roll`,`t`,`split`,`loA`,`hiA`,`knA`,`loB`,`hiB`,`knB`,`pA`,`pB`])this.u[t]=e.getUniformLocation(n,t)}upload(e,t,n,r=!1){let i=this.gl;this.tex[e]??=i.createTexture(),i.activeTexture(i.TEXTURE0+n),i.bindTexture(i.TEXTURE_2D,this.tex[e]),i.texImage2D(i.TEXTURE_2D,0,i.RGBA,i.RGBA,i.UNSIGNED_BYTE,t);let a=r?i.REPEAT:i.CLAMP_TO_EDGE;if(i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,a),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,a),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,r?i.LINEAR_MIPMAP_LINEAR:i.LINEAR),r){i.generateMipmap(i.TEXTURE_2D);let e=i.getExtension(`EXT_texture_filter_anisotropic`);e&&i.texParameterf(i.TEXTURE_2D,e.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,i.getParameter(e.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))}}assets=null;ready(){return this.assets??=Promise.all([o(`/vizualizace/drevo.webp`),o(`/vizualizace/sterka.webp`)]).then(([e,t])=>{this.upload(`wood`,e,3,!0),this.upload(`stone`,t,4,!0)})}setPhoto(e,t,n,r=1400){let i=Math.min(1,r/Math.max(t,n));for(let e of[this.photo,this.mask,this.canvas])e.width=Math.round(t*i),e.height=Math.round(n*i);this.photo.getContext(`2d`,{willReadFrequently:!0}).drawImage(e,0,0,this.photo.width,this.photo.height),this.mask.getContext(`2d`,{willReadFrequently:!0}),this.gl.viewport(0,0,this.canvas.width,this.canvas.height),this.upload(`photo`,this.photo,0),this.t=1,this.prev={...this.look,decor:null}}get source(){return this.photo}pixels(){return this.photo.getContext(`2d`,{willReadFrequently:!0}).getImageData(0,0,this.photo.width,this.photo.height)}maskChanged(e=!1){if(this.upload(`mask`,this.mask,1),e)return this.draw();let t=Math.max(2,Math.round(320*this.photo.height/this.photo.width)),n=e=>{let n=document.createElement(`canvas`);n.width=320,n.height=t;let r=n.getContext(`2d`,{willReadFrequently:!0});return r.imageSmoothingQuality=`high`,r.drawImage(e,0,0,320,t),r.getImageData(0,0,320,t).data},r=n(this.photo),i=n(this.mask),a=320*t,o=new Float32Array(a),s=new Float32Array(a),l=0,u=0;for(let e=0;e<a;e++){let t=+(i[e*4]>200);o[e]=(.299*r[e*4]+.587*r[e*4+1]+.114*r[e*4+2])/255,s[e]=t,t&&(l+=o[e],u++)}let d=u?l/u:.5,f=e=>{let n=o.map((e,t)=>e*s[t]),r=s.slice();for(let i=0;i<3;i++)n=c(n,320,t,e),r=c(r,320,t,e);return n.map((e,t)=>r[t]>.004?e/r[t]:d)},p=f(7),m=f(1),h=Math.min(1.12,Math.max(.72,.62+d*.75))/d,g=new ImageData(320,t);for(let e=0;e<a;e++)g.data[e*4]=Math.min(255,p[e]*h*127.5),g.data[e*4+1]=Math.min(255,m[e]*h*127.5),g.data[e*4+3]=255;let _=this.gl;_.pixelStorei(_.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),this.upload(`light`,g,2),this.draw()}async lay(e,t=!0){await this.ready();let n={...this.look,...e};if(this.prev=this.t>.5?this.look:this.prev,this.look=n,cancelAnimationFrame(this.raf),!t||matchMedia(`(prefers-reduced-motion: reduce)`).matches)return this.t=1,this.draw();let r=performance.now();return this.t=0,new Promise(e=>{let t=n=>{let i=Math.min(1,Math.max(0,(n-r)/1700));this.t=i<1?i*(2-i)*.995:1,this.draw(),i<1?this.raf=requestAnimationFrame(t):e()};this.raf=requestAnimationFrame(t)})}draw(){let e=this.gl,t=this.u,r=this.canvas;if(!this.tex.photo||e.isContextLost())return;e.uniform2f(t.size,r.width,r.height),e.uniform1f(t.focal,Math.max(r.width,r.height)*(this.camera.focal??.74)),e.uniform1f(t.roll,(this.camera.roll??0)*Math.PI/180),e.uniform3f(t.cam,this.camera.horizon,this.camera.yaw*Math.PI/180,this.camera.height),e.uniform1f(t.t,this.t),e.uniform1f(t.split,this.split);let i=(r,i)=>{let o=n.find(e=>e.id===i.decor);e.uniform4f(t[`p`+r],o?o.stone?3:i.pattern===`stromecek`?2:1:0,o?.knots??0,o?.vary??0,0),o&&(e.uniform3fv(t[`lo`+r],a(o.lo)),e.uniform3fv(t[`hi`+r],a(o.hi)),e.uniform3fv(t[`kn`+r],a(o.knot)))};i(`A`,this.prev),i(`B`,this.look),e.drawArrays(e.TRIANGLES,0,3)}async toBlob(){cancelAnimationFrame(this.raf),this.t=1;let e=this.split;this.split=-1,this.draw();let t=document.createElement(`canvas`);return t.width=this.canvas.width,t.height=this.canvas.height,t.getContext(`2d`).drawImage(this.canvas,0,0),this.split=e,this.draw(),new Promise((e,n)=>t.toBlob(t=>t?e(t):n(Error(`blob`)),`image/jpeg`,.88))}};function c(e,t,n,r){let i=new Float32Array(e.length),a=new Float32Array(e.length);for(let a=0;a<n;a++){let n=0;for(let o=-r;o<t;o++)o+r<t&&(n+=e[a*t+o+r]),o-r-1>=0&&(n-=e[a*t+o-r-1]),o>=0&&(i[a*t+o]=n)}for(let e=0;e<t;e++){let o=0;for(let s=-r;s<n;s++)s+r<n&&(o+=i[(s+r)*t+e]),s-r-1>=0&&(o-=i[(s-r-1)*t+e]),s>=0&&(a[s*t+e]=o)}return a}export{n,t as r,s as t};