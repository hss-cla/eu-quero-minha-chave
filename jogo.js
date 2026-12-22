// Eu quero minha chave!: corrida em 3 pistas. Regras em corrida.js; aqui é desenho, som e dedo.
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
// a rua curva para baixo no horizonte: vale para todo material da cena
THREE.ShaderChunk.project_vertex=THREE.ShaderChunk.project_vertex.replace('gl_Position =','{float cv=max(0.,-mvPosition.z-9.);mvPosition.y-=cv*cv*.0035;}\ngl_Position =');
const {V,clamp,mix,mesh,caixa,cadeado,funde}=await import('./boneco.js');
const {PISTA,FRASES,nova,passo,move,piloto,escapou}=await import('./corrida.js');
const $=i=>document.getElementById(i),jogo=$('jogo'),calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;
const suave=k=>{k=clamp(k);return k*k*(3-2*k)},ruido=(t,s)=>Math.sin(t*37.1+s*9.7)*.5+Math.sin(t*61.7+s*3.1)*.3+Math.sin(t*23.3+s*5.9)*.2;
const guarda={le(k,d){try{return JSON.parse(localStorage.getItem('chave-'+k))??d}catch{return d}},poe(k,v){try{localStorage.setItem('chave-'+k,JSON.stringify(v))}catch{}}};

// ---------- som. Voz e trilha em <audio> (tocam com o iPhone no silencioso); efeitos curtos em Web Audio (resposta imediata)
const FALA={chave:3.35,bora:.25,pegar:7.05,acorda:9.9,desgracado:11.45,odio:46,possesso:48.4,irresp:12.86,zap1:16.95,zap2:21.97,zap3:24.53,zap4:30.66,zap5:35.23,zap6:38,zap7:41.41},MIDIA=['pegou','ronco','musica'],LONGOS=[...Object.keys(FALA),...MIDIA],CURTOS=['puxa','pop','zapin','moeda','letra0','letra1','letra2','letra3','pulo','desliza','lado','quebra','tropeca'];
let mudo=guarda.le('mudo',false);const som={},buf={};const F=await(await fetch('fala.json')).json();
// voz em Web Audio, já decodificada: começa e para na hora, sem uma fala por cima da outra
const Off=window.OfflineAudioContext||window.webkitOfflineAudioContext,deco=new Off(1,1,44100),abreSom=b=>new Promise((s,n)=>{const p=deco.decodeAudioData(b,s,n);p?.catch?.(n)});
class Voz{constructor(b){this.b=b;this.o=0;this.m=mudo;this.s=null}get duration(){return this.b.duration}get currentTime(){return this.s?Math.min(this.b.duration,this.o+Math.max(0,ctx.currentTime-this.t)):this.o}set currentTime(v){this.o=v}get muted(){return this.m}set muted(v){this.m=v;if(this.g)this.g.gain.value=v?0:1}
  play(){if(!ctx)return Promise.reject();if(this.s)return Promise.resolve();const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=this.b;g.gain.value=this.m?0:1;s.connect(g).connect(ctx.destination);this.t=ctx.currentTime;s.start(0,this.o);this.s=s;this.g=g;s.onended=()=>{if(this.s===s){this.s=null;this.o=0;this.onended?.()}};return Promise.resolve()}
  pause(){const s=this.s;if(!s)return;this.o=this.currentTime;this.s=null;const t=ctx.currentTime;this.g.gain.setValueAtTime(this.m?0:1,t);this.g.gain.linearRampToValueAtTime(0,t+.03);s.stop(t+.04)}}
await Promise.all([...Object.keys(FALA).map(async n=>{som[n]=new Voz(await abreSom(await(await fetch(n+'.mp4')).arrayBuffer()))}),...MIDIA.map(async n=>{const a=new Audio();a.preload='auto';a.src=URL.createObjectURL(new Blob([await(await fetch(n+'.mp4')).arrayBuffer()],{type:'audio/mp4'}));a.muted=mudo;som[n]=a}),...CURTOS.map(async n=>{buf[n]=await abreSom(await(await fetch(n+'.wav')).arrayBuffer())})]);
som.musica.loop=true;let ctx=null,liberado=false;
function libera(){if(liberado){if(ctx&&ctx.state!=='running')ctx.resume?.();return}liberado=true;try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
  for(const n of MIDIA){const a=som[n];a.muted=true;const fim=()=>{if(n!=='musica'&&voz!==n&&!(n==='ronco'&&modo!=='intro')){a.pause();a.currentTime=0}a.muted=mudo};const p=a.play();p?p.then(fim,()=>{a.muted=mudo}):fim()}
  try{ctx=new(window.AudioContext||window.webkitAudioContext)();ctx.resume?.()}catch{ctx=null}}
const curto=(n,g=1)=>{if(!ctx||mudo||!(buf[n]instanceof AudioBuffer))return;const s=ctx.createBufferSource(),v=ctx.createGain();s.buffer=buf[n];v.gain.value=g;s.connect(v).connect(ctx.destination);s.start()};
let voz=null,tVozIni=0;const fala=n=>{if(voz&&som[voz])som[voz].pause();voz=n;tVozIni=performance.now();const a=som[n];try{a.currentTime=0}catch{}a.play()?.catch(()=>{});a.onended=()=>{if(voz===n)voz=null}};
const cala=()=>{if(voz){som[voz].pause();voz=null}};
const at=(k,t)=>{const i=clamp(t*30,0,F.vol.length-1.001),j=i|0;return mix(F[k][j],F[k][j+1],i-j)};
const tVoz=()=>voz?FALA[voz]+(som[voz].currentTime||0):null;

// ---------- cena
await document.fonts.load('40px Grito');
const r=new THREE.WebGLRenderer({canvas:$('tela'),antialias:true,powerPreference:'high-performance'});r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.12;r.autoClear=false;
const C=new THREE.Scene();C.environment=new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(),.04).texture;C.environmentIntensity=.35;
const canv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};
const CEUS=[['#2f9be6','#c9efff'],['#f2694f','#ffdf9e'],['#23256e','#a08fe6']],CEUT=CEUS.map(([a,b])=>canv(4,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h*.62);g.addColorStop(0,a);g.addColorStop(1,b);x.fillStyle=g;x.fillRect(0,0,w,h)}));let ceu=CEUT[0];const nev=new THREE.Fog('#c9efff',42,90);C.fog=nev;C.background=ceu;
const sol=new THREE.DirectionalLight('#fff3d0',2.6);sol.position.set(4,9,6);const hemi=new THREE.HemisphereLight('#e8f6ff','#b08a60',1.5),frente=new THREE.DirectionalLight('#fff',0);frente.position.set(0,3,-8);C.add(sol,sol.target,hemi,frente);
const cam=new THREE.PerspectiveCamera(66,1,.1,140),camR=new THREE.PerspectiveCamera(36,1,.1,30);camR.layers.set(1);for(const l of[sol,hemi,frente])l.layers.enable(1);
const lam=o=>new THREE.MeshLambertMaterial(o);
const m3=(g,m,p,x=0,y=0,z=0)=>{const o=mesh(g,m,p,x,y,z);o.castShadow=o.receiveShadow=false;return o};
// rua
const ruaT=canv(384,512,(x,w,h)=>{x.fillStyle='#8c86ad';x.fillRect(0,0,w,h);x.fillStyle='#837da5';for(let i=0;i<3;i++)for(let j=0;j<4;j++)if((i+j)%2)x.fillRect(i*128,j*128,128,128);x.fillStyle='#fffbe6';for(const a of[128,256])for(let j=0;j<4;j++)x.fillRect(a-5,j*128+18,10,74)});ruaT.wrapT=THREE.RepeatWrapping;ruaT.repeat.set(1,15);
m3(new THREE.PlaneGeometry(6.2,120,1,60).rotateX(-Math.PI/2),lam({map:ruaT}),C,0,0,-50);
const calT=canv(128,256,(x,w,h)=>{x.fillStyle='#f3cf9c';x.fillRect(0,0,w,h);x.fillStyle='#eac28a';x.fillRect(0,0,w,128);x.fillStyle='#dcae74';x.fillRect(0,0,w,5);x.fillRect(0,128,w,5)});calT.wrapT=THREE.RepeatWrapping;calT.repeat.set(1,30);
for(const s of[-1,1]){m3(new THREE.PlaneGeometry(9,120,1,60).rotateX(-Math.PI/2),lam({map:calT}),C,s*7.75,.22,-50);m3(new THREE.BoxGeometry(.28,.24,120,1,1,60),lam({color:'#fffbe6'}),C,s*3.24,.12,-50)}
// casas, postes e árvores que passam
const fach=(cor,jan,porta)=>canv(256,256,(x)=>{x.fillStyle=cor;x.fillRect(0,0,256,256);for(let i=0;i<3;i++)for(let j=0;j<2;j++){x.fillStyle='#fff6cf';x.fillRect(22+i*78,22+j*84,56,62);x.fillStyle=jan;x.fillRect(28+i*78,28+j*84,44,50);x.fillStyle='#fff8';x.fillRect(28+i*78,28+j*84,16,50)}x.fillStyle=porta;x.fillRect(100,190,56,66);x.fillStyle='#ffcf2e';x.beginPath();x.arc(144,226,5,0,7);x.fill()});
const CASAS=[['#3aa1d8','#1c5a86','#ea4530'],['#ffcf5a','#8e4b1c','#1c5a86'],['#ef7f9a','#7a1f3a','#fff6cf'],['#58b98c','#1d5a44','#ea4530'],['#f1eec0','#3aa1d8','#8e1a1c']].map(a=>lam({map:fach(...a)})),telha=lam({color:'#c9503f'}),tronco=lam({color:'#7b4a34'}),folha=lam({color:'#4fb474',flatShading:true}),poste=lam({color:'#4a4468'}),luzM=new THREE.MeshBasicMaterial({color:'#fff3b0'});
const lados=[];for(const s of[-1,1])for(let i=0;i<9;i++){const g=new THREE.Group;C.add(g);const h=4.6+((i*7+(s>0?3:0))%5)*.8,m=CASAS[(i*2+(s>0?1:0))%5];m3(new THREE.BoxGeometry(5,h,8.6),m,g,s*8.6,h/2,0);const t=m3(new THREE.CylinderGeometry(.01,3.9,1.9,4,1),telha,g,s*8.6,h+.9,0);t.rotation.y=Math.PI/4;t.scale.set(1,1,1.5);
  if(i%2){m3(new THREE.CylinderGeometry(.1,.14,1.7,8),tronco,g,s*5.3,1,3.4);m3(new THREE.IcosahedronGeometry(1,1),folha,g,s*5.3,2.5,3.4)}else{m3(new THREE.CylinderGeometry(.07,.09,4.4,8),poste,g,s*4.6,2.3,3.4);m3(new THREE.SphereGeometry(.3,12,8),luzM,g,s*4.6,4.6,3.4)}
  funde(g);g.userData.o=i*10.2;lados.push(g)}
