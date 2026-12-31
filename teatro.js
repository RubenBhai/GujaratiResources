/* teatro.js (Claude, 31-dic-2026): el teatrillo de los cuentos animados (cuento_01.html…).  Uso: window.RUTA = { i: carpeta de figuras, a: carpeta de voces }; window.VOZ = las frases (data/cuentos/NN.json).
   Un lienzo 900×1200, figuras recortadas que saltan con la voz, colas dibujadas por código,
   reloj propio (la pausa detiene voz, música y movimiento a la vez) y sonidos hechos por código. No sabe nada del cuento: eso está en cuento.js. */
window.Teatro=(()=>{'use strict';
const W=900,H=1200,cv=document.getElementById('cv'),cx=cv.getContext('2d'),CORTE={corte:1},quieto=matchMedia('(prefers-reduced-motion: reduce)').matches;
const S={T:0,pausa:false,mias:false,callado:false,A:[],bg:'f_camino',cam:{x:450,y:600,z:1},tinte:[20,24,60,0],iris:1,ix:450,iy:640,telon:0,sol:-1,toque:null,color:'rosa',tiembla:0};
let IM={},turno=0,ESP=[],ANI=[],FX=[],PA=[],ult=0,HAB=[],hasta=0;
const COL={rosa:['#efaaa4'],arco:['#f0605d','#f6913d','#f8c63a','#7cc352','#3fb8a4','#4a9be0','#7d79d8','#c06cc8','#ef7fae'],mar:['#58c2c9','#3f9fd2','#6fd0b4']};
const ANC={raton_feliz:[.47,.79],raton_triste:[.40,.80],raton_corre:[.34,.72],raton_gana:[.5,.8]};
const suave=t=>t<.5?2*t*t:1-(2-2*t)*(2-2*t)/2,rebote=t=>1+2.2*(t-1)**3+1.2*(t-1)**2,sale=t=>1-(1-t)**3;
/* ---- reloj ---- */
const promesa=f=>{const p=new Promise(f);p.catch(()=>{});return p};
const espera=s=>promesa((res,rej)=>ESP.push({t:S.T+s,res,rej}));
const anima=(o,a,d,e=suave)=>promesa((res,rej)=>{const de={};for(const k in a)de[k]=o[k];ANI=ANI.filter(q=>!(q.o===o&&Object.keys(a).some(k=>k in q.a)));ANI.push({o,a,de,t0:S.T,d,e,res,rej})});
function corta(){turno++;const e=ESP,a=ANI;ESP=[];ANI=[];FX=[];PA=[];HAB=[];hasta=0;e.forEach(q=>q.rej(CORTE));a.forEach(q=>q.rej(CORTE));calla();musica(null);S.tiembla=0;S.toque=null}
/* ---- sonido ---- */
let AC,MAS,GV,GM,AN,datos,BUF={},SON=new Set(),MU=null;
const dec=window.OfflineAudioContext?new OfflineAudioContext(1,1,44100):null;
const carga=id=>BUF[id]||(BUF[id]=fetch(RUTA.a+id+'.mp3').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>dec.decodeAudioData(b)).catch(()=>{delete BUF[id];return null}));
/* en iPhone, así suena aunque el teléfono esté en silencio; para grabar hay que decirle que también va a oír */
const sesion=t=>{try{if(navigator.audioSession)navigator.audioSession.type=t}catch(e){}};
function despierta(){
  if(!AC)sesion('playback');
  if(!AC){AC=new (window.AudioContext||window.webkitAudioContext)();const c=AC.createDynamicsCompressor();c.threshold.value=-10;c.ratio.value=6;c.connect(AC.destination);MAS=AC.createGain();MAS.gain.value=.82;MAS.connect(c);GV=AC.createGain();GV.gain.value=1.25;AN=AC.createAnalyser();AN.fftSize=512;datos=new Uint8Array(512);GV.connect(AN);AN.connect(MAS);GM=AC.createGain();GM.gain.value=.5;GM.connect(MAS)}
  if(AC.state!=='running'&&!S.pausa)AC.resume().catch(()=>{})}
const calla=()=>{SON.forEach(s=>{try{s.stop()}catch(e){}});SON.clear()};
async function voz(id,quien,o={}){const k=turno,b=(S.mias&&MIAS[id])||await carga(id);if(k!==turno)throw CORTE;if(AC&&AC.state!=='running'&&!S.pausa)AC.resume().catch(()=>{});const d=b?b.duration:VOZ[id].d;
  if(b&&AC){const s=AC.createBufferSource();s.buffer=b;s.connect(GV);s.start();SON.add(s);s.onended=()=>SON.delete(s)}
  HAB=[].concat(quien||[]);hasta=S.T+d;await espera(d+(o.cola??.22))}
const amp=()=>{if(!AN||S.T>hasta)return 0;AN.getByteTimeDomainData(datos);let m=0;for(const v of datos)m=Math.max(m,Math.abs(v-128));return Math.min(1,m/52)};
const tono=(tipo,f0,f1,d,v,t=0,sal=null)=>{if(!AC)return;t+=AC.currentTime;const o=AC.createOscillator(),g=AC.createGain();o.type=tipo;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g);g.connect(sal||MAS);o.start(t);o.stop(t+d+.03)};
let RU;const ruido=(f,q,d,v,t=0,sal=null,tipo='bandpass')=>{if(!AC)return;if(!RU){RU=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const a=RU.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}t+=AC.currentTime;const s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain();s.buffer=RU;b.type=tipo;b.frequency.value=f;b.Q.value=q;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(b);b.connect(g);g.connect(sal||MAS);s.start(t,Math.random()*.5);s.stop(t+d+.02)};
const son={
  boing:(k=0)=>{const f=190*2**(k/12);tono('sine',f,f*2.1,.13,.3);tono('sine',f*2,f*1.4,.2,.18,.1)},
  plop:()=>{tono('sine',620,120,.13,.4);tono('sine',240,420,.07,.2,.1)},
  clin:(k=0)=>{const f=1250*2**(k/12);tono('sine',f,f,.5,.13);tono('sine',f*2.76,f*2.7,.28,.06);tono('triangle',f*.5,f*.5,.12,.08)},
  baja:()=>{tono('sine',1250,160,.75,.2);tono('sine',90,50,.25,.4,.76)},sube:()=>tono('sine',280,1500,.45,.16),
  paso:()=>{ruido(420,1,.05,.22);tono('sine',150,80,.05,.14)},
  bien:()=>[0,4,7,12].forEach((s,i)=>{const f=523*2**(s/12);tono('triangle',f,f,.3,.17,i*.075)}),
  mal:()=>{tono('sawtooth',210,150,.22,.1);tono('sawtooth',160,95,.4,.1,.2)},
  toc:()=>[0,.17,.34].forEach(t=>{tono('sine',210,120,.09,.5,t);ruido(900,2,.04,.25,t)}),
  escuela:()=>{for(let i=0;i<5;i++){tono('square',1500,1490,.12,.035,i*.13);tono('sine',2230,2200,.3,.08,i*.13)}},
  aplauso:(d=1.7)=>{for(let i=0;i<d*46;i++)ruido(900+Math.random()*1500,1.4,.035+Math.random()*.03,.13+Math.random()*.1,Math.random()*d)},
  trompa:()=>{tono('sawtooth',330,620,.22,.11);tono('sawtooth',620,480,.5,.11,.2);tono('square',318,600,.22,.05);tono('square',600,470,.5,.05,.2)},
  redoble:(d=1)=>{for(let t=0;t<d;t+=.05)ruido(260,1,.06,.1+.18*t/d,t)},pum:()=>{tono('sine',120,40,.4,.6);ruido(200,.6,.25,.35)}};
