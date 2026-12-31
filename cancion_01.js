/* cancion_01.js (Claude, 31-dic-2026): «Las siete colas», la canción del cuento 1. Letra nuestra, con frases del cuento; melodía de Eleven Music (cómo se hizo: _claude\historias\canciones). Aquí están solo las escenas; el motor es cancion.js. */
window.RUTA={i:'imagenes/cuentos/01/',a:'audios/cuentos/01/'};window.VOZ={};
fetch('data/cuentos/cancion_01.json').then(r=>r.json()).then(datos=>{'use strict';
const {S,suave,rebote,espera,anima,actor,una,palabra,llueve,chispa}=Teatro;
function pon(bg,o={}){S.A=[];S.bg=bg;S.cam={x:450,y:600,z:1};S.tinte=o.tinte||[20,24,60,0];S.sol=-1;S.telon=0}
const abre=(x=450,y=700,d=.6)=>{S.ix=x;S.iy=y;S.iris=0;return anima(S,{iris:1},d,suave)},cierra=(x=450,y=800,d=.5)=>{S.ix=x;S.iy=y;return anima(S,{iris:0},d,suave)};
async function camina(a,x,d){a.flip=x<a.x?-1:1;a.modo='anda';await anima(a,{x},d,t=>t);a.modo=''}
const NIN=['ardilla','coneja','pajaro','elefanta'],PUE=[[128,985,300],[272,900,265],[636,905,262],[776,990,312]],SIL=[[110,1110,270],[118,890,255],[275,790,240],[450,755,235],[625,790,240],[782,890,255],[790,1110,270]];
const ninos=X=>NIN.map((q,i)=>{const [x,y,h]=PUE[i],a=actor(q+'_a',x,y,h,{flip:q==='pajaro'||q==='coneja'?-1:1});a.paso=X.ritmo(i%2);return a});
const pone=async(r,o)=>{for(const c of r.colas){c.lleva=o;c.le=0;anima(c,{le:1},.28,rebote).catch(()=>{});await espera(.07)}};
Cancion({datos,voz:'cancion_voz',musica:'cancion_musica',
figuras:['f_camino','raton_gana','raton_feliz','f_casa','f_escuela','raton_corre','ardilla_a','coneja_a','pajaro_a','elefanta_a','inv1','inv2','inv3','inv4','inv5','inv6','inv7','mama_aplaude','mama_adios','cha','pani','keri','corazon','estrella'],
portada(){pon('f_camino');S.iris=1;S.color='arco';const r=actor('raton_gana',450,1105,560,{colas:7});r.modo='baila'},
ensayo(){pon('f_camino');S.iris=1;S.color='arco';return actor('raton_feliz',450,1080,500,{colas:7})},
async escena(X){const {T,TN,llega,ritmo,ve,grita}=X;
  S.color='rosa';pon('f_camino');const r=X.actua(actor('raton_corre',-190,1050,430,{colas:[]}));ve(abre());await llega(.8);await camina(r,450,2);r.img='raton_gana';r.paso=ritmo();chispa('estrella',450,560,7);
  await llega(7.2);r.img='raton_feliz';await anima(S.cam,{x:450,y:830,z:1.25},.8);await llega(13.8);r.img='raton_gana';ve(anima(S.cam,{x:450,y:690,z:1.06},.5));
  if(X.modo()!=='atrapa')for(let i=0;i<7;i++){await llega(TN[i]-.03);X.brota(i)}   // jugando, cada cola sale solo si la tocan a tiempo
  await llega(18.75);for(let i=0;i<7;i++)if(!r.colas.some(c=>c.k===i))r.colas.push(una(i,0));r.colas.sort((a,b)=>a.k-b.k);
  const K=ninos(X);K.forEach(k=>{k.esc=0;ve(anima(k,{esc:1},.4,rebote))});S.color='arco';ve(anima(S.cam,{x:450,y:600,z:1},.5));
  await llega(T(4,0));grita('સાત');await llega(T(4,4));grita('સાત');await llega(T(5,0));chispa('corazon',450,620,8,66);await llega(T(5,4));chispa('corazon',450,620,14,72);
  await llega(28.2);llueve(60);K.forEach((k,i)=>{k.h*=.92;k.paso=q=>{const g=(X.ahora()-28.2)*2*Math.PI/4.8+i*Math.PI/2+3.6;q.x=450+345*Math.cos(g);q.y=975+110*Math.sin(g);ritmo(i%2)(q)}});
  await llega(32.6);await cierra(450,900,.35);pon('f_casa');const V=SIL.map(([x,y,h],i)=>{const a=actor('inv'+(i+1),x,y,h,{flip:x>450&&i!==3?-1:1,esc:0});a.paso=ritmo(i%2,.8);return a}),q=X.actua(actor('raton_corre',-200,1140,340,{colas:7,menea:.12,agita:2.4,z:2200}));await abre(450,800,.4);
  for(let i=0;i<7;i++){ve(anima(V[i],{esc:1},.35,rebote));await espera(.24)}
  await llega(T(6,3));grita('સાત');await camina(q,450,1.1);q.img='raton_gana';q.paso=ritmo(0,.7);await llega(T(7,0)-.1);ve(pone(q,'cha'));await llega(T(7,3)-.1);ve(pone(q,'pani'));await llega(T(8,0)-.1);ve(pone(q,'keri'));await llega(T(8,2));chispa('estrella',450,650,10);S.tiembla=.3;
  await llega(43.9);for(let i=0;i<7;i++){const c=q.colas[i],p=q.M&&c.punta?Teatro.punta(q,c):[450,600],g=V[i];c.lleva=null;const o=actor('keri',p[0],p[1],82,{z:4000,sombra:0});ve(anima(o,{x:g.x},.44,t=>t));ve(anima(o,{y:g.y-g.h*.42},.44,t=>t*t).then(()=>{Teatro.quita(o);g.lleva='keri'}));await espera(.3)}
  await llega(46.9);await cierra(450,900,.35);pon('f_escuela',{tinte:[255,220,130,.08]});const N=ninos(X),z=X.actua(actor('raton_gana',450,1130,400,{colas:7}));z.paso=ritmo();await abre(450,800,.4);await llega(T(9,0));grita('સાત');await llega(T(9,4));grita('સાત');
  const m=actor('mama_adios',1080,1090,560,{z:1200});ve(anima(m,{x:735},.9));N[3].x=905;await llega(T(10,0));m.img='mama_aplaude';m.paso=ritmo(1,.7);palabra('શાબાશ!',450,300,130,1.4);chispa('corazon',560,620,12,72);
  await llega(T(10,2));llueve(70);await llega(T(11,0));grita('સાત',210);llueve(130);chispa('estrella',450,600,14);await llega(60.5)}})
}).catch(e=>{console.error(e);document.getElementById('carga').textContent='No se pudo abrir la canción. Revisa tu conexión y vuelve a entrar.'});