const VOLTA=9*10.2;
const nuv=new THREE.Group;C.add(nuv);for(let i=0;i<6;i++){const g=new THREE.Group;nuv.add(g);g.position.set((i-2.5)*13,20+(i%3)*4,-82);for(const[a,b,e]of[[0,0,3],[2.8,-.4,2.2],[-2.7,-.5,2]])m3(new THREE.SphereGeometry(e,12,8),new THREE.MeshBasicMaterial({color:'#fff',fog:false,toneMapped:false}),g,a,b,0)}

// ---------- obstáculos: um molde por tipo, cópias reaproveitadas
const chT=(t,c1,c2,w=512,h=160,f=108)=>canv(w,h,(x)=>{x.fillStyle=c1;x.fillRect(0,0,w,h);x.fillStyle=c2;x.font=f+'px Grito';x.textAlign='center';x.textBaseline='middle';x.fillText(t,w/2,h/2+4)});
const papel=lam({color:'#c98f55'}),aco2=new THREE.MeshStandardMaterial({color:'#c9ccd2',metalness:.8,roughness:.35}),verm=lam({color:'#ea4530'}),esc=lam({color:'#33444a'}),vin=lam({color:'#3a0a12'});
const chaoM=new THREE.MeshBasicMaterial({color:'#2a2145',transparent:true,opacity:.32,depthWrite:false}),pisa=(g,w,d)=>{const o=m3(new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2),chaoM,g,.12,.025,.08);return g};
const MOLDE={
 caixa(){const g=new THREE.Group;m3(new THREE.BoxGeometry(1.75,.82,.95),papel,g,0,.41,0);m3(new THREE.PlaneGeometry(1.6,.5),lam({map:chT('DEMITIDOS','#c98f55','#7a1b1a',512,160,96)}),g,0,.42,.48);m3(new THREE.BoxGeometry(1.76,.05,.24),lam({color:'#f1eec0'}),g,0,.83,0);return pisa(funde(g),2,1.25)},
 placa(){const g=new THREE.Group;for(const s of[-.86,.86])m3(new THREE.CylinderGeometry(.09,.09,2.2,10),aco2,g,s,1.1,0);m3(new THREE.BoxGeometry(1.95,.86,.22),verm,g,0,1.82,0);m3(new THREE.PlaneGeometry(1.8,.68),lam({map:chT('ABAIXA!','#fff6cf','#ea4530',512,194,140)}),g,0,1.82,.12);return pisa(funde(g),2,.5)},
 porta(){const G=new THREE.Group,g=new THREE.Group;G.add(g);g.scale.y=.8;m3(new THREE.BoxGeometry(1.85,3,.3),esc,g,0,1.5,-.05);m3(new THREE.BoxGeometry(1.55,2.75,.3),lam({color:'#7b98a0'}),g,0,1.42,.02);for(const y of[.75,2.05])m3(new THREE.BoxGeometry(1.2,.95,.1),lam({color:'#5d777e'}),g,0,y,.16);m3(new THREE.TorusGeometry(.14,.045,8,16),aco2,g,.52,1.4,.26);funde(g);return pisa(G,2.05,.7)},
 caminhao(){const G=new THREE.Group,g=new THREE.Group;G.add(g);g.scale.set(1,.74,.85);m3(new THREE.BoxGeometry(1.85,2.3,4.7),lam({color:'#fff6cf'}),g,0,1.65,1);m3(new THREE.PlaneGeometry(1.7,2.1),lam({map:canv(256,320,(x)=>{x.fillStyle='#fff6cf';x.fillRect(0,0,256,320);x.fillStyle='#3aa1d8';x.fillRect(0,110,256,96);x.fillStyle='#fff6cf';x.font='58px Grito';x.textAlign='center';x.fillText('EMPRESA',128,178);x.fillStyle='#3a0a12';x.fillRect(125,0,6,110);x.fillRect(125,206,6,114)})}),g,0,1.65,3.36);m3(new THREE.BoxGeometry(1.75,1.7,1.7),lam({color:'#3aa1d8'}),g,0,1.3,-2.3);for(const s of[-.85,.85])for(const z of[2.4,-2.2]){const w=m3(new THREE.CylinderGeometry(.42,.42,.3,16),vin,g,s,.42,z);w.rotation.z=Math.PI/2}for(const s of[-.7,.7])m3(new THREE.BoxGeometry(.24,.2,.06),verm,g,s,.62,3.38);funde(g);return pisa(G,2.1,6.2)},
 relogio(){const g=new THREE.Group,a=new THREE.Group;g.add(a);a.position.y=.78;const c=m3(new THREE.CylinderGeometry(.68,.68,.42,24),lam({color:'#ffcf2e'}),a);c.rotation.x=Math.PI/2;const f=m3(new THREE.CircleGeometry(.56,24),lam({map:canv(256,256,x=>{x.fillStyle='#fffdf0';x.fillRect(0,0,256,256);x.strokeStyle='#3a0a12';x.lineCap='round';x.lineWidth=16;x.beginPath();x.moveTo(128,128);x.lineTo(70,92);x.moveTo(128,128);x.lineTo(98,206);x.stroke();for(let i=0;i<12;i++){x.beginPath();x.arc(128+100*Math.cos(i*.5236),128+100*Math.sin(i*.5236),7,0,7);x.fillStyle='#3a0a12';x.fill()}})}),a,0,0,.22);for(const s of[-.42,.42]){m3(new THREE.SphereGeometry(.26,14,8,0,6.29,0,1.57),verm,a,s,.62,0).rotation.z=-s;m3(new THREE.CylinderGeometry(.07,.05,.3,8),vin,a,s,-.7,0)}funde(a);g.userData.a=a;return pisa(g,1.4,.7)}};
