/* cancion.js (Claude, 31-dic-2026; Rubén, 16:59: «¿podemos hacer una canción en forma de video y que el alumno pueda tener participación en la canción?»): el motor de las canciones de los cuentos.
   Cuatro maneras: mírala · ensáyala línea por línea · ¡te toca cantar! (la voz se calla en tu parte y la música sigue; te graba y después la oyes con tu voz) · atrapa las palabras (oyes y tocas el dibujo).
   La voz y la música son dos archivos que arrancan juntos y el reloj es el de la música: la letra y el baile nunca se atrasan. El escenario es teatro.js; las escenas de cada canción están en cancion_NN.js:
     Cancion({ datos, figuras, voz, musica, portada(X), escena(X), ensayo(X) })   X = lo que la escena necesita (llega, ritmo, brota…). */
window.Cancion=function(O){'use strict';
const {S,CORTE,espera,corta,despierta,una,palabra,chispa,llueve,son,imagenes,pausa,sesion}=Teatro,$=s=>document.querySelector(s),D=document,DA=O.datos,LIN=DA.lineas,FIN=DA.dura;
const quieto=matchMedia('(prefers-reduced-motion: reduce)').matches;
for(const l of LIN){l.p=l.g.split(' ');l.s=Romanizar(l.g).split(' ')}
const T=(l,i)=>LIN[l].t[i][0],ult=l=>l.t[l.t.length-1][1],NUM=DA.cuenta.flatMap(k=>LIN[k].p).map(x=>x.replace(/[,!]/g,'')),TN=DA.cuenta.flatMap(k=>LIN[k].t).map(x=>x[0]);
D.querySelectorAll('[data-suena]').forEach(e=>{e.textContent='(suena como: '+Romanizar(e.dataset.suena)+')'});
/* ---- las pistas ---- */
const dec=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,1,44100),lee=b=>new Promise((s,n)=>{const p=dec.decodeAudioData(b,s,n);if(p&&p.catch)p.catch(n)}),PIS={};
const trae=n=>PIS[n]||(PIS[n]=fetch(RUTA.a+n+'.mp3').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(lee).catch(e=>{delete PIS[n];throw e}));
let c0=null,desde0=0,sue=[],gV=null,vez=0,modo='inicio',total=false,ACT=null,listo=false,MIA=null,G=null;
const ahora=()=>c0===null?0:Math.max(0,Teatro.ac().currentTime-c0+desde0);
const llega=async t=>{while(ahora()<t)await espera(Math.max(.015,Math.min(.25,(t-ahora())*.8)))};
function para(){sue.forEach(s=>{try{s.stop()}catch(e){}});sue=[];c0=null;desde0=0}
/* calla: tramos [a,b] en que la voz del ratoncito se calla; mia: la grabación del alumno, que solo se oye en esos tramos; desde/hasta: un pedazo */
async function suena({calla=[],musica=1,desde=0,hasta=FIN,mia=null}={}){
  const k=vez,[v,m]=await Promise.all([trae(O.voz),trae(O.musica)]);if(k!==vez)return;const A=Teatro.ac(),c=A.createDynamicsCompressor();c.threshold.value=-6;c.ratio.value=4;c.connect(A.destination);
  gV=A.createGain();const gM=A.createGain();gV.connect(c);gM.connect(c);const t0=A.currentTime+.09;gM.gain.value=musica;gV.gain.setValueAtTime(1,t0);
  for(const [a,b] of calla){gV.gain.setTargetAtTime(0,t0+Math.max(0,a-.09),.022);gV.gain.setTargetAtTime(1,t0+b+.12,.03)}
  for(const [b,g] of [[v,gV],[m,gM]]){const s=A.createBufferSource();s.buffer=b;s.connect(g);s.start(t0,desde,hasta-desde);sue.push(s)}
  if(mia){const s=A.createBufferSource(),f=A.createBiquadFilter(),g=A.createGain();f.type='highpass';f.frequency.value=110;s.buffer=mia.b;s.connect(f);f.connect(g);g.connect(c);g.gain.setValueAtTime(0,t0);
    for(const [a,b] of mia.tr){g.gain.setTargetAtTime(mia.g,t0+Math.max(0,a-.12),.02);g.gain.setTargetAtTime(0,t0+b+.22,.04)}
    mia.des>=0?s.start(t0,mia.des):s.start(t0-mia.des);sue.push(s)}
  desde0=desde;c0=t0}