/* la voz del alumno: se graba mientras le toca, se le quita el silencio de los lados y se iguala el volumen. Vive solo en la memoria de esta página: no se guarda ni se envía */
const MIAS={};
async function oye(){sesion('play-and-record');const st=await Micro.abrir().catch(e=>{sesion('playback');throw e});const r=new MediaRecorder(st),tr=[];r.ondataavailable=e=>{if(e.data&&e.data.size)tr.push(e.data)};const fin=new Promise(res=>{r.onstop=()=>{st.getTracks().forEach(t=>t.stop());sesion('playback');res(new Blob(tr,{type:r.mimeType}))}});r.start();
  const para=()=>{if(r.state!=='inactive')r.stop();else{st.getTracks().forEach(t=>t.stop());sesion('playback')}};return{tira:para,async fin(){para();try{return arregla(await dec.decodeAudioData(await(await fin).arrayBuffer()))}catch(e){return null}}}}
function arregla(b){const x=b.getChannelData(0),h=Math.round(b.sampleRate/50);let pico=0;for(const v of x)pico=Math.max(pico,Math.abs(v));if(pico<.012)return null;const u=Math.max(.008,pico*.09);let a=0,z=x.length;const alto=i=>{let m=0;for(let k=i;k<Math.min(i+h,x.length);k+=3)m=Math.max(m,Math.abs(x[k]));return m>u};while(a<z&&!alto(a))a+=h;while(z>a&&!alto(z-h))z-=h;
  a=Math.max(0,a-4*h);z=Math.min(x.length,z+7*h);if(z-a<b.sampleRate*.15)return null;const n=(AC||dec).createBuffer(1,z-a,b.sampleRate),y=n.getChannelData(0),g=Math.min(9,.85/pico),f=b.sampleRate*.02;for(let i=0;i<y.length;i++)y[i]=x[a+i]*g*Math.min(1,i/f,(y.length-i)/f);return n}