const piscina={},vivos=new Map;const pega=t=>{const g=(piscina[t]??=[]).pop()??MOLDE[t]();g.visible=true;if(!g.parent)C.add(g);return g},larga=(t,g)=>{g.visible=false;g.rotation.set(0,0,0);g.scale.setScalar(1);piscina[t].push(g)};
// palavras da frase: placa que gira devagar
const palavraM=FRASES.map(f=>f.map(w=>new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,fog:false,map:canv(512,256,x=>{x.font=`${Math.min(230,Math.round(900/w.length))}px Grito`;x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';x.lineWidth=44;x.strokeStyle='#3a0a12';x.strokeText(w,256,136);x.lineWidth=20;x.strokeStyle='#ea4530';x.strokeText(w,256,136);x.fillStyle='#ffe15a';x.fillText(w,256,136)})})));
// áudio recebido: balão verde com o play e a onda
MOLDE.zap=()=>{const g=new THREE.Group;g.userData.p=m3(new THREE.PlaneGeometry(1.9,.95),zapM,g,0,.1,0);const h=m3(new THREE.TorusGeometry(.95,.06,6,28),new THREE.MeshBasicMaterial({color:'#7dffa0'}),g,0,-1.05,0);h.rotation.x=Math.PI/2;return g};
const zapM=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,fog:false,map:canv(512,256,x=>{x.fillStyle='#143a22';x.beginPath();x.roundRect(16,26,480,190,60);x.fill();x.beginPath();x.moveTo(70,200);x.lineTo(60,250);x.lineTo(150,205);x.fill();x.fillStyle='#4fdc78';x.beginPath();x.roundRect(32,42,448,158,48);x.fill();x.fillStyle='#fff';x.beginPath();x.moveTo(72,72);x.lineTo(150,121);x.lineTo(72,170);x.closePath();x.fill();for(let i=0;i<11;i++){const h=26+80*Math.abs(Math.sin(i*1.9)*Math.cos(i*.7));x.beginPath();x.roundRect(178+i*26,121-h/2,14,h,7);x.fill()}})});
MOLDE.letra=()=>{const g=new THREE.Group;g.userData.p=m3(new THREE.PlaneGeometry(1.9,.95),palavraM[0][0],g,0,.1,0);const h=m3(new THREE.TorusGeometry(.95,.06,6,28),new THREE.MeshBasicMaterial({color:'#ffe15a'}),g,0,-1.05,0);h.rotation.x=Math.PI/2;return g};
const NM=60,moe=new THREE.InstancedMesh(new THREE.CylinderGeometry(.34,.34,.09,18).rotateX(Math.PI/2),new THREE.MeshStandardMaterial({color:'#ffc928',metalness:.55,roughness:.3,emissive:'#a86a00',emissiveIntensity:.5}),NM);moe.frustumCulled=false;C.add(moe);const ob=new THREE.Object3D;
// chave
const mCh=new THREE.MeshStandardMaterial({color:'#ffd64a',metalness:.75,roughness:.25,emissive:'#b87400',emissiveIntensity:.6});
function chaveG(){const g=new THREE.Group,s=new THREE.Shape;s.absarc(0,0,.62,0,Math.PI*2);const f=new THREE.Path;f.absarc(0,.1,.27,0,Math.PI*2,true);s.holes.push(f);const e={depth:.16,bevelSize:.05,bevelThickness:.05,bevelSegments:2,curveSegments:22};m3(new THREE.ExtrudeGeometry(s,e),mCh,g,0,1.1,-.08);const c=new THREE.Shape([[-.13,.6],[-.13,-1.45],[0,-1.62],[.15,-1.45],[.15,-1.28],[.42,-1.2],[.42,-1.02],[.15,-.98],[.15,-.82],[.36,-.75],[.36,-.55],[.15,-.48],[.15,.6]].map(p=>new THREE.Vector2(...p)));m3(new THREE.ExtrudeGeometry(c,e),mCh,g,0,0,-.08);return funde(g)}
// a cama fugindo
const cama=new THREE.Group;C.add(cama);const cm=new THREE.Group;cama.add(cm);cm.scale.setScalar(.33);
{const mad=lam({color:'#8b4f34'});m3(caixa(5.4,1,8.6,.25,3),lam({color:'#fdfbef'}),cm,0,2.0,.2);m3(caixa(5.8,.8,8.8,.12,2),mad,cm,0,1.35,.2);m3(caixa(6,4,.45,.2,3),mad,cm,0,2.8,-4.3);m3(caixa(6,1.7,.4,.2,3),mad,cm,0,1.9,4.7);m3(new THREE.SphereGeometry(1,20,12),lam({color:'#fff'}),cm,0,2.5,-2.7).scale.set(2.3,.5,1.15);
 const cb=new THREE.SphereGeometry(1,24,14,0,6.29,0,1.57);m3(cb,lam({map:canv(256,256,x=>{x.fillStyle='#1d6fa3';x.fillRect(0,0,256,256);x.fillStyle='#f1eec0';for(let i=0;i<9;i++)for(let j=0;j<6;j++){x.beginPath();x.arc(i*30+(j%2)*15,j*46+16,8,0,7);x.fill()}})}),cm,0,2.3,1.6).scale.set(2.95,1.0,3.1);
 for(const x of[-2.5,2.5])for(const z of[-3.6,4])m3(new THREE.TorusGeometry(.45,.22,8,14),vin,cm,x,.6,z).rotation.y=Math.PI/2;funde(cm)}
const mole=cadeado('#3aa1d8','#1c5a86',{largo:2.4,alto:2,veias:false,luvaCor:'#e9f0e4',bocaPx:.25});cm.add(mole.raiz);mole.raiz.position.set(0,4.1,-2.2);mole.raiz.rotation.x=-Math.PI/2+1.0;
const chC=chaveG();cama.add(chC);chC.scale.setScalar(.6);
const bravo=cadeado('#ea4530','#8e1a1c');C.add(bravo.raiz);const E=.58;const chM=chaveG();C.add(chM);chM.scale.setScalar(.45);chM.visible=false;bravo.raiz.traverse(o=>o.layers.enable(1));chM.traverse(o=>o.layers.enable(1));
for(const b of[bravo,mole])b.raiz.traverse(o=>{o.castShadow=o.receiveShadow=false});
const sombra=()=>{const o=new THREE.Mesh(new THREE.CircleGeometry(1,24).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#2a2145',transparent:true,opacity:.36,depthWrite:false}));C.add(o);return o},sB=sombra(),sC=sombra();sC.scale.set(1.15,1,1.9);
const NP=36,po=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.16,0),new THREE.MeshBasicMaterial({color:'#fff6cf'}),NP);po.frustumCulled=false;C.add(po);const PO=Array.from({length:NP},()=>({v:0,p:V(),u:V(),e:1}));let ip=0;
const solta=(x,y,z,n,f=1)=>{for(let i=0;i<n;i++){const p=PO[ip++%NP];p.v=1;p.p.set(x,y,z);p.u.set((Math.random()-.5)*6*f,Math.random()*5*f,(Math.random()-.2)*5*f);p.e=.5+Math.random()*1.3*f}};

const NR=22,ris=new THREE.InstancedMesh(new THREE.BoxGeometry(.07,.07,4),new THREE.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.6,fog:false}),NR),RI=Array.from({length:NR},(_,i)=>[(i%2?1:-1)*(3.3+Math.random()*2.4),.5+Math.random()*4.5,Math.random()*44]);ris.frustumCulled=false;ris.visible=false;C.add(ris);
const NC=80,con=new THREE.InstancedMesh(new THREE.PlaneGeometry(.17,.1),new THREE.MeshBasicMaterial({side:THREE.DoubleSide,toneMapped:false}),NC);con.frustumCulled=false;con.visible=false;C.add(con);{const c=new THREE.Color;for(let i=0;i<NC;i++)con.setColorAt(i,c.set(['#ffcf2e','#ea4530','#3aa1d8','#fff6cf','#4fdc78'][i%5]))}const CO=Array.from({length:NC},()=>({p:V(),u:V()}));let tCon=-99;
const confete=(x,y,z)=>{tCon=T;con.visible=true;for(const c of CO){const a=Math.random()*6.28,f=1+Math.random()*3.4;c.p.set(x,y,z);c.u.set(Math.cos(a)*f,4+Math.random()*6,Math.sin(a)*f*.7)}};
const est=new THREE.Group;C.add(est);est.visible=false;for(let i=0;i<5;i++){const o=m3(new THREE.OctahedronGeometry(.13),new THREE.MeshBasicMaterial({color:'#ffd83a',toneMapped:false}),est,Math.cos(i*1.257)*.85,0,Math.sin(i*1.257)*.85);o.scale.y=1.4}
let W=0,H=0,dpr=Math.min(devicePixelRatio||1,2);function mede(forca){if(!forca&&W===jogo.clientWidth&&H===jogo.clientHeight)return;W=jogo.clientWidth;H=jogo.clientHeight;r.setPixelRatio(dpr);r.setSize(W,H,false);cam.aspect=W/H;cam.fov=W/H>.62?56:62;cam.updateProjectionMatrix();camR.aspect=W/(H*.27);camR.updateProjectionMatrix();
  tamanhos()}