/* ---- la letra que se enciende ---- */
let puesta=-9,LI=null;
const tuya=(k,i)=>(modo==='toca'||modo==='mia')&&(total||(LIN[k].tu!==undefined&&i>=LIN[k].tu));
const tramos=()=>LIN.flatMap(l=>total?[[l.t[0][0],ult(l)]]:l.tu===undefined?[]:[[l.t[l.tu][0],ult(l)]]);
const arma=(e,a,k)=>e.replaceChildren(...a.map((x,i)=>{const q=D.createElement('span');q.textContent=x;q.dataset.b=q.className=k!==undefined&&tuya(k,i)?'mia':'';return q}));
function escribe(k){puesta=k;const l=LIN[k];if(l){arma($('#gu'),l.p,k);arma($('#su'),l.s,k);$('#es').textContent=l.e}else{arma($('#gu'),k===-9?[]:['♪','♪','♪']);arma($('#su'),[]);$('#es').textContent=''}$('#frase').classList.remove('tuya')}
function pinta(){requestAnimationFrame(pinta);if(c0===null)return;const t=ahora();if(LI===null)$('#barra i').style.width=Math.min(100,t/FIN*100)+'%';if(modo==='atrapa'){vigila(t);return}
  let k=LI;if(k===null){k=-1;for(let i=0;i<LIN.length;i++)if(t>=T(i,0)-.75)k=i;if(k>=0){const s=LIN[k+1];if(t>ult(LIN[k])+1.6&&(!s||T(k+1,0)-t>.75))k=-2}}
  if(k!==puesta)escribe(k);const l=LIN[k];if(!l)return;const A=$('#gu').children,B=$('#su').children;let mia=false;
  l.t.forEach(([a,b],i)=>{const g=l.t[i+1],va=t>=a&&t<(g?g[0]:b+.14);if(A[i])A[i].className=A[i].dataset.b+(va?' va':t>=a?' fue':'');if(B[i])B[i].className=B[i].dataset.b+(va?' va':'');if(tuya(k,i)&&t>=a-.35&&t<=ult(l)+.1)mia=true});
  if(modo==='toca'||modo==='mia'){$('#frase').classList.toggle('tuya',mia);const q=mia?(modo==='mia'?'Tu voz':G?'¡Te toca! Canta, te estoy grabando':'¡Te toca! Canta tú'):'El ratoncito';if($('#quien').textContent!==q)$('#quien').textContent=q}}