/* música: 16 pasos por compás; graves «ge», golpe «na», «ti»; la melodía en semitonos sobre do */
const M={alegre:{b:112,m:'0 . 4 7 9 . 7 . 4 . 2 4 0 . . . 7 . 9 12 9 . 7 . 4 7 4 2 0 . . .',g:'G . n . t . n . G . G n . . n .',v:.8},
 fiesta:{b:126,m:'12 . 12 9 7 . 9 . 12 14 16 14 12 . 9 7 9 . 9 7 4 . 7 . 9 7 4 2 0 . 7 .',g:'G . n G t . n t G . G n t . n n',v:1},
 burla:{b:118,m:'7 . 4 . 9 . 7 . 4 . . . 7 . 4 . 9 . 7 . 4 . . . 7 4 9 7 4 . . .',g:'G . t . n . t . G . t . n . n .',v:.75},
 triste:{b:62,m:'9 . . 7 . . 4 . . 3 . . 0 . . . -3 . . 0 . . 3 . . 2 . . 0 . . .',g:'. . . . . . . . . . . . . . . .',v:.7},
 suave:{b:84,m:'0 . . 7 . . 4 . 9 . . 7 . . 4 . 5 . . 9 . . 7 . 4 . . 2 . . 0 .',g:'G . . . t . . . G . . . t . . .',v:.6},
 juego:{b:120,m:'0 . 7 . 4 . 7 . 2 . 9 . 5 . 9 . 4 . 12 . 7 . 12 . 9 7 5 4 2 . 7 .',g:'G . t t n . t . G . t t n . n t',v:.6}};
function musica(n){MU=n&&AC?{...M[n],m:M[n].m.split(' '),g:M[n].g.split(' '),i:0,t:AC.currentTime+.06,n}:null}
function toca(){if(!MU||S.pausa)return;const p=60/MU.b/4,ahora=AC.currentTime;if(MU.t<ahora-.3)MU.t=ahora+.02;
  GM.gain.setTargetAtTime(S.callado?0:S.T<hasta?.26:.55,ahora,S.callado?.03:.08);
  while(MU.t<ahora+.18){const d=MU.t-ahora,a=MU.m[MU.i%32],g=MU.g[MU.i%16],v=MU.v;
    if(a!=='.'){const f=261.6*2**(+a/12);tono('triangle',f,f,.42,.16*v,d,GM);tono('sine',f*2.01,f*2,.22,.06*v,d,GM)}
    if(MU.i%16===0&&MU.n!=='triste')tono('sine',130.8,130.8,.7,.12*v,d,GM);
    if(g==='G'){tono('sine',135,62,.24,.42*v,d,GM)}else if(g==='n'){tono('sine',410,360,.07,.2*v,d,GM);ruido(1900,1.5,.03,.12*v,d,GM)}else if(g==='t')ruido(5200,1,.03,.07*v,d,GM,'highpass');
    MU.i++;MU.t+=p}}