function tamanhos(){document.querySelectorAll('#gp div').forEach(l=>{const c=l.textContent.length;l.style.fontSize=Math.min(W*.9/(c*.545),H*.115)+'px'})}addEventListener('resize',()=>mede());mede(1);

// ---------- estado
let J=null,modo='intro',n=0,T=0,tG=-9,camaX=0,camaY=0,treme=0,lento=1,proxFala=0,auto=false,tC=0,px=0,pulso=0,tTap=0,camS=.33,vC=0,kFim=0;const ja=new Set,vez=(k,c,f)=>{if(c&&!ja.has(k)){ja.add(k);f()}};
// câmera: cada cena diz onde quer olhar; corte(s) faz a passagem suave
const cP=V(0,3.3,8.2),cA=V(0,-.9,-1),dP=V(),dA=V();let cT=-9,cD=0;const corte=s=>{dP.copy(cP);dA.copy(cA);cT=T;cD=s},cena1=(m,s=.6)=>{modo=m;tC=T;ja.clear();corte(s)};
const rec=()=>guarda.le('recorde',0);
function painel(h,p,bs){const P=$('painel');P.hidden=false;P.replaceChildren();const e=(t,x,pai=P)=>{const o=document.createElement(t);o.textContent=x;pai.append(o);return o};const t=e('h1','');h.forEach((x,i)=>{const s=e(i%2?'em':'span',x,t)});if(p)e('p',p);const d=e('div','');d.className='bs';bs.forEach(([x,f,s],i)=>{const b=e('button',x,d);b.id='b'+i;if(s)b.className='s';b.onclick=()=>{libera();f(b)}});document.activeElement?.blur()}
const limpa=()=>{for(const[,v]of vivos)larga(v.t,v.g);vivos.clear();$('grito').hidden=true;$('hud').classList.remove('grita');chM.visible=false;bravo.raiz.rotation.set(0,0,0);lento=1;aviso('');zapFim();est.visible=con.visible=false;$('forca').hidden=true;px=0;kFim=0};
function ceus(){const[a,b]=CEUS[n%3];ceu=CEUT[n%3];nev.color.set(b);const noite=n%3===2;sol.intensity=noite?1.5:2.6;hemi.intensity=noite?1.25:1.5;sol.color.set(['#fff3d0','#ffc38a','#c9ccff'][n%3])}
function intro(){cena1('intro',.01);J=null;n=0;limpa();ceus();$('hud').hidden=true;som.musica.pause();som.pegou.pause();cala();
  painel(['Eu quero minha ','chave!'],'Ele dorme em cima da chave e não acorda por nada. Junta as frases, alcança a cama e arranca a chave.',[['Correr',()=>comeca(0,true)]]);avisoSom()}
// aviso de som na abertura: um toque liga e solta um grito para testar o volume
function avisoSom(){const b=document.createElement('button');b.id='som';const i=document.createElement('i'),t=document.createElement('span');b.append(i,t);const tx=()=>{b.className=mudo?'off':'';t.textContent=mudo?'O som está desligado.\nToca aqui pra ligar.':'Joga com o som alto!\nToca aqui pra testar.'};tx();b.onclick=()=>{libera();if(mudo){mudo=false;guarda.poe('mudo',false);for(const k of LONGOS)som[k].muted=false;tx()}fala('acorda')};$('painel').querySelector('.bs').before(b)}
function comeca(k,abre){n=k;limpa();ceus();som.pegou.pause();som.ronco.pause();J=nova(n,!guarda.le('sabe',false)&&n===0);$('painel').hidden=true;proxFala=9;jogo.focus?.({preventScroll:true});montaFrase();
  if(abre){cena1('abre',.5);som.ronco.pause()}else{larga1();fala(n%2?'acorda':'bora')}}
function larga1(){cena1('jogo',.7);aviso('');$('hud').hidden=false;hud();som.musica.currentTime=0;som.musica.play()?.catch(()=>{})}
function pausa(){if(modo!=='jogo')return;modo='pausa';som.musica.pause();const v=voz;if(v)som[v].pause();const rs=()=>mudo?'Ligar o som':'Tirar o som';
  painel(['Pausa'],'',[['Continuar',()=>{$('painel').hidden=true;modo='jogo';J.inv=Math.max(J.inv,1.3);som.musica.play()?.catch(()=>{});if(v&&voz===v)som[v].play()?.catch(()=>{})}],['Do começo',()=>comeca(0),1],[rs(),b=>{mudo=!mudo;guarda.poe('mudo',mudo);for(const k of LONGOS)som[k].muted=mudo;b.textContent=rs()},1],['Sair',intro,1]])}
function acabou(){cena1('caiu',.3);J.itens=[];treme=1;curto('tropeca');cala();zapFim();som.musica.pause();$('grito').hidden=true;$('hud').classList.remove('grita');aviso('')}
function telaCaiu(){const m=total(),R=rec();if(m>R)guarda.poe('recorde',m);$('hud').hidden=true;painel(['Cadê minha ','chave?'],`${m} m, ${J.moedas} moedas. `+(m>R&&R?'Recorde novo!':R?`Seu recorde: ${Math.max(m,R)} m.`:'E ele nem acordou.'),[['De novo',()=>comeca(n)],...(n?[['Do começo',()=>comeca(0),1]]:[]),['Sair',intro,1]])}
const total=()=>Math.floor(J?J.d:0);let tChao=-9,kd=0,ka=0,passada=0,tPo=0;
// alcançou: pula na cama e disputa a chave no cabo de guerra
function alcancou(){cena1('puxa',.9);J.obs=[];J.itens=[];J.desl=0;px=0;zapFim();$('grito').hidden=true;$('hud').classList.remove('grita');$('hud').hidden=true;curto('pulo')}
function puxao(){if(modo!=='puxa'||T-tC<.95||px>=1)return;px=Math.min(1,px+1/(12+Math.min(n,5)*1.2));pulso=1;treme=Math.max(treme,.25);curto('puxa');if(px>=1)pegou()}
function pegou(){cena1('pegou',.3);$('forca').hidden=true;aviso('');curto('pop');cala();som.musica.pause();guarda.poe('sabe',true)}
function telaPegou(){const m=total(),R=rec();if(m>R)guarda.poe('recorde',m);kFim=1;corte(.6);aviso('');painel(['A ','chave',' é minha!'],`${m} m, ${J.moedas} moedas. O azul nem acordou.`,[['Próxima fuga',()=>comeca(n+1)],['Sair',intro,1]])}
// balão de áudio: toca a fala inteira com legenda
let zapN=guarda.le('zap',0),zapV=null,zapL=[],zapEspera=false;function zapFim(){zapV=null;zapEspera=false;$('zap').hidden=true}
function zap(){if(voz){if(!zapV){zapEspera=true;curto('zapin');$('zap').hidden=false;$('zl').textContent='...'}return}zapEspera=false;const k=zapN++%7+1;guarda.poe('zap',zapN);curto('zapin');const v='zap'+k;fala(v);zapV=v;const a=FALA[v],b=a+(som[v].duration||4);J.ima=b-a;zapL=[];for(const[t0,t1,w]of F.pal){if(t0<a-.03||t1>b+.2)continue;const u=zapL.at(-1);if(u&&(u[1]+' '+w).length<=20&&!/[,.!?]$/.test(u[1]))u[1]+=' '+w;else zapL.push([t0,w])}$('zap').hidden=false;$('zl').textContent=''}
function zapTela(){if(zapEspera&&!voz)zap();if(!zapV)return;if(voz!==zapV){zapFim();return}const t=tVoz();let c='';for(const[a,w]of zapL)if(t>=a-.05)c=w;c=c.replace(/[,.]$/,'');if($('zl').textContent!==c)$('zl').textContent=c;const v=at('vol',t);[...$('zo').children].forEach((b,i)=>{b.style.transform=`scaleY(${.2+.8*clamp(v*(.5+.5*Math.abs(Math.sin(T*13+i*1.7))))})`})}
let av='';function aviso(t){if(t===av)return;av=t;$('aviso').textContent=t}
// as três frases, cada palavra na hora da voz; a principal é a última (MINHA entra no lugar do palavrão)
const GR=[{f:'irresp',l:[['VOCÊ TÁ','ACHANDO'],['O QUÊ?']],h:[.04,.86,1.16],d:1.9,c:'#7fd0ff'},{f:'pegar',l:[['EU VOU','PEGAR'],['A CHAVE!']],h:[.05,.79,1.85],d:2.6,c:'#ff9d5c'},{f:'chave',l:[['EU','QUERO'],['MINHA','CHAVE!']],h:[.05,.17,.38,.91],d:1.75,c:'#ffcf2e'}];let gG=GR[2];
function montaFrase(){const k=Math.min(J.gritos,2);$('frase').replaceChildren(...FRASES[k].map(w=>{const b=document.createElement('b');b.textContent=w;return b}));$('frase').dataset.k=k;hk=''}
let hk='',hT=0;function hud(){if(T-hT>.2||T<hT||J.d<1){hT=T;$('mt').textContent=Math.floor(J.d)+' m'}const cheia=J.turbo>0;if(!cheia&&+$('frase').dataset.k!==Math.min(J.gritos,2))montaFrase();const k=[J.moedas,cheia,J.letras,J.gritos].join();if(k===hk)return;hk=k;$('mo').textContent=J.moedas+(J.moedas===1?' moeda':' moedas');$('frase').className=cheia?'cheia':'';[...$('frase').children].forEach((b,i)=>{b.className=cheia||i<J.letras?'tem':''});[...$('pips').children].forEach((b,i)=>{b.className=i<J.gritos?'tem':''})}