requestAnimationFrame(pinta);
/* ---- lo que usan las escenas ---- */
const ritmo=(k=0,f=1)=>q=>{if(quieto)return;const b=(ahora()-DA.fase)/DA.pulso+k,g=Math.abs(Math.sin(b*Math.PI));q.rot=Math.sin(b*Math.PI)*.085*f;q.sy=1-.075*f*(1-g)**2;q.sx=1+.05*f*(1-g)**2};
const brota=i=>{if(!ACT||ACT.colas.some(c=>c.k===i))return;ACT.colas.push(una(i,0));ACT.colas.sort((a,b)=>a.k-b.k);palabra(NUM[i],450+(i%2?150:-150),380,120,.75)};
const X={T,TN,ahora,llega,ritmo,brota,ve:p=>p.catch(()=>{}),modo:()=>modo,grita:(tx,t=190,d=1.5)=>palabra(tx,450,330,t,d),actua:r=>ACT=r};
/* ---- tu voz: se graba la canción entera y solo se usa tu parte. Vive en la memoria de esta página: no se guarda ni se envía ---- */
async function abreMicro(sigue){despierta();sesion('play-and-record');const st=await Micro.abrir(sigue).catch(e=>{sesion('playback');throw e});return st}
function graba(st){const tr=[],r=new MediaRecorder(st);G={st,r,a0:null};r.ondataavailable=e=>{if(e.data&&e.data.size)tr.push(e.data)};G.fin=new Promise(s=>{r.onstop=()=>{st.getTracks().forEach(t=>t.stop());sesion('playback');s(new Blob(tr,{type:r.mimeType}))}});r.onstart=()=>{if(G&&G.r===r)G.a0=Teatro.ac().currentTime};r.start()}
function tira(){if(!G)return;const g=G;G=null;try{if(g.r.state!=='inactive')g.r.stop();else g.st.getTracks().forEach(t=>t.stop())}catch(e){}}
/* el micrófono oye con retraso (distinto en cada teléfono): se busca el corrimiento en que la grabación calza mejor con la canción */
const golpes=(b,n)=>{const x=b.getChannelData(0),h=Math.round(b.sampleRate/100),o=new Float32Array(n);let a=0;for(let i=0;i<n&&(i+1)*h<=x.length;i++){let s=0;for(let j=i*h;j<(i+1)*h;j+=4)s+=x[j]*x[j];const e=Math.log(1e-5+Math.sqrt(s/h*4));o[i]=i?Math.max(0,e-a):0;a=e}return o};
function calza(b,ini,V,M){const n=FIN*100,r=golpes(b,Math.ceil(b.duration*100)),v=golpes(V,n),m=golpes(M,n);let me=-1,mj=15;for(let d=-5;d<=60;d++){const z=Math.round(ini*100)+d;let s=0,p=0,q=0;for(let i=300;i<n-100;i++){const y=r[i+z]||0,x=v[i]+m[i];s+=x*y;p+=x*x;q+=y*y}const c=s/Math.sqrt(p*q||1);if(c>me){me=c;mj=d}}return{lat:me>.16?mj/100:.15,c:me}}
async function acabaGraba(c){const g=G;G=null;if(!g||g.a0===null||g.r.state==='inactive')return null;const tr=tramos();g.r.stop();let b;try{b=await lee(await(await g.fin).arrayBuffer())}catch(e){return null}
  const ini=c-g.a0,{lat,c:par}=calza(b,ini,await trae(O.voz),await trae(O.musica)),des=ini+lat,x=b.getChannelData(0);let s=0,n=0,pi=0;for(const [a,z] of tr)for(let i=Math.max(0,Math.round((a+des)*b.sampleRate));i<Math.min(x.length,(z+des)*b.sampleRate);i+=3){s+=x[i]*x[i];n++;pi=Math.max(pi,Math.abs(x[i]))}
  const rms=Math.sqrt(s/(n||1));if(rms<.004)return null;return{b,des,tr,total,g:Math.min(9,.17/rms,.98/pi),lat,par,rms}}
/* ---- atrapa las palabras ---- */
const BLA=DA.atrapa.map(([id,l,i])=>({id,t:T(l,i)})),TOT=BLA.length+TN.length;let J=null;
const destello=(e,c)=>{e.classList.remove('bien','mal','era');void e.offsetWidth;e.classList.add(c);setTimeout(()=>e.classList.remove(c),c==='era'?700:420)},suma=()=>{J.pt++;$('#puntaje').textContent=J.pt};
function toca(id,e){if(!J||c0===null)return;const t=ahora(),b=J.b.find(q=>q.id===id&&q.ok===null&&t>=q.t-.3&&t<=q.t+2);if(b){b.ok=true;suma();destello(e,'bien');chispa('estrella',450,560,5,56)}else destello(e,'mal')}
function golpe(){if(!J||c0===null)return;const t=ahora();let m=-1;J.n.forEach((q,i)=>{if(!q.ok&&Math.abs(t-q.t-.05)<.33&&(m<0||Math.abs(t-q.t)<Math.abs(t-J.n[m].t)))m=i});if(m>=0){J.n[m].ok=true;suma();brota(m);destello($('#golpe'),'bien')}else destello($('#golpe'),'mal')}
function vigila(t){const cu=t>TN[0]-1.6&&t<TN[TN.length-1]+.9;if($('#golpe').hidden===cu){$('#golpe').hidden=!cu;$('#caza').hidden=cu;$('#pista').textContent=cu?'¡Ahora toca al ritmo!':'Toca el dibujo cuando oigas su palabra'}
  if(cu){let n=0;TN.forEach(x=>{if(t>=x-.02)n++});const g=n?NUM[n-1]:'…';if($('#golpe b').textContent!==g)$('#golpe b').textContent=g}
  for(const b of J.b)if(b.ok===null&&t>b.t+2){b.ok=false;destello($(`#caza [data-id=${b.id}]`),'era')}}