/* ---- figuras ---- */
function actor(img,x,y,h,o={}){const a={img,x,y,h,flip:1,rot:0,r0:0,sx:1,sy:1,a:1,z:null,colas:null,modo:'',f:Math.random()*6,agita:3.2,menea:.32,esc:1,...o};if(typeof a.colas==='number')a.colas=nuevas(a.colas);S.A.push(a);return a}
const nuevas=n=>Array.from({length:n},(_,i)=>una(i,1)),una=(k,l=0)=>({k,l,v:0,m:1,th:null,f:Math.random()*6,lleva:null,le:1});
const quita=a=>{S.A=S.A.filter(q=>q!==a)};
const abre=(n,i,corre)=>{if(corre)return n<2?-1.35:-1.35+(i/(n-1)-.5)*1.5;if(n<2)return 1.2;const s=Math.min(1.72,.6+.2*n);return -s+2*s*i/(n-1)};
function curva(a,c,w){const h=a.h,an=ANC[a.img]||[.5,.8];let x=(an[0]-.5)*w,y=-(1-an[1])*h;const sg=c.th<0?-1:1,L=h*(.7+.4*Math.max(0,Math.cos(c.th)))*c.l,N=26,q=[[x,y]];
  for(let k=1;k<=N;k++){const s=k/N,g=c.th+sg*(.72-1.5*s+(1-(c.z||0))*Math.max(0,s-.62)**2*17)+Math.sin(S.T*a.agita+c.f+s*2.4)*a.menea*s;x+=Math.sin(g)*L/N;y-=Math.cos(g)*L/N;q.push([x,y])}return q}
function pintaCola(a,c,w){const q=curva(a,c,w),N=q.length-1,b=a.h*.024,I=[],D=[];
  for(let k=0;k<=N;k++){const p=q[Math.max(0,k-1)],r=q[Math.min(N,k+1)],dx=r[0]-p[0],dy=r[1]-p[1],m=Math.hypot(dx,dy)||1,g=b*(1-.76*k/N)*(c.l<.3?.8:1);I.push([q[k][0]-dy/m*g,q[k][1]+dx/m*g]);D.push([q[k][0]+dy/m*g,q[k][1]-dx/m*g])}
  cx.beginPath();cx.moveTo(...I[0]);for(let k=1;k<=N;k++)cx.lineTo(...I[k]);const t=q[N],g=b*.24;cx.arc(t[0],t[1],g+.5,0,7);cx.moveTo(...I[N]);cx.lineTo(...D[N]);for(let k=N;k>=0;k--)cx.lineTo(...D[k]);cx.lineTo(...I[0]);
  const P=COL[S.color]||COL.rosa;cx.lineJoin='round';cx.lineWidth=a.h*.0125;cx.strokeStyle='#4b3029';cx.stroke();cx.fillStyle=P[c.k%P.length];cx.fill('nonzero');
  cx.lineWidth=a.h*.004;cx.strokeStyle='rgba(90,40,36,.42)';cx.beginPath();for(let k=2;k<N-1;k+=2){cx.moveTo(...I[k]);cx.lineTo((I[k][0]+D[k][0])/2+(D[k][0]-I[k][0])*.12,(I[k][1]+D[k][1])/2+(D[k][1]-I[k][1])*.12)}cx.stroke();
  c.q=q;c.punta=t}