// ---------- dedo e teclado
let p0=null;const age=m=>{if(modo!=='jogo')return;const e=move(J,m);if(e==='pulo')curto('pulo');else if(e==='desliza')curto('desliza');else if(e==='lado')curto('lado')};
jogo.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;if(liberado)libera();if(modo==='puxa'){puxao();return}if(modo==='abre'&&T-tC>.4){cala();J.cama=20;larga1();return}p0=[e.clientX,e.clientY,e.pointerId,'']});
jogo.addEventListener('pointermove',e=>{if(!p0||e.pointerId!==p0[2])return;const x=e.clientX-p0[0],y=e.clientY-p0[1];if(Math.max(Math.abs(x),Math.abs(y))<18)return;const m=Math.abs(x)>Math.abs(y)?(x>0?'dir':'esq'):(y>0?'desce':'pula');p0[0]=e.clientX;p0[1]=e.clientY;if(m===p0[3])return;p0[3]=m;age(m)});
for(const k of['pointerup','pointercancel'])addEventListener(k,()=>{p0=null});
for(const k of['touchstart','touchmove'])jogo.addEventListener(k,e=>{if(!e.target.closest('button'))e.preventDefault()},{passive:false});jogo.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{const m={ArrowLeft:'esq',ArrowRight:'dir',ArrowUp:'pula',ArrowDown:'desce',KeyA:'esq',KeyD:'dir',KeyW:'pula',KeyS:'desce',Space:'pula'}[e.code];if(modo==='puxa'&&m){e.preventDefault();if(!e.repeat)puxao()}else if(modo==='jogo'&&m){e.preventDefault();if(!e.repeat)age(m)}else if(e.code==='Escape')pausa()});
$('pausa').onclick=pausa;document.addEventListener('visibilitychange',()=>{if(document.hidden){pausa();if(modo==='puxa'||modo==='abre'){som.musica.pause();cala()}}else if(modo==='puxa')som.musica.play()?.catch(()=>{})});

// ---------- o que acontece
function trata(ev){for(const e of ev){const k=Array.isArray(e)?e[0]:e,o=e[1];
  if(k==='moeda')curto('moeda',.6);if(k==='letra'){curto('letra'+o);solta(J.x,1.4,0,8)}
  if(k==='chao'){solta(J.x,.1,.2,5,.5);tChao=T}
  if(k==='zap'){zap();solta(J.x,1.4,0,8)}
  if(k==='grito'){zapFim();gG=GR[Math.min(J.gritos,3)-1];tG=T;AMA.set(gG.c);$('gp').replaceChildren(...gG.l.map(l=>{const d=document.createElement('div');for(const w of l){const s=document.createElement('span');s.className='txt';s.textContent=w;d.append(s)}return d}));tamanhos();fala(gG.f);$('grito').hidden=false;$('hud').classList.add('grita');proxFala=J.t+8;treme=.6}
  if(k==='tropeca'){curto('tropeca');treme=.8;lanca(o,.7);if(!voz&&!zapEspera)fala(['desgracado','odio','possesso'][Math.random()*3|0]);proxFala=J.t+7}
  if(k==='perdeLetra')solta(J.x,1.8,0,10,1.2);
  if(k==='quebra'){curto('quebra');treme=.35;lanca(o,1);solta((o.p-1)*PISTA,1.2,-1,9,1.4)}
    if(k==='caiu')acabou();if(k==='alcancou')alcancou()}}
const voando=[];function lanca(o,f){const v=vivos.get(o.id);if(!v)return;vivos.delete(o.id);voando.push({...v,u:V((o.p-1)*3+(Math.random()-.5)*9,8+5*Math.random(),-16*f-6),w:V(Math.random()*9,Math.random()*9,Math.random()*9),v:1.1})}
function gritoTela(){const q=T-tG;if($('grito').hidden)return;[...$('gp').querySelectorAll('span')].forEach((s,i)=>{if(q>gG.h[i]&&!s.classList.contains('vai')){s.classList.add('vai');treme=i===gG.h.length-1?1:.5}});if(q>gG.d){$('grito').hidden=true;$('hud').classList.remove('grita');}}

