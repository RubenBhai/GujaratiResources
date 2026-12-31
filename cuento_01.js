/* cuento_01.js (Claude, 31-dic-2026; Rubén, 12:11: «vamos a explotar ese recurso de una manera muy emocionante y creativa y dinámica… y sobre todo divertida»): «El ratón de siete colas»,
   sobre un cuento popular de Gujarat que recogió Gijubhai Badheka (1885-1939, dominio público). Las diez escenas de la película y las cuatro formas de jugar. Va sobre teatro.js.
   C guarda lo que se puede cambiar: cuántas colas (3, 5, 7, 9), qué lleva en cada una y de qué color son. «yo» es el papel de quien juega a poner la voz. */
window.RUTA={i:'imagenes/cuentos/01/',a:'audios/cuentos/01/'};
fetch('data/cuentos/01.json').then(r=>r.json()).then(DATO=>{'use strict';window.VOZ=DATO.voces;const FIG=DATO.figuras;for(const v of Object.values(VOZ))v.s=Romanizar(v.g);
const {S,CORTE,suave,rebote,sale,espera,anima,corta,despierta,carga,voz,son,musica,actor,una,palabra,llueve,chispa,colaCerca,punta,imagenes,pausa,MIAS,oye,retrato,globo,tocado}=Teatro;
document.querySelectorAll('[data-suena]').forEach(e=>{const t=Romanizar(e.dataset.suena);e.textContent='solo' in e.dataset?t:'(suena como: '+t+')'});
const $=s=>document.querySelector(s),NUM=['','એક','બે','ત્રણ','ચાર','પાંચ','છ','સાત','આઠ','નવ'],C={n:7,obj:'cha',col:'rosa',yo:null},azar=n=>Math.floor(Math.random()*n),baraja=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=azar(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
let modo='inicio',esc=0,listo=false;
/* ---- el texto de abajo ---- */
const QUIEN={n:'Quien cuenta',m:'Mamá',r:'El ratoncito',k:'Los niños',g:'Las visitas'},de=id=>/^(ref|k\d|risa$)/.test(id)?'k':/^(m\d|cha_|pani_|keri_)/.test(id)?'m':/^(r\d|cuenta|risa2)/.test(id)?'r':/^g\d/.test(id)?'g':'n';
function texto(id,tuyo){const v=VOZ[id],q=de(id);$('#quien').textContent=tuyo?(Micro.sin?'¡Te toca! Dilo tú':'¡Te toca! Dilo tú, te estoy grabando'):S.mias&&MIAS[id]?'Tu voz':QUIEN[q];$('#gu').textContent=v.g;$('#su').textContent='(suena como: '+v.s+')';$('#es').textContent=v.e;$('#frase').classList.toggle('tuya',!!tuyo);$('#frase').dataset.id=id}
const limpia=()=>{for(const k of ['quien','gu','su','es'])$('#'+k).textContent='';$('#frase').classList.remove('tuya');delete $('#frase').dataset.id};
let oir=false,ya=false;
async function di(id,quien,o={}){texto(id);if(C.yo&&C.yo===de(id)&&!/^risa/.test(id)&&modo==='cine'){return turnoTuyo(id,quien)}await voz(id,quien,o)}
async function turnoTuyo(id,quien){texto(id,true);const a=[].concat(quien||[]),an=a.map(q=>q.modo),d=VOZ[id].d*1.35+1.6,ar=$('#aro'),k=Teatro.turno(),abre=async()=>{if(Micro.sin||C.sinGrabar)return null;const r=await oye().catch(()=>null);if(k!==Teatro.turno()){r&&r.tira();throw CORTE}return r};let g=null;S.callado=true;
  try{g=await abre();let fin=S.T+d;ar.hidden=false;ar.classList.toggle('graba',!!g);$('#oirme').hidden=false;$('#lista').hidden=false;$('#antes').hidden=$('#pausa').hidden=$('#despues').hidden=true;oir=ya=false;a.forEach(q=>q.modo='tiembla');
    while(S.T<fin&&!ya){ar.style.setProperty('--p',Math.max(0,(fin-S.T)/d));if(oir){oir=false;g&&g.tira();g=null;a.forEach((q,i)=>q.modo=an[i]);await voz(id,quien);g=await abre();a.forEach(q=>q.modo='tiembla');fin=S.T+d}await espera(.05)}
    if(g){const q=g;g=null;q.fin().then(b=>{if(b){MIAS[id]=b;C.grabadas=(C.grabadas||0)+1}})}
  }finally{g&&g.tira();S.callado=false;ar.hidden=true;$('#oirme').hidden=$('#lista').hidden=true;$('#antes').hidden=$('#pausa').hidden=$('#despues').hidden=false;a.forEach((q,i)=>q.modo=an[i])}
  son.bien();if(a[0])chispa('estrella',Math.max(120,Math.min(780,a[0].x)),a[0].y-a[0].h,5,52);await espera(.35)}
/* ---- ayudas de escena ---- */
function pon(bg,o={}){S.A=[];S.bg=bg;S.cam={x:450,y:600,z:1};S.tinte=o.tinte||[20,24,60,0];S.sol=-1;S.color=C.col}
const abreIris=(x=450,y=700,d=.7)=>{S.ix=x;S.iy=y;S.iris=0;S.telon=0;return anima(S,{iris:1},d,suave)},cierra=async(x=450,y=800,d=.55)=>{S.ix=x;S.iy=y;await anima(S,{iris:0},d,suave)};
const tinte=(t,d=.6)=>{const o={v:S.tinte[3]};S.tinte=[t[0],t[1],t[2],o.v];return anima(S.tinte,{3:t[3]},d)};
const NAT={mama_oye:-1,mama_aplaude:-1};
async function camina(a,x,d=1.2,y=a.y){const im=a.img;a.flip=(x<a.x?-1:1)*(NAT[a.img]||1);a.modo='anda';const p=anima(a,{x,y},d,t=>t);for(let t=0;t<d-.1;t+=.2){son.paso();await espera(Math.min(.2,d-t))}await p;a.modo='';a.img=im}
async function brotan(r,n,ms=.17,sonar=true){for(let i=0;i<n;i++){const c=una(i,0);r.colas.push(c);if(sonar)son.boing([0,2,4,5,7,9,11,12,14][i]);await espera(ms)}}
function esconde(r){const v=r.colas.filter(c=>c.m>0);if(!v.length)return;v[v.length-1].m=0;son.plop();anima(r,{sy:.86},.09).then(()=>anima(r,{sy:1},.25,rebote)).catch(()=>{})}
const NIN=['ardilla','coneja','pajaro','elefanta'],PUE=[[128,985,300],[272,900,265],[636,905,262],[776,990,312]],MIRA={ardilla:1,coneja:1,pajaro:1,elefanta:1};
function ninos(e='a',o={}){return NIN.map((q,i)=>{const [x,y,h]=PUE[i];return actor(q+'_'+e,x,y,h,{flip:q==='pajaro'?-1:q==='coneja'&&i<2?-1:1,b:[x,y,h],...o})})}
const cara=(K,e)=>K.forEach((k,i)=>k.img=NIN[i]+'_'+e);
function vuelven(K){K.forEach((k,i)=>{const [x,y,h]=PUE[i];Object.assign(k,{x,y,h,r0:0,rot:0,z:null,paso:null,modo:'',sombra:1})})}
/* cada día los niños hacen otra payasada */
const GAGS=[
  K=>K.forEach(k=>k.modo='salta'),
  K=>K.forEach((k,i)=>{k.modo='rie';k.r0=i<2?-1.35:1.35;k.y+=k.h*.02;k.sombra=0}),
  K=>K.forEach((k,i)=>{k.modo='salta';k.h*=.86;k.paso=q=>{const g=S.T*1.9+i*1.57;q.x=450+345*Math.cos(g);q.y=960+120*Math.sin(g)}}),
  K=>{K.forEach(k=>k.modo='rie');const e=K[3];e.h=520;e.x=700;e.y=1080;e.modo='baila';son.trompa();S.tiembla=1},
  K=>K.forEach((k,i)=>{k.h=430;k.x=[110,330,590,790][i];k.y=1430;k.z=3000;k.sombra=0;k.modo='';k.paso=q=>{q.y=1430-190*Math.max(0,Math.sin(S.T*3.1-i*.9))}}),
  K=>K.forEach((k,i)=>{k.r0=Math.PI;k.h=310;k.x=[120,335,565,780][i];k.sombra=0;k.modo='rie';k.paso=q=>{q.y=285+30*Math.sin(S.T*2.4+i*1.3)}}),
  K=>K.forEach((k,i)=>{k.modo='';k.paso=(q,dt)=>{q.r0+=dt*(i%2?-5.4:5.4);q.y=[985,820,820,985][i]-60*Math.abs(Math.sin(S.T*4+i))};k.sombra=0}),
  K=>K.forEach((k,i)=>{k.modo='rie';k.h=i%3?0.01:900;k.x=i?830:70;k.y=1560;k.z=3000;k.sombra=0})];
const SIL={3:[[190,850,300],[450,800,300],[710,850,300]],5:[[130,960,250],[285,800,235],[450,765,235],[615,800,235],[770,960,250]],7:[[110,1110,270],[118,890,255],[275,790,240],[450,755,235],[625,790,240],[782,890,255],[790,1110,270]],9:[[95,1140,235],[100,955,225],[140,795,210],[288,752,200],[450,735,200],[612,752,200],[760,795,210],[800,955,225],[805,1140,235]]};
const visita=(n,o={})=>SIL[n].map(([x,y,h],i)=>actor('inv'+(i+1),x,y,h,{flip:x>450&&i!==3?-1:1,...o}));
/* ---- las diez escenas ---- */
const ESC=[
['El ratoncito',async()=>{pon('f_camino');const r=actor('raton_corre',-190,1050,430,{colas:[]});musica('alegre');abreIris();await camina(r,440,1.7);r.img='raton_feliz';await di('n01');await anima(S.cam,{x:450,y:830,z:1.28},.5);son.redoble(.7);r.modo='tiembla';await espera(.75);r.modo='';await brotan(r,C.n);r.img='raton_gana';r.modo='salta';chispa('estrella',450,520,9);await di('tiene_'+C.n);palabra(NUM[C.n],450,430,170,1.3);son.bien();await espera(1.1);await cierra(450,860)}],
['Adiós, mamá',async()=>{pon('f_casa');const m=actor('mama_adios',255,1015,590),r=actor('raton_feliz',600,1065,400,{colas:C.n});musica('suave');await abreIris(420,800);await espera(.25);await di('m01',m);r.modo='salta';await di('r01',r);r.modo='';r.img='raton_corre';await camina(r,1130,1);await espera(.15);await cierra(255,700)}],
['La escuela',async()=>{pon('f_escuela');const K=ninos('a'),r=actor('raton_corre',-190,1130,390,{colas:C.n});son.escuela();musica('alegre');await abreIris();await di('n02');K.forEach(k=>k.modo='salta');await camina(r,450,1.3);K.forEach(k=>k.modo='');r.img='raton_feliz';await espera(.35);musica(null);await espera(.3);cara(K,'r');musica('burla');K.forEach(k=>k.modo='rie');await di('risa',K);r.img='raton_triste';GAGS[0](K);palabra(NUM[C.n],450,360,170,2.6);await di('ref_'+C.n,K);vuelven(K);await espera(.2);r.img='raton_feliz';r.modo='tiembla';await espera(.45);r.modo='';esconde(r);await di('r02',r)}],
['Cada día, una menos',async()=>{if(S.bg!=='f_escuela'||S.A.length<5||S.iris<1){pon('f_escuela');ninos('r');const r=actor('raton_feliz',450,1130,390,{colas:C.n-1});await abreIris()}const r=S.A.find(a=>a.colas),K=S.A.filter(a=>!a.colas);if(modo==='cine'&&!C.yo)musica('burla');cara(K,'r');
  for(let k=C.n-1,j=1;k>=1;k--,j++){vuelven(K);await dia();r.img='raton_triste';GAGS[j%GAGS.length](K);palabra(NUM[k],450,j%GAGS.length===5?520:360,170,2.6);await di('ref_'+k,K);vuelven(K);r.img='raton_feliz';esconde(r);if(k===1||j%2||C.n<6)await di('r02',r);else await espera(.55)}}],
['¿Dónde está la cola?',async()=>{if(S.bg!=='f_escuela'||S.A.length<5||S.iris<1){pon('f_escuela');ninos('r');actor('raton_feliz',450,1130,390,{colas:[]});await abreIris()}const r=S.A.find(a=>a.colas),K=S.A.filter(a=>!a.colas);vuelven(K);await dia();musica(null);cara(K,'a');r.img='raton_gana';S.tiembla=.5;K.forEach(k=>anima(k,{h:k.h*1.1},.15));await di('k0',K);await espera(.25);cara(K,'r');musica('burla');GAGS[0](K);await di('k1',K);r.img='raton_triste';son.baja();musica('triste');K.forEach(k=>k.modo='rie');await anima(S.cam,{x:450,y:930,z:1.55},.9);await espera(.7);r.img='raton_corre';await camina(r,-240,1.1);await cierra(200,900)}],
['Un abrazo',async()=>{pon('f_casa',{tinte:[56,38,92,.26]});const r=actor('raton_triste',300,1080,390,{colas:[]}),m=actor('mama_oye',980,1050,590);musica('triste');await abreIris(300,900);await di('n04');await camina(m,650,.9);m.flip=1;await espera(.1);await di('m02',m);await di('r03',r);await anima(S.cam,{x:460,y:800,z:1.22},.8);chispa('corazon',600,560,5,58);await di('m03',m);musica('suave');tinte([255,214,120,.1],1);r.img='raton_feliz';await brotan(r,C.n,.2);m.img='mama_aplaude';r.modo='salta';chispa('corazon',420,620,12,70);son.bien();await espera(1.1);await cierra(450,800)}],
['¡Visita!',async()=>{pon('f_casa');const m=actor('mama_adios',450,1120,520,{z:2000});musica(null);await abreIris(450,850);son.toc();await espera(.75);m.flip=1;musica('alegre');const G=visita(C.n,{esc:0});for(let i=0;i<G.length;i++){const g=G[i],fx=g.x,fy=g.y;g.esc=1;g.x=960;g.y=920;g.sombra=0;anima(g,{x:fx},.42,t=>t);anima(g,{y:fy-190},.21,sale).then(()=>anima(g,{y:fy},.21,t=>t*t)).then(()=>{g.sombra=1;son.plop();return anima(g,{sy:.8},.07)}).then(()=>anima(g,{sy:1},.25,rebote)).catch(()=>{});await espera(Math.max(.15,.32-C.n*.012))}await espera(.4);palabra(NUM[C.n],450,330,170,1.7);await di('inv_'+C.n);await di('g1',G[0]);G.forEach(g=>g.modo='rie');await espera(.3);G.forEach(g=>g.modo='');musica(null);m.img='mama_susto';S.tiembla=.7;son.pum();await anima(S.cam,{x:450,y:870,z:1.3},.25);await di(C.obj+'_'+C.n,m);m.modo='tiembla';await di('m05',m);await cierra(450,760)}],
['¡Mira, mamá!',async()=>{pon('f_casa');S.cam={x:330,y:760,z:1.18};const r=actor('raton_corre',-200,1090,440,{colas:[],menea:.09,agita:2});abreIris(420,800);await camina(r,420,.9);r.img='raton_gana';anima(S.cam,{x:450,y:690,z:1.02},.5);anima(r,{x:450},.4);await di('r04',r);await brotan(r,C.n,.1);await espera(.35);musica('juego');const v=VOZ['cuenta_'+C.n];pasaCuenta(r,v);await di('cuenta_'+C.n,r);ponTodas(r);r.modo='tiembla';son.redoble(.8);await espera(.9);r.modo='';llueve(40);son.bien();await espera(.9);await cierra(450,700)}],
['¡Bravo!',async()=>{pon('f_casa');const G=visita(C.n),r=actor('raton_corre',-200,1140,340,{colas:C.n,menea:.12,agita:2.4,z:2200});r.colas.forEach(c=>c.lleva=C.obj);musica('fiesta');await abreIris();await camina(r,450,1.05);r.img='raton_gana';await espera(.35);
  for(let i=0;i<C.n;i++){const c=r.colas[i],p=r.M?punta(r,c):[450,600],g=G[i];c.lleva=null;c.m=1;const o=actor(C.obj,p[0],p[1],82,{z:4000,sombra:0});const x=g.x,y=g.y-g.h*.42,al=Math.min(p[1],y)-150;anima(o,{x},.44,t=>t);anima(o,{y:al},.2,sale).then(()=>anima(o,{y},.24,t=>t*t)).then(()=>{Teatro.quita(o);g.lleva=C.obj;son.clin(i);g.modo='';return anima(g,{sy:.88},.07)}).then(()=>anima(g,{sy:1},.3,rebote)).catch(()=>{});await espera(.21)}
  await espera(.6);G.forEach(g=>g.modo='baila');r.modo='salta';llueve(60);son.aplauso(2.4);await di('g2',G);G.forEach(g=>g.modo='rie');await di('g3',G[Math.min(2,G.length-1)]);G.forEach(g=>g.modo='');const m=actor('mama_aplaude',980,1110,520,{z:2300});anima(r,{x:300},.5);await camina(m,640,.6);m.flip=1;chispa('corazon',560,600,12,72);await di('m04',m);await espera(.3);await cierra(450,850)}],
['La cola más linda',async()=>{pon('f_escuela',{tinte:[255,220,130,.08]});const K=ninos('a'),r=actor('raton_corre',-190,1130,400,{colas:C.n});son.escuela();musica('fiesta');await abreIris();await camina(r,450,1.1);r.img='raton_gana';await espera(.2);await di('k2',K);K.forEach(k=>k.modo='salta');r.modo='baila';chispa('corazon',450,620,12);palabra(NUM[C.n],450,300,170,2.6);await di('ref_'+C.n,K);K.forEach((k,i)=>{k.modo='baila';k.h*=.92;k.paso=q=>{const g=S.T*1.5+i*1.57;q.x=450+340*Math.cos(g);q.y=970+110*Math.sin(g)}});await di('n05');llueve(110);r.modo='salta';await di('r05',r);son.aplauso(2.2);await espera(1);await anima(S,{telon:1},1.1,suave);await di('fin');await espera(.3)}]];
async function dia(){son.sube();S.sol=0;tinte([18,22,70,.5],.28);await anima(S,{sol:1},.5,t=>t);S.sol=-1;tinte([18,22,70,0],.28);await espera(.12)}
function caeCosa(r,i){const c=r.colas[i];if(!c||c.lleva)return;c.lleva=C.obj;c.le=0;anima(c,{le:1},.28,rebote);son.clin(i*1.5);const p=c.punta?punta(r,c):[450,500];palabra(NUM[i+1],p[0],p[1]-r.h*.29,74,1);c.v-=1.6}
async function pasaCuenta(r,v){const t0=S.T;try{for(let i=0;i<v.c.length;i++){const e=t0+v.c[i]*(C.yo==='r'?1.35:S.mias&&MIAS['cuenta_'+C.n]?MIAS['cuenta_'+C.n].duration/v.d:1)-S.T;if(e>0)await espera(e);caeCosa(r,i)}}catch(e){if(e!==CORTE)throw e}}
const ponTodas=r=>r.colas.forEach((c,i)=>{if(!c.lleva)caeCosa(r,i)});
async function cine(i=0){corta();limpia();modo='cine';S.A=[];vista('cine');for(;i<ESC.length;i++){esc=i;puntos();$('#titulo-esc').textContent=ESC[i][0];await ESC[i][1]()}finCine()}
function finCine(){musica('suave');modo='fin';const t=Object.keys(MIAS).length>0&&!S.mias;$('#conmivoz').hidden=!t;$('#fin-ju').classList.toggle('fuerte',!t);vista('fin')}
/* ---- portada viva ---- */
function portada(){corta();limpia();modo='inicio';vista('inicio');pon('f_camino');S.iris=1;S.telon=0;C.yo=null;S.mias=false;const r=actor('raton_feliz',450,1105,560,{colas:7,fijas:true,fantasmas:true});actor('pajaro_a',145,900,215,{modo:'salta'});actor('coneja_a',770,905,235,{modo:'baila'});S.toque=(x,y)=>{const c=colaCerca(r,x,y,80);if(c){c.m=c.m>.5?0:1;c.m?son.boing(c.k*2):son.plop();return}if(Math.abs(x-450)<190&&y>520){r.img=r.img==='raton_feliz'?'raton_gana':'raton_feliz';r.modo='salta';son.bien();carga('risa2').then(()=>voz('risa2',r)).catch(()=>{});setTimeout(()=>{if(modo==='inicio')r.modo=''},900)}}}
/* ---- juego: tantas colas como dice la voz ---- */
let J=null;
async function juego(){corta();limpia();modo='juego';vista('juego');const k=Teatro.turno();pon('f_escuela');S.iris=1;S.telon=0;musica('juego');const K=ninos('a');K.forEach((q,i)=>{q.x=[95,190,710,810][i];q.y=[1010,890,890,1010][i];q.h*=.72});const r=actor('raton_gana',450,1140,520,{colas:9,fijas:true,fantasmas:true,menea:.2,agita:2.2,z:2000});J={ron:0,est:0,r,K,n:0,fallos:0,ocupado:true};r.colas.forEach(c=>{c.m=0});marcador();S.toque=(x,y)=>{if(J.ocupado)return;const c=colaCerca(r,x,y);if(!c)return;c.m=c.m>.5?0:1;c.m>.5?son.boing(c.k*2):son.plop();cuantas()};await ronda()}
const vis=()=>J.r.colas.filter(c=>c.m>.5).length,cuantas=()=>{};
function marcador(){$('#estrellas').replaceChildren(...Array.from({length:8},(_,i)=>{const s=document.createElement('i');s.className=i<J.ron?(J.gan?.[i]?'si':'no'):i===J.ron?'va':'';return s}))}
async function ronda(){if(J.ron>=8)return finJuego();const n0=vis();let n;do{n=1+azar(9)}while(n===J.n||n===n0||(J.ron<2&&n>5));J.n=n;J.fallos=0;J.ocupado=true;marcador();const ver=J.ron<3;J.r.paso=J.ron>=5?q=>{q.x=450+130*Math.sin(S.T*1.3)}:null;if(J.ron<5)J.r.x=450;J.r.menea=J.ron>=5?.34:.2;await dice('d_'+n,ver);J.ocupado=false}
async function dice(id,ver=true){if(ver)texto(id);else{limpia();$('#quien').textContent='Solo de oído';$('#gu').textContent='…'}await voz(id)}
async function responde(){if(!J||J.ocupado)return;J.ocupado=true;const n=vis();if(n===J.n){(J.gan||=[])[J.ron]=J.fallos===0;if(!J.fallos)J.est++;texto('d_'+n);son.bien();J.r.modo='salta';J.K.forEach(k=>k.modo='salta');chispa('estrella',J.r.x,560,12);palabra(NUM[n],450,270,190,1.5);await voz('si');await espera(.3);J.r.modo='';J.K.forEach(k=>k.modo='');J.ron++;marcador();await ronda()}
  else{J.fallos++;son.mal();S.tiembla=.7;NIN.forEach((q,i)=>{J.K[i].img=q+'_r';J.K[i].modo='rie'});await voz('no');NIN.forEach((q,i)=>{J.K[i].img=q+'_a';J.K[i].modo=''});const l=J.r.colas.filter(c=>n>J.n?c.m<.5:c.m>.5);if(J.fallos===1&&l.length){const c=l[azar(l.length)];c.m=n>J.n?1:0;n>J.n?son.boing(6):son.plop();await espera(.4)}await dice('d_'+J.n,true);J.ocupado=false}}
async function finJuego(){J.ocupado=true;musica('fiesta');J.r.paso=null;J.r.x=450;J.r.colas.forEach(c=>c.m=1);J.r.modo='baila';J.K.forEach(k=>k.modo='salta');llueve(120);son.aplauso(2.4);resultado(J.est,8,'juego');await di('r05',J.r)}
function resultado(a,b,q){vista('res');$('#res-va').dataset.ir=q==='examen'?'palabras':'inicio';$('#res-va').textContent=q==='examen'?'Más palabras':'Elegir otro juego';$('#res-n').textContent=a+' de '+b;$('#res-t').textContent=a===b?'¡Perfecto! Ni una equivocada.':a>=b*.7?'¡Muy bien! Casi todas a la primera.':a>=b*.4?'¡Vas bien! Otra vuelta y las dominas.':'La próxima sale mejor. ¡Otra vez!';$('#res-otra').dataset.ir=q}
/* ---- ¡Así no fue!: la coneja a veces se equivoca ---- */
let N=null;
function preguntas(){const a=(id,ok,f,ver)=>({id,ok,f,ver}),L=[];const cola=(k,ok)=>{const d=1+azar(9);let x=d;while(!ok&&x===d)x=1+azar(9);return a('d_'+x,ok,()=>{pon('f_camino');const r=actor('raton_gana',520,1050,470,{colas:[],menea:.16});brotan(r,d,.07).catch(()=>{})},'d_'+d)},inv=ok=>{const V=[3,5,7,9],d=V[azar(4)];let x=d;while(!ok&&x===d)x=V[azar(4)];return a('inv_'+x,ok,()=>{pon('f_casa');visita(d)},'inv_'+d)};
  const lug=ok=>azar(2)?a('v1',ok,()=>{pon(ok?'f_casa':'f_escuela');if(!ok)ninos('a')},ok?'v1':'n02'):a('n02',ok,()=>{pon(ok?'f_escuela':'f_casa');if(ok)ninos('a')},ok?'n02':'v1');
  const tam=ok=>{const g=!!azar(2);return a((g===ok)?'v2':'v3',ok,()=>{pon('f_escuela');if(g){actor('raton_gana',520,1130,860,{colas:7,menea:.12});actor('elefanta_a',800,1150,190,{z:3000,modo:'salta'})}else{actor('elefanta_a',610,1090,760);actor('raton_gana',330,1080,190,{colas:7,z:3000,modo:'salta'})}},g?'v2':'v3')};
  const cosa=ok=>{const O=['cha','keri','pani'],I={cha:'v6',keri:'v7',pani:'v8'},d=O[azar(3)];let x=d;while(!ok&&x===d)x=O[azar(3)];return a(I[x],ok,()=>{pon('f_casa');S.cam={x:450,y:700,z:1.15};actor(d,520,960,430,{modo:'baila'})},I[d])};
  const mam=ok=>a('v4',ok,()=>{pon(ok?'f_casa':'f_escuela');actor(ok?'mama_adios':'mama_susto',520,1060,600)},ok?'v4':'n02'),sin=ok=>a('v5',ok,()=>{pon('f_casa');if(ok)actor('raton_feliz',520,1070,430,{colas:7});else visita(5)},ok?'v5':'inv_5');
  const F=[cola,cola,cola,inv,inv,lug,tam,cosa,mam,sin],v=baraja([1,1,1,1,1,0,0,0,0,0]);return baraja(F.map((f,i)=>f===cola?cola(0,!!v[i]):f(!!v[i])))}
async function asino(){corta();limpia();modo='asino';vista('asino');musica('juego');N={L:preguntas(),i:0,est:0,ocupado:true};await sigue()}
function coneja(){return actor('coneja_a',118,1165,330,{z:5000,flip:-1})}
async function sigue(){if(N.i>=N.L.length){vista('res');resultado(N.est,N.L.length,'asino');musica('fiesta');llueve(120);son.aplauso(2.2);await voz('n05');return}const p=N.L[N.i];N.ocupado=true;$('#asi-n').textContent=(N.i+1)+' de '+N.L.length;p.f();N.c=coneja();const im=N.c,cx=/^inv|^v5/.test(p.id)?450:118;im.x=-150;await abreIris(450,700,.45);await anima(im,{x:cx},.3,rebote);await espera(.25);N.ocupado=false;await di(p.id,im)}
async function contesta(si){if(!N||N.ocupado)return;N.ocupado=true;Teatro.calla();const p=N.L[N.i],bien=si===p.ok,c=N.c;if(bien){N.est++;son.bien();chispa('estrella',480,560,10)}else{son.mal();S.tiembla=.6}
  if(p.ok){if(bien)c.modo='salta';texto(p.id);await voz('si',c)}else{son.baja();c.img='coneja_r';anima(c,{r0:-9.4,y:1420},.95,t=>t*t);await espera(.9);c.r0=0;c.y=1165;const cx=c.x;c.x=-160;c.img='coneja_a';anima(c,{x:cx},.3,rebote);await voz('no',c);await di(p.ver,c)}
  c.modo='';await espera(.45);N.i++;await cierra(450,700,.35);await sigue()}
/* ---- cámbiale la historia ---- */
function cambia(){corta();limpia();modo='cambia';vista('cambia');C.yo=null;pon('f_casa');S.iris=1;S.telon=0;musica('suave');actor('raton_gana',450,1130,480,{colas:C.n,menea:.1,agita:2});muestra()}
function muestra(){S.color=C.col;const r=S.A.find(a=>a.colas);if(r)r.colas.forEach(c=>{if(c.lleva!==C.obj){c.lleva=C.obj;c.le=0;anima(c,{le:1},.3,rebote)}});document.querySelectorAll('#cambia [data-n],#cambia [data-obj],#cambia [data-col]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.n?+b.dataset.n===C.n:b.dataset.obj?b.dataset.obj===C.obj:b.dataset.col===C.col)))}
async function elige(d){Teatro.calla();const r=S.A.find(a=>a.colas);if(d.n){C.n=+d.n;const v=r.colas.filter(c=>c.m>0);if(v.length>C.n)v.slice(C.n).forEach(c=>c.m=0);else for(let i=v.length;i<C.n;i++)r.colas.push(una(i,0));son.boing(C.n);muestra();await di('tiene_'+C.n)}else if(d.obj){C.obj=d.obj;son.clin(3);muestra();await di(C.obj+'_'+C.n)}else{C.col=d.col;son.sube();muestra();r.modo='salta';await espera(.7);r.modo=''}}
/* ---- las palabras del cuento (Rubén, 31-dic, 14:02: «No vi una sección para aprender las palabras que se usan en el juego: ratón, cola, vaso, mango, etc»).
   «Cosas» y «Números»: se tocan en el dibujo. «Cómo es» y «Qué dicen»: una escenita por palabra. En todas, «¿Te las sabes?» pregunta. ---- */
const PAL={cosas:['raton','cola','mama','visita','mano','casa','escuela','taza','te','vaso','agua','mango'],numeros:['1','2','3','4','5','6','7','8','9'],como:['pequeno','grande','buena','muy','adentro','donde','hay','nohay','mi','tu'],dicen:['chao','quepaso','mira','comoesta','guau','bravo','gracias','divertiste']};
const L={g:'cosas',i:0,q:null,n:0},IGUAL={taza:['taza','te'],agua:['agua','vaso']};
function dibujaCosas(){pon('f_casa');actor(null,140,400,215,{pal:'casa',...retrato('f_camino',0,372,330,360),z:1});actor(null,742,395,205,{pal:'escuela',...retrato('f_escuela',420,300,480,400),z:1});
  actor('mama_adios',155,880,410,{pal:'mama'});L.r=actor('raton_feliz',425,890,330,{pal:'raton',colas:1,menea:.22});actor('inv1',792,850,290,{pal:'visita',flip:-1});actor('mano',446,475,170,{pal:'mano',sombra:0,z:1});
  actor('taza',110,1120,140,{pal:'taza'});actor('cha',285,1125,190,{pal:'te'});actor('pani',455,1125,185,{pal:'vaso'});actor('gota',612,1120,165,{pal:'agua'});actor('keri',785,1125,165,{pal:'mango'})}
function dibujaNumeros(){pon('f_camino');PAL.numeros.forEach((n,i)=>actor(null,190+(i%3)*260,235+Math.floor(i/3)*215,190,{pal:n,...globo(n,NUM[+n],Teatro.COL.arco[i]),paso:q=>{q.rot=Math.sin(S.T*1.6+i)*.05},z:1}));L.r=actor('raton_gana',450,1140,420,{colas:[],menea:.16,z:900})}
const deja=(r,n)=>{const v=r.colas.filter(c=>c.m>0);v.slice(n).forEach(c=>c.m=0);for(let i=v.length;i<n;i++){const c=una(i,0);r.colas.push(c)}};
const CARTA={
  pequeno(){pon('f_escuela');actor('elefanta_a',620,1090,760);return actor('raton_gana',270,1080,200,{colas:7,z:3000,modo:'salta'})},
  grande(){pon('f_escuela');actor('raton_gana',180,1100,200,{colas:7,z:3000});return actor('elefanta_a',560,1090,780,{modo:'salta'})},
  buena(){pon('f_casa');actor('mama_aplaude',700,1060,560);const r=actor('raton_gana',330,1090,430,{colas:1});chispa('estrella',560,700,9);chispa('corazon',330,600,6);return r},
  muy(){pon('f_camino');const r=actor('raton_gana',450,1090,470,{colas:[],menea:.16});brotan(r,9,.1).catch(()=>{});return r},
  adentro(){pon('f_camino');const r=actor('raton_feliz',450,1090,500,{colas:3});r.paso=()=>{const t=Math.floor(S.T*.9)%2;if(r.t!==t){r.t=t;if(t)esconde(r);else if(r.colas.filter(c=>c.m>0).length<3){r.colas.push(una(2,0));son.boing(4)}}};return r},
  donde(){pon('f_escuela');const a=actor('ardilla_a',330,1080,470);a.paso=()=>{a.flip=Math.sin(S.T*2.2)>0?1:-1};const r=actor('raton_triste',760,905,190,{z:1});r.paso=()=>{r.y=980-120*Math.max(0,Math.sin(S.T*1.1))};for(let i=0;i<3;i++)palabra('?',200+i*170,520-i%2*70,120,1.6);return a},
  hay(){pon('f_casa');const m=actor('keri',450,960,360,{modo:'baila'});chispa('estrella',450,760,10);return m},
  nohay(){pon('f_casa');const m=actor('keri',450,960,360);const r=actor('raton_triste',790,1100,330,{colas:[]});(async()=>{await espera(.45);son.plop();await anima(m,{esc:0},.25);Teatro.quita(m)})().catch(()=>{});return r},
  mi(){pon('f_camino');const r=actor('raton_feliz',450,1090,500,{colas:3});chispa('corazon',450,640,10);return r},
  tu(){pon('f_casa');actor('raton_feliz',290,1090,390,{colas:3});const m=actor('mama_oye',660,1050,590);chispa('corazon',300,650,6);return m},
  chao(){pon('f_casa');const m=actor('mama_adios',270,1030,570);const r=actor('raton_feliz',630,1090,400,{colas:7,modo:'salta'});return[m,r]},
  quepaso(){pon('f_casa',{tinte:[56,38,92,.22]});actor('raton_triste',290,1090,390);return actor('mama_oye',650,1050,590)},
  mira(){pon('f_casa');return actor('raton_gana',450,1100,460,{colas:7,menea:.1,modo:'salta'})},
  comoesta(){pon('f_casa');actor('mama_adios',230,1050,540);return actor('inv1',640,1060,520,{flip:-1})},
  guau(){pon('f_escuela');actor('raton_gana',620,1100,380,{colas:7});return actor('coneja_a',260,1090,470,{modo:'salta',flip:-1})},
  bravo(){pon('f_casa');actor('raton_gana',270,1090,380,{colas:7});son.aplauso(1.2);return actor('mama_aplaude',650,1060,580)},
  gracias(){pon('f_casa');return actor('inv7',450,1060,600,{lleva:C.obj})},
  divertiste(){pon('f_escuela');const K=ninos('a',{modo:'salta'});llueve(60);actor('raton_gana',450,1130,390,{colas:7,modo:'baila'});return K}};
function botones(){const c=L.g==='como'||L.g==='dicen',q=!!L.q;$('#pal-antes').hidden=$('#pal-sigue').hidden=!c||q;$('#pal-todas').hidden=c||q;$('#opc').hidden=!(q&&c);$('#pal-g').hidden=q&&c;$('#pal-juega').textContent=q?'Volver a las palabras':'¿Te las sabes?';$('#frase').classList.toggle('una',q&&c);$('#pal-juega').classList.toggle('fuerte',!q);
  let s={};try{s=JSON.parse(localStorage.getItem('cuento01_pal')||'{}')}catch(e){}document.querySelectorAll('#pal-g button').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.g===L.g));b.classList.toggle('sabe',!!s[b.dataset.g])})}
const pide=t=>{limpia();$('#quien').textContent=t;$('#repite').hidden=true};
function grupo(g){corta();limpia();modo='palabras';L.g=g;L.q=null;vista('palabras');S.iris=1;S.telon=0;S.mias=false;musica(null);botones();
  if(g==='como'||g==='dicen')return carta(0);
  g==='cosas'?dibujaCosas():dibujaNumeros();pide(g==='cosas'?'Toca un dibujo y oye cómo se dice':'Toca un número');$('#gu').textContent='👆';
  S.toque=(x,y)=>{const t=queToca(x,y);if(t&&!L.q)lanza(()=>dice1(t));else if(t&&L.q)lanza(()=>marca(t))}}
/* qué palabra hay debajo del dedo: la cola se toca aparte del ratón */
function queToca(x,y){const a=tocado(x,y);if(L.g==='cosas'&&L.r&&Math.abs(x-L.r.x)>70&&(colaCerca(L.r,x,y,24)||colaCerca(L.r,x,y,44)&&(!a||a===L.r)))return'cola';return a?a.pal:null}
const quienEs=t=>t==='cola'?L.r:S.A.find(a=>a.pal===t);
async function dice1(t,o={}){const n=++L.n,a=quienEs(t);Teatro.calla();S.A.forEach(q=>{if(q.pal)q.modo=''});texto('p_'+t);$('#quien').textContent='';$('#repite').hidden=false;
  if(t==='cola'){L.r.menea=.75;L.r.agita=9;const p=L.r.colas[0]&&L.r.colas[0].punta;if(p)chispa('estrella',...punta(L.r,L.r.colas[0]),6,46)}else if(a)a.modo='salta';
  if(L.g==='numeros'){deja(L.r,+t);son.boing(+t);L.r.modo='salta'}else if(!o.callado)son.clin(3);
  if(a&&L.g==='cosas')palabra(VOZ['p_'+t].g,Math.max(150,Math.min(750,t==='cola'?a.x+190:a.x)),(t==='cola'?a.y-a.h*.6:a.y-a.h)-40,84,1.3);
  await voz('p_'+t,a);await espera(.35);if(n===L.n){if(a)a.modo='';L.r.modo='';L.r.menea=.22;L.r.agita=3.2}}
async function todas(){if(L.q)return;const k=Teatro.turno(),n0=L.n+1;for(const t of PAL[L.g]){if(L.n>n0+PAL[L.g].indexOf(t)-1)return;await dice1(t);if(k!==Teatro.turno())return;await espera(.25)}}
async function carta(i){const P=PAL[L.g];corta();L.i=(i+P.length)%P.length;const t=P[L.i],n=++L.n;L.a=CARTA[t]();S.iris=1;texto('p_'+t);$('#quien').textContent=(L.i+1)+' de '+P.length;$('#repite').hidden=false;await espera(.35);palabra(VOZ['p_'+t].g,450,250,VOZ['p_'+t].g.length>8?110:150,1.6);await voz('p_'+t,L.a)}
function repite(){if(L.q){if(!L.q.ocupado)return pregunta(true);return}const t=($('#frase').dataset.id||'').slice(2);if(!t)return;return L.g==='cosas'||L.g==='numeros'?dice1(t):voz('p_'+t,L.a)}
/* ---- ¿Te las sabes? ---- */
async function examen(){const g=L.g,c=g==='como'||g==='dicen';Promise.resolve(grupo(g)).catch(()=>{});L.q={L:baraja(PAL[g]).slice(0,g==='numeros'?9:8),i:0,est:0,f:0,c};if(c)corta();botones();musica('juego');await pregunta()}
async function pregunta(otra){const q=L.q;if(q.i>=q.L.length)return finExamen();const t=q.L[q.i];q.ocupado=true;Teatro.calla();
  if(q.c){if(!otra){corta();musica('juego');L.a=CARTA[t]();S.iris=1;q.f=0;const o=baraja([t,...baraja(PAL[L.g].filter(x=>x!==t)).slice(0,2)]);$('#opc').replaceChildren(...o.map(x=>{const b=document.createElement('button');b.type='button';b.dataset.op=x;b.lang='gu';b.textContent=VOZ['p_'+x].g;const s=document.createElement('small');s.textContent=VOZ['p_'+x].s;b.append(s);return b}))}pide((q.i+1)+' de '+q.L.length+' · ¿Cómo se dice?');$('#gu').textContent=VOZ['p_'+t].e;q.ocupado=false;return}
  if(!otra)q.f=0;const ver=q.i<3||q.f>0;pide((q.i+1)+' de '+q.L.length+(L.g==='cosas'?' · ¿Dónde está?':' · Toca el número'));if(ver){$('#gu').textContent=VOZ['p_'+t].g;$('#su').textContent='(suena como: '+VOZ['p_'+t].s+')'}else $('#gu').textContent='👂';$('#repite').hidden=false;q.ocupado=false;await voz('p_'+t)}
async function acierta(t){const q=L.q;q.ocupado=true;Teatro.calla();if(!q.f)q.est++;son.bien();texto('p_'+t);$('#quien').textContent=q.f?'¡Eso es!':'¡Muy bien!'}
async function marca(t){const q=L.q;if(q.ocupado)return;const b=q.L[q.i],a=quienEs(t);if(t===b||(IGUAL[b]||[]).includes(t)){await acierta(b);const x=quienEs(b);if(b==='cola'){L.r.menea=.75;L.r.agita=9}else x.modo='salta';chispa('estrella',x.x,x.y-x.h*.6,10);
    if(L.g==='numeros'){deja(L.r,+b);L.r.modo='salta';son.plop();anima(x,{esc:0},.22).catch(()=>{});chispa('corazon',x.x,x.y-x.h*.5,5)}
    await voz('p_'+b);await espera(.5);x.modo='';L.r.modo='';L.r.menea=.22;L.r.agita=3.2;q.i++;return pregunta()}
  q.ocupado=true;q.f++;son.mal();Teatro.calla();a.modo='tiembla';texto('p_'+t);$('#quien').textContent='Esa es otra:';await voz('p_'+t,a);await espera(.45);a.modo='';await pregunta(true)}
async function opina(t,b){const q=L.q;if(!q||q.ocupado)return;const x=q.L[q.i];if(t===x){b.classList.add('bien');await acierta(t);[].concat(L.a).forEach(a=>a.modo='salta');chispa('estrella',450,600,12);await voz('p_'+t,L.a);await espera(.6);q.i++;return pregunta()}
  q.ocupado=true;q.f++;b.classList.add('mal');son.mal();texto('p_'+t);$('#quien').textContent='Esa es otra:';await voz('p_'+t);await espera(.5);await pregunta(true)}
async function finExamen(){const q=L.q,b=q.est>=q.L.length*.8;if(b)try{const s=JSON.parse(localStorage.getItem('cuento01_pal')||'{}');s[L.g]=1;localStorage.setItem('cuento01_pal',JSON.stringify(s))}catch(e){}
  corta();pon('f_escuela');S.iris=1;ninos('a',{modo:'salta'});const r=actor('raton_gana',450,1130,400,{colas:7,modo:'baila'});musica('fiesta');llueve(110);son.aplauso(2.2);resultado(q.est,q.L.length,'examen');L.q=null;await voz('p_bravo',r)}
/* ---- vistas y botones ---- */
const V=['inicio','palabras','cine','fin','juego','asino','res','cambia','papel'];
function vista(v){V.forEach(k=>$('#'+k).hidden=k!==v);$('#frase').hidden=['inicio','papel','fin','res'].includes(v);$('#espanol').hidden=!['cine','juego','asino','cambia'].includes(v);$('#repite').hidden=!['asino','palabras'].includes(v);$('#lado').scrollTop=0;document.body.dataset.v=v;if(v!=='cine'){$('#aro').hidden=true;$('#oirme').hidden=true}ponPausa(false);if(listo&&v!=='palabras')$('#opc').hidden=true}
const pinta=()=>{$('#graba-si').hidden=!Micro.sin;$('#graba-no').hidden=!!Micro.sin};
function ponPausa(v){pausa(v);$('#pausa').setAttribute('aria-label',v?'Seguir':'Pausa');$('#pausa').classList.toggle('en',v)}
function puntos(){$('#puntos').replaceChildren(...ESC.map((e,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Escena '+(i+1)+': '+e[0]);b.className=i===esc?'va':i<esc?'ya':'';b.onclick=()=>lanza(()=>cine(i));return b}))}
const lanza=f=>{despierta();Promise.resolve().then(f).catch(e=>{if(e!==CORTE)console.error(e)})};
const IR={palabras:()=>grupo(L.g),examen:()=>examen(),cine:()=>{C.yo=null;S.mias=false;Object.assign(C,{n:7,obj:'cha',col:'rosa'});return cine()},otra:()=>cine(),mia:()=>{C.yo=null;S.mias=false;return cine()},conmivoz:()=>{C.yo=null;S.mias=true;return cine()},juego,asino,cambia,papel:()=>{S.mias=false;pinta();corta();limpia();modo='papel';vista('papel');pon('f_casa');S.iris=1;S.telon=0;musica('suave');actor('mama_adios',210,1010,560);actor('raton_feliz',520,1110,430,{colas:C.n});actor('pajaro_a',770,1000,280,{modo:'baila',flip:-1})}};
/* el botón «atrás» del teléfono (y «Salir») vuelve a la portada del cuento: al entrar a una parte se suma una sola página al historial */
$('#atras').addEventListener('click',e=>{if(modo!=='inicio'){e.preventDefault();e.stopImmediatePropagation();va('inicio')}},true);
function va(q){if(q==='inicio'){if(location.hash)history.back();else lanza(portada);return}if(!location.hash)history.pushState({c:1},'','#'+q);else history.replaceState(history.state,'','#'+q);lanza(IR[q])}
addEventListener('popstate',()=>{if(!location.hash&&modo!=='inicio'&&listo)lanza(portada)});
function papel(yo){const v=()=>{for(const k in MIAS)delete MIAS[k];C.yo=yo;lanza(()=>cine())};if(Micro.sin)return v();despierta();Teatro.sesion('play-and-record');Micro.abrir(v).then(s=>{s.getTracks().forEach(t=>t.stop());Teatro.sesion('playback');v()}).catch(()=>Teatro.sesion('playback'))}
document.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;const d=b.dataset;if(d.ir&&listo)va(d.ir);else if(d.yo)papel(d.yo);else if(b.id==='graba-otra'){Micro.con();pinta()}else if(b.id==='lista')ya=true;else if(d.n||d.obj||d.col)lanza(()=>elige(d));else if(d.r)lanza(()=>contesta(d.r==='si'));
  else if(b.id==='pausa'){despierta();ponPausa(!S.pausa)}else if(b.id==='antes')lanza(()=>cine(Math.max(0,esc-1)));else if(b.id==='despues')lanza(()=>esc<ESC.length-1?cine(esc+1):(corta(),finCine()));
  else if(b.id==='ya')lanza(responde);else if(b.id==='otravez')lanza(()=>J&&!J.ocupado&&dice('d_'+J.n,J.ron<3||J.fallos>0));else if(b.id==='repite')lanza(()=>modo==='palabras'?repite():N&&!N.ocupado&&di(N.L[N.i].id,N.c));
  else if(d.g)lanza(()=>grupo(d.g));else if(d.op)lanza(()=>opina(d.op,b));else if(b.id==='pal-todas')lanza(todas);else if(b.id==='pal-juega')lanza(()=>L.q?grupo(L.g):examen());else if(b.id==='pal-antes'||b.id==='pal-sigue')lanza(()=>carta(L.i+(b.id==='pal-sigue'?1:-1)));
  else if(b.id==='oirme')oir=true;else if(b.id==='espanol'){const v=document.body.classList.toggle('es');b.setAttribute('aria-pressed',String(v));try{localStorage.setItem('cuento-es',v?'1':'')}catch(e){}}
  else if(b.id==='sorpresa'){const n=[3,5,7,9].filter(q=>q!==C.n),o=['cha','pani','keri'].filter(q=>q!==C.obj),c=['rosa','arco','mar'].filter(q=>q!==C.col);C.obj=o[azar(o.length)];C.col=c[azar(c.length)];lanza(()=>elige({n:n[azar(n.length)]}))}});
document.addEventListener('keydown',e=>{if(e.key===' '&&modo==='cine'&&!e.target.closest('button')){e.preventDefault();ponPausa(!S.pausa)}});
try{if(localStorage.getItem('cuento-es')){document.body.classList.add('es');$('#espanol').setAttribute('aria-pressed','true')}}catch(e){}
if(location.hash)history.replaceState(null,'',location.pathname+location.search);
S.iris=0;vista('inicio');try{document.fonts.load('800 90px "Baloo Bhai 2"',NUM.join(''))}catch(e){}
const primero=['f_camino','raton_feliz','raton_gana','pajaro_a','coneja_a','estrella'],resto=FIG.filter(k=>!primero.includes(k));
imagenes(primero,()=>{}).then(()=>{portada();anima(S,{iris:1},.01);S.iris=0;anima(S,{iris:1},.8).catch(()=>{});return imagenes(resto,p=>{$('#carga').textContent='Preparando el teatro… '+Math.round(p*100)+' %'})}).then(()=>{listo=true;$('#carga').hidden=true;$('#como').hidden=false;document.querySelectorAll('[data-ir]').forEach(b=>b.disabled=false);Object.keys(VOZ).reduce((p,k)=>p.then(()=>carga(k)),Promise.resolve())});
window.CUENTO={C,L,ESC,estado:()=>({modo,esc,J,N})};
}).catch(e=>{console.error(e);document.getElementById('carga').textContent='No se pudo abrir el cuento. Revisa tu conexión y vuelve a entrar.'});