/* la cola escondida se adivina: una línea de puntos por donde puede salir */
function fantasma(a,c,w){const l=c.l;c.l=1;const q=curva(a,c,w);c.l=l;cx.save();cx.lineCap='round';cx.setLineDash([2,a.h*.034]);for(const [g,k] of [[.021,'rgba(75,48,41,.55)'],[.012,'#fffaf0']]){cx.lineWidth=a.h*g;cx.strokeStyle=k;cx.beginPath();q.forEach((p,i)=>i?cx.lineTo(...p):cx.moveTo(...p));cx.stroke()}cx.restore()}
function pinta(a,am){const im=IM[a.img];if(!im&&!a.dibuja)return;const h=a.h,w=ancho(a),ha=HAB.includes(a)?am:0;let sy=a.sy*(1+.012*Math.sin(S.T*2.3+a.f)),sx=a.sx,dy=0,rot=a.rot;
  if(!quieto){if(a.modo==='anda'){dy=-Math.abs(Math.sin(S.T*11+a.f))*h*.055;rot+=Math.sin(S.T*11+a.f)*.045}
  if(a.modo==='salta'){const s=Math.abs(Math.sin(S.T*6.2+a.f));dy=-s*h*.2;sy*=1+.09*(s-.35);sx*=1-.06*(s-.35)}
  if(a.modo==='rie'){rot+=Math.sin(S.T*17+a.f)*.05;dy=-Math.abs(Math.sin(S.T*17+a.f))*h*.03}
  if(a.modo==='baila'){rot+=Math.sin(S.T*6.6+a.f)*.13;dy=-Math.abs(Math.sin(S.T*6.6+a.f))*h*.09}
  if(a.modo==='tiembla')rot+=Math.sin(S.T*38)*.018;
  if(ha){sy*=1+.13*ha;sx*=1-.05*ha;rot+=Math.sin(S.T*13)*.035*ha;dy-=ha*h*.02}}
  cx.save();cx.globalAlpha*=a.a;if(a.sombra!==0){cx.save();cx.globalAlpha*=.22;cx.fillStyle='#3a1c10';cx.beginPath();cx.ellipse(a.x,a.y,w*.34*(1+dy/h),h*.032,0,0,7);cx.fill();cx.restore()}
  cx.translate(a.x,a.y+dy);if(a.r0){cx.translate(0,-h/2);cx.rotate(a.r0);cx.translate(0,h/2)}cx.rotate(rot);cx.scale(a.flip*sx*a.esc,sy*a.esc);
  if(a.colas){a.M=cx.getTransform();if(a.fantasmas)for(const c of a.colas)if(c.m<.5)fantasma(a,c,w);for(const c of a.colas)if(c.l>.02)pintaCola(a,c,w)}
  if(a.dibuja)a.dibuja(cx,w,h,a);else cx.drawImage(im,-w/2,-h,w,h);
  if(a.colas)for(const c of a.colas)if(c.lleva&&c.le>.02&&c.punta){const o=IM[c.lleva],oh=h*.235*c.le,ow=oh*o.width/o.height;cx.save();cx.translate(c.punta[0],c.punta[1]+h*.012);cx.rotate(Math.sin(S.T*2.6+c.f)*.09);cx.scale(a.flip,1);cx.drawImage(o,-ow/2,-oh,ow,oh);cx.restore()}
  if(a.lleva){const o=IM[a.lleva],oh=h*.36*(a.le??1),ow=oh*o.width/o.height;cx.scale(a.flip,1);cx.drawImage(o,-ow/2,-h*.52-oh*.3,ow,oh)}
  cx.restore()}