function desenha(dt){
  const vivo=modo==='jogo'||modo==='pausa',d=J?J.d:0,x=J?J.x:0,y=J?J.y:0,q=T-tC,v=modo==='jogo'?J.v:vC;
  ruaT.offset.y=(d/8)%1;calT.offset.y=(d/4)%1;for(const g of lados){let z=(g.userData.o-d%VOLTA+VOLTA)%VOLTA;if(z<-14)z+=VOLTA;g.position.z=-z}{const v=!(modo==='puxa'&&q>.2||modo==='pegou'&&q<.45);for(let i=9;i<18;i++)lados[i].visible=v}nuv.position.x=Math.sin(T*.03)*6;
  ris.visible=!!J&&J.turbo>0&&modo==='jogo'&&!calmo;if(ris.visible){RI.forEach((q,i)=>{ob.position.set(q[0],q[1],((q[2]+d*2.2)%44)-38);ob.rotation.set(0,0,0);ob.scale.setScalar(1);ob.updateMatrix();ris.setMatrixAt(i,ob.matrix)});ris.instanceMatrix.needsUpdate=true}
  // obstáculos e palavras
  if(J){const vistos=new Set;for(const o of J.obs){if(o.foi)continue;vistos.add(o.id);let q=vivos.get(o.id);if(!q){q={t:o.t,g:pega(o.t)};vivos.set(o.id,q)}q.g.position.set((o.p-1)*PISTA,0,-(o.s-d));{const at=d-o.s-(o.t==='caminhao'?2.4:.25),k=(1-clamp(at/1.3))*(modo==='caiu'&&o.s-d<11?1-suave((q-.35)*3):1);q.g.scale.y=Math.max(.001,k);q.g.visible=k>0}if(o.t==='relogio'){q.g.userData.a.rotation.z=Math.sin(T*26)*.13;q.g.position.y=Math.abs(Math.sin(T*9))*.18}}
    let k=0;for(const i of J.itens){if(i.foi)continue;if(i.t==='moeda'){if(k<NM){ob.position.set((i.p-1)*PISTA,i.y,-(i.s-d));if((J.turbo>0||J.ima>0)&&i.s-d<6)ob.position.x=mix(x,ob.position.x,clamp((i.s-d)/6));ob.rotation.set(0,T*4+i.s*.4,0);ob.scale.setScalar(1);ob.updateMatrix();moe.setMatrixAt(k++,ob.matrix)}}
      else if(J.turbo<=0||i.t==='zap'){vistos.add(i.id);let q=vivos.get(i.id);if(!q){q={t:i.t,g:pega(i.t)};vivos.set(i.id,q)}q.g.position.set((i.p-1)*PISTA,(i.alta?2.75:1.15)+Math.sin(T*4)*.08,-(i.s-d));if(i.t==='letra')q.g.userData.p.material=letraDe(i);q.g.userData.p.rotation.y=Math.sin(T*2.5)*.3}}
    ob.scale.setScalar(0);ob.updateMatrix();for(;k<NM;k++)moe.setMatrixAt(k,ob.matrix);moe.instanceMatrix.needsUpdate=true;moe.visible=true;for(const[id,q]of vivos)if(!vistos.has(id)){larga(q.t,q.g);vivos.delete(id)}}else moe.visible=false;
  for(let i=voando.length;i--;){const o=voando[i];o.v-=dt;o.u.y-=26*dt;o.g.position.addScaledVector(o.u,dt);o.g.position.z+=v*dt*.4;o.g.rotation.x+=o.w.x*dt;o.g.rotation.y+=o.w.y*dt;o.g.rotation.z+=o.w.z*dt;if(o.v<=0){larga(o.t,o.g);voando.splice(i,1)}}
  PO.forEach((p,i)=>{p.v-=dt*2;if(p.v>0){p.u.y-=14*dt;p.p.addScaledVector(p.u,dt);p.p.z+=v*dt*.6;ob.position.copy(p.p);ob.rotation.set(i,T*5,0);ob.scale.setScalar(p.v*p.e)}else ob.scale.setScalar(0);ob.updateMatrix();po.setMatrixAt(i,ob.matrix)});po.instanceMatrix.needsUpdate=true;
  if(con.visible){const a=T-tCon;CO.forEach((c,i)=>{c.u.y-=(c.u.y>-1.6?9:0)*dt;c.u.x*=1-dt*.9;c.p.addScaledVector(c.u,dt);ob.position.copy(c.p);ob.position.x+=Math.sin(T*5+i)*.12;ob.rotation.set(T*7+i,T*4+i*2,i);ob.scale.setScalar(a>4.5?0:1);ob.updateMatrix();con.setMatrixAt(i,ob.matrix)});con.instanceMatrix.needsUpdate=true;con.visible=a<4.6}
  // valores do momento: cada cena muda o que precisa
  const jg=modo==='jogo'||modo==='pausa',gr=modo==='jogo'&&T-tG<gG.d,tv=tVoz(),vol=tv===null?0:at('vol',tv),ar=jg&&y>.05,de=jg&&J.desl>0&&!ar,lado=jg?clamp(((J.pista-1)*PISTA-x)/PISTA,-1,1):0,c=passada+=dt*Math.min(20,v*.92);
  kd+=((de?1:0)-kd)*Math.min(1,dt*18);ka+=((ar||modo==='puxa'&&q<.95||modo==='pegou'&&q<.9||modo==='volta'?1:0)-ka)*Math.min(1,dt*20);
  const sq=Math.max(0,1-(T-tChao)*7),mx=(a,b,k)=>a.lerp(b,k),pe=s=>{const a=c+(s>0?Math.PI:0);return mx(mx(V(s*.55,.06+Math.max(0,Math.sin(a))*.75,Math.cos(a)*1.05),V(s*.6,.35+(s>0?.35:0),s>0?.7:-.5),ka),V(s*.62,.22,1.55),kd)};
  const P={costas:modo==='jogo'&&!gr&&T-cT>cD,y:mix(1.75+(ar?0:Math.abs(Math.sin(c))*.16)-sq*.28,.98,kd),rx:mix(mix(.2,-.1,ka),-1.12,kd),rz:-lado*.28+Math.sin(c)*.05,ry:Math.cos(c)*.12,estica:ka*.1-sq*.2,abre:tv===null?.12:clamp(at('abre',tv)*(gr||modo==='abre'?1.4:1)+((gr||modo==='abre')&&vol>.3?.12:0),.1,1.1),larga:tv===null?.5:at('larga',tv),redonda:tv===null?0:at('redonda',tv),dente:tv===null?.8:at('dente',tv),lingua:ruido(T,3)*vol,raiva:.7+.3*vol,arregala:vol*.7,pupila:mix(1,.6,vol),veia:gr?1.7*(1+.25*Math.sin(T*40)):0,calor:J&&J.turbo>0&&jg?.45:0,argY:.15*vol+(ar?.1:0),lx:0,ly:.05,pisca:Math.max(0,1-Math.abs((T*.31%1)-.5)*30),pes:[pe(-1),pe(1)],peR:ar||de?[-.4,-.4]:[Math.cos(c)*.6,-Math.cos(c)*.6],
    mE:gr?V(-1.6+.1*ruido(T,4),2.7,.5):mx(V(-1.5,1.35+Math.max(0,Math.cos(c))*.6,Math.cos(c)*1.0),V(-1.7,1.5,-.9),kd),mD:gr?V(1.6+.1*ruido(T,5),2.7,.5):mx(V(1.5,1.35+Math.max(0,-Math.cos(c))*.6,-Math.cos(c)*1.0),V(1.7,1.5,-.9),kd)};if(de&&modo==='jogo'&&(tPo-=dt)<0){tPo=.06;solta(x,.1,-.4,2,.45)}
  const re=.5-.5*Math.cos(T*2.4),A={y:0,rz:Math.sin(T*3)*.05,abre:.2+.6*re,redonda:1,larga:0,raiva:-.35,fecha:1,sobY:.05,argY:.3,argZ:-.3,estica:.03*re,semPernas:1,mE:V(-2,.4,.4),mD:V(2,.4,.4),modoE:'aberta',modoD:'aberta'};
  const md=modo;let hx=x,hy=y,hz=0,ry=Math.PI-lado*.3,bx=camaX,by=0,bz=J?-J.cama:-1,bry=0,brz=0,fl=0,fv=W/H>.62?56:62,chave=null,mao=null;cT||0;
  const tP=V(x*.62,6.1+y*.12,7.7),tA=V(x*.72,.7+y*.12,-7),parado=()=>{P.pes=[V(-.62,.05,.1),V(.62,.05,.1)];P.peR=[0,0];P.y=1.75+.03*Math.sin(T*2.4);P.rx=0;P.ry=0;P.rz=0};
  if(jg){let alvoX=0,pula=0;const cz=J.cama,w=J.rota.find(r=>r.s>d+cz-2.5);if(w){alvoX=(w.p-1)*PISTA;if(w.noP==='caixa')pula=Math.max(0,1-Math.abs(w.s-d-cz)/3)}camaX+=(alvoX-camaX)*Math.min(1,dt*7);camaY+=(Math.sin(pula*Math.PI/2)*1.5-camaY)*Math.min(1,dt*14);bx=camaX;by=camaY+Math.abs(Math.sin(T*17))*.05;brz=(alvoX-camaX)*-.07+Math.sin(T*13)*.02;camS+=(.33-camS)*Math.min(1,dt*3);if(J.turbo>0&&modo==='jogo'&&!gr)fv+=8}
  if(modo==='intro'||modo==='abre'){ // antes da corrida: ele berra ao lado da cama, e o grito empurra a cama ladeira abaixo
    const a=modo==='abre'?q:-1;hx=-1.3;hz=.7;ry=.75;bx=.8;bz=-.6;bry=-.1;camS=.44;camaX=0;camaY=0;parado();vC=0;
    tP.set(.05,3.2,8.4);tA.set(0,-1.05,-1);P.raiva=1;P.lx=.55;
    if(a<0){if(tv===null){P.abre=.03;P.dente=0}P.peR=[0,-.45*Math.max(0,Math.sin(T*10))];P.mE=V(-1.5,1.0,.55);P.mD=V(1.5,1.0,.55);P.rz=.03*Math.sin(T*1.7);vez('ronco'+(T/4.5|0),liberado,()=>{som.ronco.currentTime=0;som.ronco.play()?.catch(()=>{})})}
    else{tA.set(0,.95,-1.6);tP.set(.05,1.9,7.7);vez('v',a>.12,()=>fala('bora'));
      if(a<2.75){P.mE=V(-1.55+.12*ruido(T,4)*vol,1.5+1.2*vol,.7);P.mD=V(1.55+.12*ruido(T,5)*vol,1.5+1.2*vol,.7);P.y+=.2*vol;P.rx=.1+.12*vol;P.veia=1.5*vol;ry=.75+.25*suave(a*2);by=.07*Math.abs(ruido(T,6))*vol;brz=.03*ruido(T,7)*vol;treme=Math.max(treme,vol*.3);aviso(a>.9&&a<1.75?'ACORDA!':a>.15&&a<.9?'BORA!':'')}
      vez('solta',a>2.05,()=>{curto('pop');curto('quebra');treme=.9;solta(1,.2,1,12,1.2)});
      if(a>2.05){const u=a-2.05;bz=-.6-5.2*u*u;bx=.8*(1-suave(u/1.3));bry=-.1*(1-suave(u));by=.06*Math.abs(Math.sin(T*19));brz=.05*Math.sin(T*12);camS=mix(.44,.33,suave(u/1.5))}
      if(a>2.75){P.abre=a<3.3?.03:.7;P.redonda=a<3.3?0:1;P.dente=0;P.raiva=-.1;P.arregala=1;P.pupila=.55;P.sobY=.2;P.lx=0;ry=mix(1,.05,suave((a-2.7)*5));P.y+=.25*Math.sin(clamp((a-3.05)*4)*Math.PI);aviso(a>2.95?'A CHAVE!':'')}
      if(a>3.4){const u=suave((a-3.4)*2.6);ry=mix(.05,-Math.PI,u);hx=mix(-1.3,0,u);hz=mix(.7,0,u);vC=J.v*clamp((a-3.45)*1.5);J.d+=vC*dt;P.raiva=1;P.arregala=0;if(a>3.5){P.pes=[pe(-1),pe(1)];P.rx=.2}vez('cam',true,()=>corte(1));tP.set(0,6.1,7.7);tA.set(0,.7,-7)}
      vez('vai',a>4.3,()=>{J.cama=-bz>27?27:-bz;const p=[cT,cD];larga1();cT=p[0];cD=p[1]})}}
  if(md==='puxa'){ // salto e cabo de guerra
    const k=clamp(q/.95),s=.55;vC=J.v*.85;J.d+=vC*dt;const z0=-4.2;bz=mix(-J.cama,z0,suave(q/.75));bx=0;camS=mix(.33,s,suave(q/.8));by=Math.abs(Math.sin(T*17))*.05-.22*Math.max(0,1-Math.abs(q-1.02)*7);brz=.02*Math.sin(T*11);
    hx=mix(x,0,k);hz=mix(0,z0+1.45,k);hy=mix(0,1.3,k)+Math.sin(k*Math.PI)*2.3+by;ry=Math.PI;tP.set(7.3,3.7,-.5);tA.set(0,mix(2.3,1.6,k),mix(hz-.4,-3.55,k*k));P.raiva=1;
    if(k<1){P.mE=V(-1.3,3.0,.9);P.mD=V(1.3,3.0,.9);P.rx=.35;P.abre=.9;P.redonda=1}
    vez('cai',q>=.95,()=>{curto('quebra');treme=.8;solta(0,1.6,-3,12,1);aviso('TOCA SEM PARAR!');$('forca').hidden=false;fala('acorda')});
    if(q>=.95){pulso=Math.max(0,pulso-dt*6);px=Math.max(0,px-dt*.09);if(auto&&T-tTap>.16){tTap=T;puxao()}parado();const pu=px+.12*pulso;hz=z0+1.45+.45*pu;ry=Math.PI*.7;P.raiva=1;P.dente=1;P.larga=1;P.abre=.28+.15*pulso;P.redonda=0;P.rx=-.22-.3*pu;P.veia=1.2*pulso;P.calor=.4*px;P.pes=[V(-.62,.05,.5),V(.62,.05,.6)];P.lx=-.3;
      chave=V(0,1.3+by+1.35*E+.05*Math.sin(T*30)*pulso,z0+mix(.1,.62,pu));mao=true;$('fb').style.transform=`scaleX(${px})`;const falta=5.2-(q-.95);$('forca').classList.toggle('acaba',falta<1.6);
      if(falta<=0&&modo==='puxa'){$('forca').hidden=true;aviso('ESCAPOU!');curto('tropeca');cena1('volta',.25)}}}
  if(md==='volta'){const k=clamp(q/.8);vC=J.v*.8;J.d+=vC*dt;hx=mix(0,x,k);hz=mix(-2.6,0,k);hy=mix(1.3,0,k)+Math.sin(k*Math.PI)*1.2;bx=0;bz=-4.2-16*k*k;camS=mix(.55,.33,k);tP.set(mix(7.3,0,k*k),mix(3.7,6.1,k),mix(1.5,7.7,k));tA.set(0,1.6,mix(-2.6,-5,k));P.arregala=1;P.raiva=.2;vez('f',q>.8,()=>{escapou(J);J.cama=20;camaX=0;larga1();cD=0;fala('possesso');proxFala=J.t+8;montaFrase()})}
  if(md==='pegou'){ // a chave salta, ele pega, encaixa na boca, gira e a argola abre
    const z0=-4.2;vC=J.v*.85*clamp(1-q/1.0);J.d+=vC*dt;const k=clamp(q/.9);hx=0;hz=mix(z0+1.9,0,k);hy=mix(1.3,0,k)+Math.sin(k*Math.PI)*1.5;ry=mix(Math.PI*.7,Math.PI,suave(k));camS=.55;bx=-2.5*suave(q/.7);bz=z0-14*q*q;bry=.12*Math.sin(q*6);
    vez('cam',q>.25,()=>corte(.8));if(q>.25){tP.set(1.35,2.0,-5.7);tA.set(0,1.5,0)}else{tP.set(7.3,3.7,-.5);tA.set(0,2.1,hz-.3)}fl=clamp((q-.4)*2);
    if(q>.9)parado();vez('chao',q>.9,()=>{tChao=T;solta(0,.1,0,8,.7)});P.raiva=.1;P.abre=.5;P.redonda=1;P.dente=0;P.arregala=.8;P.sobY=.15;P.ly=q<1.2?.7:.1;P.veia=0;
    const mao0=V(-1.55*E,2.95*E,-.55),bocaV=V(0,1.36*E,-1.45);
    if(q<1.2){const u=clamp(q/1.2),a=V(0,2.4,z0+.6);chave=a.lerp(mao0,suave(u));chave.y+=Math.sin(u*Math.PI)*2.4;chM.rotation.set(q*13,q*9,0);P.mD=V(1.55,2.4+.5*u,.7);P.mE=V(-1.5,1.5,.6)}
    else if(q<2.25){const u=suave((q-1.45)*2.6),g=suave((q-1.95)*4);chave=mao0.lerp(bocaV,u);chM.rotation.set(mix(-.2,-1.1,u),g*1.57,0);P.mD=V(mix(1.55,.35,u),mix(2.9,1.35,u),mix(.95,2.7,u));P.mE=V(-1.5,1.0,.5);P.abre=mix(.5,.95,u);P.lx=0;P.ly=-.3*u;vez('mao',true,()=>curto('letra3'));vez('som',q>1.9,()=>{som.pegou.currentTime=0;som.pegou.play()?.catch(()=>{})});if(g>0)P.rz=.05*ruido(T,3)}
    else{const w=q-2.25;vez('abriu',true,()=>{treme=1;confete(0,2.4,-.3);aviso('É MINHA!')});vez('mais',w>1.1,()=>confete(0,3,-.2));vez('txt',w>1.9,()=>aviso(''));hy=Math.abs(Math.sin(w*6.5))*.42*(w<2.2?1:.35);P.argY=.42+.1*Math.exp(-w*5)*Math.cos(w*30);P.argZ=-.35;P.argG=-.45;P.abre=.66;P.larga=1;P.redonda=0;P.dente=.5;P.arregala=.35;P.raiva=0;P.rz=Math.sin(w*6.5)*.1;P.mE=V(-1.6,2.8+.2*Math.sin(w*13),.5);P.mD=V(1.55,2.95,.55);chave=V(-1.55*E,hy+3.55*E,-.45);chM.rotation.set(0,w*4,.15);tP.set(mix(1.35,.5,suave(w)),mix(2.0,1.25,suave(w)),mix(-5.7,-5.2,suave(w)));tA.set(0,1.75,0);
      if(w>1.0){const u=(w-1.0)/2.1;bx=mix(8.5,-8.5,u);bz=5.2;bry=Math.PI/2;brz=0;camS=.42;by=.06*Math.abs(Math.sin(T*17));vez('ronco',true,()=>{som.ronco.currentTime=0;som.ronco.play()?.catch(()=>{})})}else bz=-60;vez('tela',w>2.9,()=>telaPegou())}
    if(kFim){tA.y=.2;tP.set(.6,1.6,-7.2)}}
  if(md==='caiu'){ // capota, senta tonto e esbraveja para a câmera
    const k=suave(q*2.6),s=suave((q-.8)*3);vC=0;parado();P.rx=mix(mix(.2,1.35,k),-.12,s);P.y=mix(mix(1.75,.62,k),1.02,s);P.pes=[mx(V(-.6,mix(.05,1.1,k),-1.3*k),V(-.75,.22,1.5),s),mx(V(.6,mix(.05,.8,k),-1.4*k),V(.75,.22,1.5),s)];const so=Math.max(0,Math.sin(q*11));P.mE=mx(V(-1.6,.25,1.4*k),V(-1.5,.35+1.1*so,.75),s);P.mD=mx(V(1.6,.25,1.4*k),V(1.5,.35+1.1*(1-so),.75),s);P.raiva=mix(.1,.9,s);P.rz=.06*Math.sin(q*5)*s;hy=Math.max(0,Math.sin(clamp(q*2.6)*Math.PI)*.9);bz-=q*q*9;bx=camaX;
    vez('cam',q>.45,()=>corte(.8));if(q>.45){tP.set(x+1.0,2.0,-5.6);tA.set(x,-.25,0);fl=1}vez('v',q>.95,()=>fala('desgracado'));vez('tela',q>2.4,()=>telaCaiu());if(q>2.2&&tv===null){P.abre=.03;P.triste=1;P.dente=0}}
  // aplica: cama e azul
  cama.position.set(bx,by,bz);cama.rotation.set(0,bry,brz);cm.scale.setScalar(camS);sC.position.set(bx,.03,bz);sC.rotation.y=bry;sC.scale.set(3.4*camS,1,5.6*camS);cama.visible=sC.visible=bz>-62;const ci=clamp((camS-.33)/.11)*(md==='intro'||md==='abre'?1:0);chC.scale.setScalar(mix(1.8,1.35,ci)*camS);chC.position.set(mix(2.27,1.5,ci)*camS,6.06*camS+Math.sin(T*3)*.1,4.5*camS);chC.rotation.set(0,T*2.4,.25);chC.visible=!mao&&modo!=='pegou';mCh.emissiveIntensity=.55+.25*Math.sin(T*6);
  // aplica: vermelho
  bravo.raiz.position.set(hx,hy,hz);bravo.raiz.scale.setScalar(E);bravo.raiz.rotation.set(0,ry,0);bravo.raiz.visible=!(J&&J.inv>0&&J.turbo<=0&&modo==='jogo'&&Math.sin(T*38)>.35);sB.position.set(hx,modo==='puxa'&&q>.6?-1:.03,hz);sB.scale.setScalar(.95*(1-Math.min(.6,hy*.22)));
  chM.visible=!!chave;if(chave){chM.position.copy(chave);chM.scale.setScalar(mao?.72:.5)}
  if(mao){chM.rotation.set(Math.PI/2,.12*Math.sin(T*25)*pulso,0);bravo.raiz.updateMatrixWorld();cama.updateMatrixWorld();const h=chave.clone();h.z+=.55;P.mE=bravo.raiz.worldToLocal(h.clone().add(V(0,.1,.12)));P.mD=bravo.raiz.worldToLocal(h.clone().add(V(0,-.12,-.1)));const t=chave.clone();t.z-=.75;A.mE=mole.raiz.worldToLocal(t.clone().add(V(.12,.1,0)));A.mD=mole.raiz.worldToLocal(t.clone().add(V(-.12,-.1,0)));A.modoE=A.modoD='punho';A.estica=.22*px+.08*pulso;A.rx=.25*px;A.abre=.1+.25*re}
  mole.posa(A);bravo.posa(P);est.visible=modo==='caiu'&&q>.7;if(est.visible){est.position.set(hx,2.35,0);est.rotation.y=T*4;est.rotation.z=.12*Math.sin(T*3)}
  // câmera
  const ck=cD>0?suave((T-cT)/cD):1,tr=calmo?0:treme;treme=Math.max(0,treme-dt*2.2);cP.copy(dP).lerp(tP,ck);cA.copy(dA).lerp(tA,ck);cam.position.set(cP.x+ruido(T,11)*.22*tr,cP.y+ruido(T,12)*.2*tr,cP.z);cam.lookAt(cA);frente.intensity=1.9*Math.max(fl,gr?1:0);
  if(Math.abs(cam.fov-fv)>.1){cam.fov+=(fv-cam.fov)*Math.min(1,dt*5);cam.updateProjectionMatrix()}
  r.setScissorTest(false);r.setViewport(0,0,W,H);C.background=ceu;C.fog=nev;r.clear();r.render(C,cam);
  // quadro do grito: o rosto dele de frente, com a boca seguindo a voz
  if(gr&&!$('grito').hidden){const h=H*.27,y0=H*(1-.07-.27),mg=h*.055;const yy=hy;camR.position.set(x+.3+ruido(T,21)*.05*vol,yy+1.8*E,-3.35+.35*vol);camR.lookAt(x+ruido(T,22)*.05*vol,yy+1.83*E,0);camR.rotateZ(.07);
    r.setScissorTest(true);r.setViewport(0,y0,W,h);r.setScissor(0,y0+mg,W,h-2*mg);C.background=AMA;C.fog=null;r.clear();r.render(C,camR);r.setScissorTest(false)}}