/* ---- pantallas ---- */
const VIS=['inicio','antes','canto','ensayo','fin'];
function vista(v){VIS.forEach(k=>$('#'+k).hidden=k!==v);$('#frase').hidden=!(v==='ensayo'||(v==='canto'&&modo!=='atrapa'));$('#espanol').hidden=$('#frase').hidden;$('#lado').scrollTop=0;D.body.dataset.v=v}
function deja(){++vez;tira();para();corta();if(S.pausa)pausa(false);LI=null;J=null;puesta=-9;ACT=null}
function inicio(){deja();modo='inicio';O.portada(X);vista('inicio')}
const ponPausa=v=>{pausa(v);if(G)try{v?G.r.pause():G.r.resume()}catch(e){}$('#pausa').textContent=v?'Seguir':'Pausa'};
async function arranca(m,st=null){deja();const k=vez;modo=m;despierta();escribe(-9);$('#pausa').textContent='Pausa';$('#barra i').style.width=0;$('#caja').hidden=m!=='atrapa';$('#golpe').hidden=true;$('#caza').hidden=false;
  const q=m==='toca'||m==='mia';$('#quien').hidden=!q;$('#quien').textContent=m==='toca'?(total?'Esta vez la cantas toda tú':'Prepárate: lo anaranjado lo cantas tú'):m==='mia'?'¡Con ustedes… tú!':'';
  if(m==='atrapa'){J={b:BLA.map(b=>({...b,ok:null})),n:TN.map(t=>({t,ok:false})),pt:0};D.querySelectorAll('#caza button').forEach(b=>b.className='');$('#puntaje').textContent='0'}
  vista('canto');if(st)graba(st);
  try{await suena({calla:m==='mia'?MIA.tr:m!=='toca'?[]:total?[[0,FIN]]:tramos(),mia:m==='mia'?MIA:null})}catch(e){if(k===vez){inicio();$('#carga').hidden=false;$('#carga').textContent='No cargó la música. Revisa tu conexión y prueba otra vez.'}return}
  if(k!==vez)return;const c=c0;try{await O.escena(X)}catch(e){if(e!==CORTE)console.error(e);return}if(k!==vez)return;
  const pt=J?J.pt:0,gr=!!G;if(gr){$('#quien').textContent='Un momento…';MIA=await acabaGraba(c);if(k!==vez)return}para();acaba(m,pt,gr)}
function acaba(m,pt,gr){const n=$('#fin-n');n.hidden=m!=='atrapa';n.textContent=pt+' de '+TOT;$('#fin-mia').hidden=!(m==='toca'&&MIA&&gr);$('#fin-p').hidden=!gr;$('#fin-p').textContent=MIA?'Tu voz se queda en este teléfono: no se guarda ni se le envía a nadie.':'No se te oyó. Canta un poco más fuerte, cerca del teléfono.';
  $('#fin-t').textContent=m==='atrapa'?(pt>=TOT?'¡Qué oído! Las atrapaste todas.':pt>=TOT*.8?'¡Qué oído! Las atrapaste casi todas.':pt>=TOT*.5?'¡Muy bien! Otra vuelta y las atrapas todas.':'Ya las vas conociendo. Prueba otra vez.'):m==='toca'?(total?'¡La cantaste completa!':'¡Cantaste con el ratoncito!'):m==='mia'?'¡Ese eres tú, cantando en gujarati!':'¿Y si ahora la cantas tú?';
  const s=m==='mira'||m==='atrapa'?['toca','¡Te toca cantar!']:!total?['toda','Ahora cántala toda tú']:['atrapa','Atrapa las palabras'],a=$('#fin-va');a.dataset.ir=s[0];a.textContent=s[1];a.classList.toggle('fuerte',$('#fin-mia').hidden);$('#fin-otra').dataset.ir=m;vista('fin');S.iris=1;S.telon=0;son.aplauso(1.6)}