const ancho=a=>a.dibuja?a.h*a.prop:IM[a.img]?a.h*IM[a.img].width/IM[a.img].height:0;
/* un cuadro en la pared con un pedazo de otro fondo; y un globo con su número */
const retrato=(bg,sx,sy,sw,sh)=>({prop:sw/sh,sombra:0,dibuja(cx,w,h){cx.fillStyle='rgba(60,25,12,.28)';cx.fillRect(-w/2-8,-h+2,w+30,h+22);cx.fillStyle='#8a5230';cx.fillRect(-w/2-14,-h-14,w+28,h+28);cx.fillStyle='#fffaf0';cx.fillRect(-w/2-4,-h-4,w+8,h+8);if(IM[bg])cx.drawImage(IM[bg],sx,sy,sw,sh,-w/2,-h,w,h)}});
const globo=(n,txt,col)=>({prop:.86,sombra:0,dibuja(cx,w,h,a){cx.strokeStyle='#6b4a3a';cx.lineWidth=3;cx.beginPath();cx.moveTo(0,-h*.12);cx.quadraticCurveTo(12*Math.sin(S.T*2+a.f),h*.1,0,h*.3);cx.stroke();cx.fillStyle=col;cx.strokeStyle='#4b2f25';cx.lineWidth=5;cx.beginPath();cx.ellipse(0,-h*.56,w/2,h*.44,0,0,7);cx.fill();cx.stroke();cx.beginPath();cx.moveTo(-h*.06,-h*.04);cx.lineTo(0,-h*.13);cx.lineTo(h*.06,-h*.04);cx.closePath();cx.fill();cx.stroke();cx.fillStyle='rgba(255,255,255,.55)';cx.beginPath();cx.ellipse(-w*.25,-h*.8,w*.09,h*.07,-.6,0,7);cx.fill();cx.fillStyle='#fff';cx.strokeStyle='rgba(50,20,15,.55)';cx.textAlign='center';cx.textBaseline='middle';cx.lineJoin='round';
  cx.font=`800 ${h*.42}px "Baloo Bhai 2",sans-serif`;cx.lineWidth=7;cx.strokeText(n,0,-h*.64);cx.fillText(n,0,-h*.64);cx.font=`700 ${h*.2}px "Baloo Bhai 2","Noto Sans Gujarati",sans-serif`;cx.lineWidth=5;cx.strokeText(txt,0,-h*.3);cx.fillText(txt,0,-h*.3)}});