const AMA=new THREE.Color('#ffcf2e');
// a próxima palavra que falta aparece em todas as placas, na ordem
const letraDe=i=>{const f=palavraM[Math.min(J.gritos,2)];let k=J.letras;for(const o of J.itens){if(o===i)break;if(o.t==='letra'&&!o.foi&&o.s>J.d)k++}return f[k%f.length]};
let antesQ=0,dprA=0,travaQ=false;let ult=performance.now(),som50=0,nq=0;
function regra(dt){if(modo!=='jogo')return;if(auto){const a=piloto(J);if(a)age(a)}trata(passo(J,dt))}
function ensina(){if(!J||modo!=='jogo')return;let t='';if(J.ensina&&J.linhas>=3){const q=J.rota.find(r=>r.s>J.d);const i=[34].concat(J.rota.map(r=>r.s));const e=(q?.s??0)-J.d;if(J.d<105&&q&&q.s>1&&e<17&&primeiros.has(q.s))t=primeiros.get(q.s)}
  if(!t&&T-tG>2&&J.turbo>0&&J.turbo>1.2)t='';aviso(t)}
const primeiros=new Map;
function marca(){primeiros.clear();if(J?.ensina){const l=J.rota.filter(r=>r.s>1).slice(0,3);if(l[0])primeiros.set(l[0].s,l[0].p<1?'ARRASTA PRO LADO':'ARRASTA PRO LADO');if(l[1])primeiros.set(l[1].s,'PRA CIMA: PULA');if(l[2])primeiros.set(l[2].s,'PRA BAIXO: ABAIXA')}}
let Jm=null;
let vel=1;function quadro(agora){requestAnimationFrame(quadro);const bruto=clamp((agora-ult)/1000,0,.3)*vel;ult=agora;if(modo==='pausa')return;
  if(J!==Jm){Jm=J;marca()}
  const gr=modo==='jogo'&&T-tG<gG.d;lento+=((gr?.6:1)-lento)*Math.min(1,bruto*9);T+=bruto;
  for(let q=bruto*lento;q>1e-4&&modo==='jogo';q-=.02)regra(Math.min(.02,q));
  if(modo==='jogo'){hud();ensina();gritoTela();zapTela();if(J.t>proxFala&&!voz&&!zapEspera&&J.turbo<=0&&!J.itens.some(i=>i.t!=='moeda'&&!i.foi&&i.s>J.d&&i.s-J.d<J.v*3.6)){proxFala=J.t+9+Math.random()*4;fala(['acorda','odio','possesso'][Math.random()*3|0])}}
  const c0=performance.now();desenha(Math.min(.06,bruto));window.jogoChave.cpu=performance.now()-c0;
  // aparelho fraco: baixa a nitidez
  if(modo==='jogo'){som50+=bruto;if(++nq===45){const m=som50/45;window.jogoChave.ms=m*1000;som50=nq=0;if(antesQ){if(m>antesQ*.88){dpr=dprA;mede(1);travaQ=true}antesQ=0}else if(m>.021&&dpr>1.2&&!travaQ){antesQ=m;dprA=dpr;dpr=Math.max(1.2,dpr*.78);mede(1)}}}}