/* ---- ensáyala: una línea, solo la voz o con la música ---- */
let EN=0;
async function ensaya(i){deja();const k=vez;modo='ensaya';EN=(i+LIN.length)%LIN.length;despierta();$('#quien').hidden=false;$('#quien').textContent=`Línea ${EN+1} de ${LIN.length}`;vista('ensayo');escribe(EN);LI=EN;const r=O.ensayo(X),l=LIN[EN],a=T(EN,0),b=ult(l);
  try{await suena({musica:$('#conmusica').getAttribute('aria-pressed')==='true'?.8:0,desde:a-.12,hasta:b+.3})}catch(e){return}if(k!==vez)return;r.paso=ritmo();
  try{await llega(b+.3)}catch(e){return}if(k!==vez)return;r.paso=null;r.rot=0;r.sx=r.sy=1;para();D.querySelectorAll('#gu span,#su span').forEach(e=>{e.className=e.dataset.b})}
/* ---- botones; el botón «atrás» del teléfono vuelve a la portada de la canción ---- */
const sin=()=>{$('#graba-si').hidden=!Micro.sin;$('#graba-no').hidden=!!Micro.sin};
function antes(){deja();modo='antes';sin();O.portada(X);vista('antes')}
function turno(todo){total=todo;MIA=null;if(Micro.sin||!window.MediaRecorder)return arranca('toca');const k=vez;abreMicro(()=>arranca('toca')).then(st=>k===vez?arranca('toca',st):st.getTracks().forEach(t=>t.stop())).catch(()=>{})}
const IR={mira:()=>arranca('mira'),ensaya:()=>ensaya(EN),toca:antes,atrapa:()=>arranca('atrapa'),mia:()=>MIA?arranca('mia'):antes(),toda:()=>turno(true)};
function va(q){if(q==='inicio'){if(location.hash)history.back();else inicio();return}if(!location.hash)history.pushState({c:1},'','#'+q);else history.replaceState(history.state,'','#'+q);IR[q]()}
addEventListener('popstate',()=>{if(!location.hash&&modo!=='inicio'&&listo)inicio()});
$('#atras').addEventListener('click',e=>{if(modo!=='inicio'){e.preventDefault();e.stopImmediatePropagation();va('inicio')}},true);
D.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled||!listo)return;const d=b.dataset;if(d.ir)va(d.ir);else if(d.turno)turno(d.turno==='toda');else if(b.id==='graba-otra'){Micro.con();sin()}else if(b.id==='pausa')ponPausa(!S.pausa);else if(b.id==='en-antes')ensaya(EN-1);else if(b.id==='en-sigue')ensaya(EN+1);else if(b.id==='en-oye')ensaya(EN);
  else if(b.id==='conmusica'){b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));ensaya(EN)}else if(b.id==='espanol'){const v=D.body.classList.toggle('es');b.setAttribute('aria-pressed',String(v));try{localStorage.setItem('cuento-es',v?'1':'')}catch(x){}}});
$('#caza').addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b)toca(b.dataset.id,b)});$('#golpe').addEventListener('pointerdown',golpe);
D.addEventListener('keydown',e=>{if(e.repeat||(e.key!=='Enter'&&e.key!==' '))return;const b=e.target.closest&&e.target.closest('#caza button,#golpe');if(b){e.preventDefault();b.id==='golpe'?golpe():toca(b.dataset.id,b)}});
let es=true;try{es=localStorage.getItem('cuento-es')!==''}catch(e){}D.body.classList.toggle('es',es);$('#espanol').setAttribute('aria-pressed',String(es));
if(location.hash)history.replaceState(null,'',location.pathname+location.search);vista('inicio');try{document.fonts.load('800 90px "Baloo Bhai 2"',NUM.join(''))}catch(e){}
Promise.all([imagenes(O.figuras,p=>{$('#carga').textContent='Preparando la canción… '+Math.round(p*100)+' %'}),trae(O.voz).catch(()=>{}),trae(O.musica).catch(()=>{})]).then(()=>{listo=true;inicio();$('#carga').hidden=true;$('#como').hidden=false;D.querySelectorAll('button[disabled]').forEach(b=>b.disabled=false)});
window.CANCION={ahora,mia:()=>MIA,pista:trae,estado:()=>({modo,c0,pt:J&&J.pt,graba:!!G,voz:gV&&gV.gain.value,mia:MIA&&{lat:MIA.lat,par:MIA.par,rms:MIA.rms,g:MIA.g,des:MIA.des}}),BLA,TN,LIN};
};