/* la figura que está debajo del dedo: la de más adelante, entre las que tienen palabra (pal) */
const tocado=(x,y,m=14)=>S.A.filter(a=>a.pal&&a.esc>.3&&Math.abs(x-a.x)<ancho(a)/2+m&&y<a.y+m&&y>a.y-a.h-m).sort((p,q)=>(q.z??q.y)-(p.z??p.y))[0]||null;
/* ---- brillo: palabras que saltan, confeti, corazones ---- */
const palabra=(txt,x,y,t=90,d=1.1)=>FX.push({txt,x,y,t,t0:S.T,d});
const llueve=(n=70)=>{for(let i=0;i<n;i++)PA.push({x:Math.random()*W,y:-20-Math.random()*380,vx:(Math.random()-.5)*60,vy:210+Math.random()*190,g:0,r:Math.random()*6,vr:(Math.random()-.5)*9,c:COL.arco[i%9],s:13+Math.random()*13,v:6})};
const chispa=(img,x,y,n=8,s=64)=>{for(let i=0;i<n;i++){const g=Math.random()*6.28,v=130+Math.random()*220;PA.push({img,x:x+Math.cos(g)*90,y:y+Math.sin(g)*70,vx:Math.cos(g)*v,vy:Math.sin(g)*v-170,g:300,r:0,vr:(Math.random()-.5)*4,s:s*(.6+Math.random()*.6),v:1.25})}};
/* ---- cuadro a cuadro ---- */
function cuadro(ms){requestAnimationFrame(cuadro);const dt=Math.min(.05,(ms-ult)/1000||0);ult=ms;if(!S.pausa){S.T+=dt;
    const vence=ESP.filter(q=>q.t<=S.T);if(vence.length){ESP=ESP.filter(q=>q.t>S.T);vence.forEach(q=>q.res())}
    for(const q of ANI.slice()){const t=Math.min(1,(S.T-q.t0)/q.d),e=q.e(t);for(const k in q.a)q.o[k]=q.de[k]+(q.a[k]-q.de[k])*e;if(t>=1){ANI.splice(ANI.indexOf(q),1);q.res()}}
    for(const a of S.A){if(a.paso)a.paso(a,dt);if(a.colas){const vi=a.fijas?a.colas:a.colas.filter(c=>c.m>0),n=vi.length;vi.forEach((c,i)=>{const g=abre(n,i,a.img==='raton_corre');c.th=c.th===null?g:c.th+(g-c.th)*Math.min(1,dt*9)});
      for(const c of a.colas){for(let k=0;k<2;k++){c.v+=((c.m-c.l)*230-c.v*15)*dt/2;c.l=Math.max(0,c.l+c.v*dt/2)}c.z=(c.z||0)+((c.lleva?1:0)-(c.z||0))*Math.min(1,dt*8)}if(!a.fijas)a.colas=a.colas.filter(c=>c.m>0||c.l>.03)}}
    for(const p of PA){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;p.r+=p.vr*dt;p.v-=dt}PA=PA.filter(p=>p.v>0&&p.y<H+60);S.tiembla=Math.max(0,S.tiembla-dt*1.6);toca()}
  const an=cv.clientWidth,dp=Math.min(2.5,devicePixelRatio||1),pw=Math.min(1350,Math.round(an*dp))||900;if(cv.width!==pw){cv.width=pw;cv.height=Math.round(pw*4/3)}
  const e=cv.width/W,am=amp();cx.setTransform(e,0,0,e,0,0);cx.fillStyle='#e9d6b8';cx.fillRect(0,0,W,H);
  cx.save();const c=S.cam,tb=quieto?0:S.tiembla;cx.translate(W/2+Math.sin(S.T*61)*18*tb,H/2+Math.cos(S.T*53)*18*tb);cx.scale(c.z,c.z);const mx=W/2-W/2/c.z,my=H/2-H/2/c.z;cx.translate(-Math.min(W/2+mx,Math.max(W/2-mx,c.x)),-Math.min(H/2+my,Math.max(H/2-my,c.y)));
  if(IM[S.bg])cx.drawImage(IM[S.bg],-14,-18,W+28,H+36);
  if(S.sol>=0&&S.sol<=1){const x=-80+S.sol*(W+160),y=430-Math.sin(S.sol*Math.PI)*330;cx.fillStyle='rgba(255,214,92,.35)';cx.beginPath();cx.arc(x,y,112,0,7);cx.fill();cx.fillStyle='#ffce4a';cx.beginPath();cx.arc(x,y,72,0,7);cx.fill()}
  for(const a of S.A.slice().sort((p,q)=>(p.z??p.y)-(q.z??q.y)))pinta(a,am);
  cx.restore();
  const t=S.tinte;if(t[3]>.004){cx.fillStyle=`rgba(${t[0]|0},${t[1]|0},${t[2]|0},${t[3]})`;cx.fillRect(0,0,W,H)}
  for(const p of PA){cx.save();cx.translate(p.x,p.y);cx.rotate(p.r);cx.globalAlpha=Math.min(1,p.v*2);if(p.img){const o=IM[p.img];if(o)cx.drawImage(o,-p.s/2,-p.s/2,p.s,p.s*o.height/o.width)}else{cx.fillStyle=p.c;cx.scale(1,Math.cos(p.r*2));cx.fillRect(-p.s/2,-p.s/3,p.s,p.s*.66)}cx.restore()}
  FX=FX.filter(f=>S.T-f.t0<f.d);for(const f of FX){const u=(S.T-f.t0)/f.d,k=u<.22?rebote(u/.22):1;cx.save();cx.translate(f.x,f.y-u*26);cx.scale(k,k);cx.globalAlpha=u>.8?(1-u)*5:1;cx.font=`800 ${f.t}px "Baloo Bhai 2","Noto Sans Gujarati",sans-serif`;cx.textAlign='center';cx.textBaseline='middle';cx.lineJoin='round';cx.lineWidth=f.t*.22;cx.strokeStyle='#fffaf0';cx.strokeText(f.txt,0,0);cx.fillStyle=f.c||'#c23b2e';cx.fillText(f.txt,0,0);cx.restore()}
  if(S.iris<.999){const r=S.iris*1080;cx.fillStyle='#123c40';cx.beginPath();cx.rect(0,0,W,H);cx.moveTo(S.ix+Math.max(0,r),S.iy);cx.arc(S.ix,S.iy,Math.max(0,r),0,Math.PI*2,true);cx.fill();if(r>4){cx.strokeStyle='#ffc23d';cx.lineWidth=12;cx.beginPath();cx.arc(S.ix,S.iy,r+5,0,7);cx.stroke()}}
  if(S.telon>.003)telon(S.telon)}