window.jogoChave={r,get J(){return J},get modo(){return modo},set auto(v){auto=v},get voz(){return voz&&som[voz].currentTime},get px(){return px},get fala(){return{voz,zapEspera,tocando:Object.keys(FALA).filter(k=>som[k].s)}},get mudo(){return mudo},falar:fala,set vel(v){vel=v},get q(){return T-tC},get zap(){return zapV},get frase(){return[...$('gp').querySelectorAll('span')].map(s=>+s.classList.contains('vai')).join('')},ms:0};
// aquece: desenha uma vez cada peça antes de começar, para não engasgar quando ela aparece
{dP.copy(cP);dA.copy(cA);con.visible=est.visible=true;const L=Object.keys(MOLDE).flatMap(k=>[0,1,2,3].map(i=>{const g=pega(k);g.position.set((i%3-1)*2,0,-8-i*6);return[k,g]}));for(const m of palavraM.flat())r.initTexture(m.map);r.initTexture(zapM.map);for(const c of CEUT)r.initTexture(c);ob.position.set(0,1,-6);ob.scale.setScalar(1);ob.updateMatrix();for(const o of[moe,po,ris]){o.setMatrixAt(0,ob.matrix);o.visible=true}chM.visible=true;desenha(.016);chM.visible=ris.visible=moe.visible=true;r.render(C,cam);r.render(C,camR);for(const[k,g]of L)larga(k,g);chM.visible=false}
intro();requestAnimationFrame(quadro);