function telon(k){const an=W/2*k+6*k;for(const l of [0,1]){cx.save();if(l){cx.translate(W,0);cx.scale(-1,1)}const n=7,p=an/n;for(let i=0;i<n;i++){const g=cx.createLinearGradient(i*p,0,(i+1)*p,0);g.addColorStop(0,'#8f2430');g.addColorStop(.45,'#d8474a');g.addColorStop(1,'#7c1c2a');cx.fillStyle=g;cx.beginPath();cx.moveTo(i*p,0);cx.lineTo((i+1)*p+1,0);cx.lineTo((i+1)*p+1,H);cx.quadraticCurveTo((i+.5)*p,H+0,i*p,H-14);cx.fill()}cx.fillStyle='#ffc23d';cx.fillRect(an-9,0,9,H);cx.restore()}
  cx.fillStyle='#7c1c2a';const c=9;for(let i=0;i<c;i++){cx.beginPath();cx.ellipse((i+.5)*W/c,-6,W/c/2+3,64*Math.min(1,k*3),0,0,Math.PI);cx.fill();cx.strokeStyle='#ffc23d';cx.lineWidth=7;cx.stroke()}}
cv.addEventListener('pointerdown',ev=>{despierta();if(!S.toque)return;const r=cv.getBoundingClientRect(),x=(ev.clientX-r.left)/r.width*W,y=(ev.clientY-r.top)/r.height*H;S.toque(x,y)});
/* la cola más cercana al dedo: mide contra la cola entera, aunque esté escondida */
function colaCerca(a,x,y,max=62){if(!a.M)return null;const e=cv.width/W,M=a.M;let mejor=null,md=max;const w=ancho(a);
  for(const c of a.colas){const l=c.l;c.l=1;const q=curva(a,c,w);c.l=l;for(let k=l>.5?5:7;k<q.length;k++){const X=(M.a*q[k][0]+M.c*q[k][1]+M.e)/e,Y=(M.b*q[k][0]+M.d*q[k][1]+M.f)/e,d=Math.hypot(X-x,Y-y);if(d<md){md=d;mejor=c}}}return mejor}
const punta=(a,c)=>{const e=cv.width/W,M=a.M,p=c.punta;return[(M.a*p[0]+M.c*p[1]+M.e)/e,(M.b*p[0]+M.d*p[1]+M.f)/e]};
const imagenes=(L,av)=>{let n=0;return Promise.all(L.map(k=>new Promise(r=>{const i=new Image();i.onload=()=>{IM[k]=i;av(++n/L.length);r()};i.onerror=()=>{av(++n/L.length);r()};i.src=RUTA.i+k+'.webp'})))};
function pausa(v){S.pausa=v;if(AC)v?AC.suspend():AC.resume()}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!S.pausa&&AC)AC.suspend();else if(!S.pausa&&AC)AC.resume()});
requestAnimationFrame(cuadro);
return{S,W,H,CORTE,COL,MIAS,oye,sesion,retrato,globo,tocado,ancho,suave,rebote,sale,espera,anima,corta,despierta,carga,voz,son,musica,actor,una,quita,palabra,llueve,chispa,colaCerca,punta,imagenes,pausa,calla,IM,turno:()=>turno,ac:()=>AC}})();
