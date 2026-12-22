// O cadeado: corpo, argola, rosto (a boca é o buraco da chave), braços de macarrão, luvas, pernas
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k;
const std=(o)=>new THREE.MeshStandardMaterial(o);
export const aco=std({color:'#c9ccd2',metalness:.92,roughness:.3});
const branco=std({color:'#fffdf0',roughness:.22}),preto=new THREE.MeshBasicMaterial({color:'#0b0507'});
export const mesh=(g,m,pai,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;pai&&pai.add(o);return o};
export const caixa=(w,h,d,r=.06,s=3)=>new RoundedBoxGeometry(w,h,d,s,r);

function olhoTex(veias){const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');x.fillStyle='#fffdf0';x.fillRect(0,0,512,256);
  if(veias){let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647;x.strokeStyle='#e0432f';x.lineCap='round';
    for(let i=0;i<26;i++){let a=r()*6.28,R=118;let px=128+Math.cos(a)*R,py=128+Math.sin(a)*R;x.lineWidth=3.4;for(let k=0;k<4;k++){R-=11+r()*9;a+=(r()-.5)*.34;const nx=128+Math.cos(a)*R,ny=128+Math.sin(a)*R;x.beginPath();x.moveTo(px,py);x.lineTo(nx,ny);x.stroke();px=nx;py=ny;x.lineWidth*=.72}}}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}

// junta malhas paradas de um grupo: mesma cor vira uma malha só (menos desenho por quadro)
const corLisa=new THREE.MeshLambertMaterial({vertexColors:true});
export function funde(g,fora=[]){const lotes=new Map;for(const o of[...g.children]){if(!o.isMesh||o.isInstancedMesh||fora.includes(o))continue;const lisa=o.material.isMeshLambertMaterial&&!o.material.map&&!o.material.flatShading&&!o.material.transparent,k=lisa?corLisa:o.material;if(!lotes.has(k))lotes.set(k,[]);lotes.get(k).push(o)}
  for(const[m,l]of lotes){if(l.length<2&&m!==corLisa)continue;const ps=[],ns=[],us=[],cs=[];for(const o of l){o.updateMatrix();const e=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();e.applyMatrix4(o.matrix);const n=e.attributes.position.count;ps.push(e.attributes.position.array);ns.push(e.attributes.normal.array);us.push(e.attributes.uv?e.attributes.uv.array:new Float32Array(n*2));if(m===corLisa){const c=new Float32Array(n*3);for(let i=0;i<n;i++)o.material.color.toArray(c,i*3);cs.push(c)}g.remove(o)}
    const junta=(a,k)=>{const t=new Float32Array(a.reduce((s,x)=>s+x.length,0));let i=0;for(const x of a){t.set(x,i);i+=x.length}return new THREE.BufferAttribute(t,k)};const G=new THREE.BufferGeometry;G.setAttribute('position',junta(ps,3));G.setAttribute('normal',junta(ns,3));G.setAttribute('uv',junta(us,2));if(cs.length)G.setAttribute('color',junta(cs,3));g.add(new THREE.Mesh(G,m))}
  return g}
function luva(cor){ // dedos: punho fechado ou apontando
  const g=new THREE.Group,m=std({color:cor,roughness:.55});
  mesh(new THREE.SphereGeometry(.27,24,18),m,g).scale.set(1,.95,.9);
  const punho=mesh(new THREE.TorusGeometry(.17,.07,10,24),m,g,0,-.24,0);punho.rotation.x=Math.PI/2;
  const fech=new THREE.Group,ap=new THREE.Group,ab=new THREE.Group;g.add(fech,ap,ab);
  for(let i=0;i<4;i++){const d=mesh(new THREE.CapsuleGeometry(.078,.12,5,10),m,fech,-.18+i*.12,.13,.17);d.rotation.x=.5;
    if(i<3){const e=mesh(new THREE.CapsuleGeometry(.078,.12,5,10),m,ap,-.18+i*.12,.10,.17);e.rotation.x=.5}
    const f=mesh(new THREE.CapsuleGeometry(.074,.24,5,10),m,ab,-.21+i*.14,.32-Math.abs(i-1.5)*.03,0);f.rotation.z=.32-i*.21}
  const ind=mesh(new THREE.CapsuleGeometry(.085,.36,5,10),m,ap,.17,.36,.03);
  for(const[p,z,x]of[[fech,1.2,-.16],[ap,1.1,-.14],[ab,.9,-.3]]){const t=mesh(new THREE.CapsuleGeometry(.08,.14,5,10),m,p,x,.03,p===ab?0:.24);t.rotation.z=z}
  for(const x of[fech,ap,ab,g])funde(x);
  g.modo=k=>{fech.visible=k=='punho';ap.visible=k=='aponta';ab.visible=k=='aberta'};g.modo('punho');return g}

// tubo curvo que muda de forma sem criar nada novo a cada quadro
function membro(m,r,seg=9){const N=8,geo=new THREE.BufferGeometry,P=new Float32Array((seg+1)*N*3),M=new Float32Array((seg+1)*N*3),ix=[];for(let i=0;i<seg;i++)for(let j=0;j<N;j++){const a=i*N+j,b=i*N+(j+1)%N;ix.push(a,b,a+N,b,b+N,a+N)}
  const pa=new THREE.BufferAttribute(P,3).setUsage(THREE.DynamicDrawUsage),na=new THREE.BufferAttribute(M,3).setUsage(THREE.DynamicDrawUsage);geo.setAttribute('position',pa);geo.setAttribute('normal',na);geo.setIndex(ix);const o=mesh(geo,m);o.frustumCulled=false;const t=V(),u=V(),w=V(),C=Array.from({length:N},(_,j)=>[Math.cos(j/N*6.2832),Math.sin(j/N*6.2832)]);
  o.liga=(a,b,c)=>{let k=0;u.set(.31,.2,.93);for(let i=0;i<=seg;i++){const s=i/seg,q=1-s;const x=q*q*a.x+2*q*s*b.x+s*s*c.x,y=q*q*a.y+2*q*s*b.y+s*s*c.y,z=q*q*a.z+2*q*s*b.z+s*s*c.z;t.set(q*(b.x-a.x)+s*(c.x-b.x),q*(b.y-a.y)+s*(c.y-b.y),q*(b.z-a.z)+s*(c.z-b.z)).normalize();
      w.crossVectors(t,u).normalize();u.crossVectors(w,t).normalize();for(let j=0;j<N;j++){const[e,f]=C[j],nx=w.x*e+u.x*f,ny=w.y*e+u.y*f,nz=w.z*e+u.z*f;M[k]=nx;P[k++]=x+nx*r;M[k]=ny;P[k++]=y+ny*r;M[k]=nz;P[k++]=z+nz*r}}pa.needsUpdate=na.needsUpdate=true};return o}

export function cadeado(cor,escura,{largo=2.3,alto=2.0,veias=true,luvaCor='#f1eec0',celular=false,bocaPx=1}={}){
  const raiz=new THREE.Group,corpo=new THREE.Group;raiz.add(corpo);
  const lata=std({color:cor,metalness:.18,roughness:.42,emissive:'#ff3a10',emissiveIntensity:0}),esc=std({color:escura,metalness:.25,roughness:.5});
  mesh(caixa(largo,alto,1.0,.26,6),lata,corpo);
  const chapa=mesh(caixa(largo-.26,.13,1.04,.05,2),esc,corpo,0,alto/2-.27,0);
  for(const[a,b]of[[-1,-1],[1,-1]])mesh(new THREE.SphereGeometry(.07,14,10),aco,corpo,a*(largo/2-.24),b*(alto/2-.24),.49);
  // argola: pivô no pé direito, abre girando e subindo
  const arg=new THREE.Group;corpo.add(arg);arg.position.set(.62,alto/2-.08,0);
  mesh(new THREE.TorusGeometry(.62,.17,16,36,Math.PI),aco,arg,-.62,.52,0);
  mesh(new THREE.CylinderGeometry(.17,.17,.62,18),aco,arg,0,.23,0);mesh(new THREE.CylinderGeometry(.17,.17,.5,18),aco,arg,-1.24,.29,0);
  for(const s of[-.62,.62])mesh(new THREE.CylinderGeometry(.24,.27,.12,20),esc,corpo,s,alto/2+.03,0);
  // olhos
  const tex=olhoTex(veias),olhos=[],EY=.34,ER=.37;
  for(const s of[-1,1]){const g=new THREE.Group;corpo.add(g);g.position.set(s*.41,EY,.42);g.scale.set(1,1.08,.62);
    const bola=mesh(new THREE.SphereGeometry(ER,32,24),std({map:tex,roughness:.2,emissive:'#ffffff',emissiveIntensity:.0}),g);bola.rotation.y=-Math.PI*.0;
    const pg=new THREE.Group;g.add(pg);const pup=mesh(new THREE.SphereGeometry(.155,22,16),preto,pg,0,0,ER-.045);pup.scale.z=.45;pup.castShadow=false;
    const br=mesh(new THREE.SphereGeometry(.042,10,8),new THREE.MeshBasicMaterial({color:'#fff'}),pg,-.05,.06,ER+.03);br.castShadow=false;
    const tampa=(inv)=>{const h=new THREE.Group;g.add(h);const o=mesh(new THREE.SphereGeometry(ER*1.07,30,14,0,Math.PI*2,0,Math.PI/2),lata,h);if(inv)o.rotation.x=Math.PI;return h};
    const cil=mesh(new THREE.TorusGeometry(ER*1.04,.032,8,28,2.2),new THREE.MeshBasicMaterial({color:'#0d2a40'}),g,0,.02,0);cil.rotation.set(Math.PI/2+.12,0,Math.PI/2-1.1);cil.castShadow=false;olhos.push({cil,g,pg,pup,br,cima:tampa(0),baixo:tampa(1),s})}
  const sob=[-1,1].map(s=>{const o=mesh(caixa(.80,.21,.24,.09,4),esc,corpo,s*.44,.86,.60);return o});
  // boca em textura
  const cv=document.createElement('canvas');cv.width=640*bocaPx;cv.height=512*bocaPx;const bx=cv.getContext('2d');bx.scale(bocaPx,bocaPx);const bt=new THREE.CanvasTexture(cv);bt.colorSpace=THREE.SRGBColorSpace;bt.anisotropy=4;
  const boca=mesh(new THREE.PlaneGeometry(1.75,1.4),std({map:bt,transparent:true,roughness:.6,emissiveMap:bt,emissive:'#ffffff',emissiveIntensity:.18}),corpo,0,-.42,.515);boca.castShadow=false;
  // veia na testa
  const veia=new THREE.Group;corpo.add(veia);veia.position.set(.82,.62,.5);{const mm=std({color:'#a01522',roughness:.5});for(const a of[0,1,2,3]){const o=mesh(new THREE.TorusGeometry(.10,.03,8,14,Math.PI/2),mm,veia);o.rotation.z=a*Math.PI/2;o.position.set(Math.cos(a*Math.PI/2+Math.PI/4)*-.18,Math.sin(a*Math.PI/2+Math.PI/4)*-.18,0)}}
  // membros
  const bm=std({color:escura,roughness:.6}),mE=membro(bm,.10),mD=membro(bm,.10),pE=membro(bm,.115),pD=membro(bm,.115);raiz.add(mE,mD,pE,pD);
  const lE=luva(luvaCor),lD=luva(luvaCor);raiz.add(lE,lD);
  const bota=()=>{const g=new THREE.Group,m=std({color:'#2b1418',roughness:.45});const a=mesh(new THREE.SphereGeometry(.34,22,14,0,Math.PI*2,0,Math.PI/2),m,g);a.scale.set(.82,.95,1.25);a.position.z=.12;mesh(caixa(.56,.09,.84,.04,2),std({color:'#5a2a26',roughness:.7}),g,0,-.02,.12);return g};
  const bE=bota(),bD=bota();raiz.add(bE,bD);
  // celular com a onda da própria voz
  let cel=null,cx,ct;if(celular){cel=new THREE.Group;raiz.add(cel);mesh(caixa(.56,1.06,.10,.05,3),std({color:'#1a1416',roughness:.35}),cel);const cc=document.createElement('canvas');cc.width=128;cc.height=256;cx=cc.getContext('2d');ct=new THREE.CanvasTexture(cc);ct.colorSpace=THREE.SRGBColorSpace;const p=mesh(new THREE.PlaneGeometry(.49,.98),new THREE.MeshBasicMaterial({map:ct}),cel,0,0,.056);p.castShadow=false}
  let chB='';function desenhaBoca(p){const ck=[p.abre*24,p.larga*8,p.redonda*8,(p.dente||0)*8,(p.triste||0)*4,(p.abre>.1?(p.lingua||0)*3:0)].map(Math.round).join();if(ck===chB)return;chB=ck;const x=bx,W=640,H=512;x.clearRect(0,0,W,H);const a=clamp(p.abre,0,1.15),l=p.larga,r=p.redonda,den=p.dente||0,cxx=W/2;
    const top=H*.40-a*105,alt=26+a*300,sup=mix(mix(95,150,l),92,r)*(.72+.42*a),inf=mix(mix(110,185,l),88,r)*(.6+.62*a),cai=p.triste||0;
    const forma=()=>{x.beginPath();const y0=top,y1=top+alt,ym=top+alt*.42;
      if(a<.10){const w=mix(130,175,l);x.moveTo(cxx-w,H*.42+22*cai);x.quadraticCurveTo(cxx,H*.42-34*cai,cxx+w,H*.42+22*cai);x.lineTo(cxx+w,H*.42+22*cai+20);x.quadraticCurveTo(cxx,H*.42-34*cai+26+a*200,cxx-w,H*.42+22*cai+20);x.closePath();return}
      // buraco de chave: cabeça redonda em cima, saia embaixo
      x.moveTo(cxx,y0);x.bezierCurveTo(cxx+sup*1.25,y0,cxx+sup*1.3,ym,cxx+sup*.86,ym+alt*.08);x.bezierCurveTo(cxx+inf*.95,ym+alt*.3,cxx+inf*1.25,y1,cxx+inf*.72,y1);
      x.quadraticCurveTo(cxx,y1+alt*.07,cxx-inf*.72,y1);x.bezierCurveTo(cxx-inf*1.25,y1,cxx-inf*.95,ym+alt*.3,cxx-sup*.86,ym+alt*.08);x.bezierCurveTo(cxx-sup*1.3,ym,cxx-sup*1.25,y0,cxx,y0);x.closePath()};
    x.lineJoin='round';forma();x.strokeStyle='#d7d8d2';x.lineWidth=46;x.stroke();forma();x.strokeStyle=escura;x.lineWidth=16;x.stroke();forma();x.fillStyle='#25060c';x.fill();
    x.save();forma();x.clip();
    if(a>.10){x.fillStyle='#d8455a';x.beginPath();x.ellipse(cxx+(p.lingua||0)*22,top+alt*1.02,inf*.78,alt*.34,0,0,7);x.fill();x.fillStyle='#b32f47';x.fillRect(cxx-3+(p.lingua||0)*22,top+alt*.74,6,alt*.3)}
    const dh=a<.1?60:mix(alt*.20,alt*.52,den*(1-a*.7));x.fillStyle='#fffbe6';const yT=a<.1?H*.42-30:top-4,wT=230;x.fillRect(cxx-wT,yT,wT*2,dh);if(a>.22){x.fillRect(cxx-wT,top+alt-dh*.52,wT*2,dh)}
    x.fillStyle='#c9b9a0';for(let i=-4;i<=4;i++){x.fillRect(cxx+i*46-2,yT,4,dh);if(a>.22)x.fillRect(cxx+i*46-2,top+alt-dh*.52,4,dh)}
    if(a<.10&&den){x.fillRect(cxx-230,H*.42+8,460,4)}
    x.restore();bt.needsUpdate=true}
  // p: tudo que a pose controla
  function posa(p){const e=p;corpo.position.set(0,p.y??1.75,0);corpo.rotation.set(p.rx||0,p.ry||0,p.rz||0);const q=p.estica||0;corpo.scale.set(1-q*.45,1+q,1-q*.3);
    arg.position.y=alto/2-.08+(p.argY||0);arg.rotation.set(0,p.argG||0,p.argZ||0);
    const ros=!p.costas;if(boca.visible!==ros){for(const o of[boca,veia,...sob,...olhos.map(o=>o.g)])o.visible=ros}if(ros)desenhaBoca(p);
    const abO=p.olho??1,rai=p.raiva??0;
    if(ros)for(const o of olhos){o.pg.rotation.set(-(p.ly||0)*.75,(p.lx||0)*.8,0);const pu=(p.pupila??1)*(1-.0*rai);o.pup.scale.set(pu,pu,.45);o.br.scale.setScalar(Math.min(1,pu*1.1));o.g.scale.set(1+(p.arregala||0)*.13,(1.08)*(1+(p.arregala||0)*.2),.62+(p.arregala||0)*.12);
      const pisc=p.pisca||0;o.cil.visible=Math.max(pisc,p.fecha||0)>.8;o.cima.rotation.set(mix(-.55+.55*(1-abO)+.5*rai*(1-(p.arregala||0)*.8),1.5,Math.max(pisc,p.fecha||0)),0,-o.s*-.42*rai);o.baixo.rotation.set(mix(.62-.35*(1-abO)-.28*rai*(1-(p.arregala||0)),0.08,Math.max(pisc,p.fecha||0)),0,-o.s*.12*rai)}
    sob.forEach((o,i)=>{const s=i?1:-1,um=p.sobUma&&i?p.sobUma:0;o.position.y=.92-.24*rai+(p.sobY||0)+um*.26;o.rotation.z=s*(.52*rai-(p.pena||0)*.4)-um*s*.45;o.position.x=s*(.46-.05*rai)});
    veia.scale.setScalar(p.veia||.001);veia.rotation.z=.2;veia.visible=ros&&(p.veia||0)>.05;
    lata.emissiveIntensity=p.calor||0;
    // braços em coordenada da raiz
    corpo.updateMatrix();const ombro=s=>V(s*(largo/2-.02),-.05,0).applyMatrix4(corpo.matrix),quad=s=>V(s*.52,-alto/2+.05,0).applyMatrix4(corpo.matrix);
    const br=(m,l,s,h,mo,rot,cot)=>{const a=ombro(s),b=h||V(s*1.75,(p.y??1.75)-.75,.25),c=cot||V(s*1.95,(a.y+b.y)/2-.25,(a.z+b.z)/2-.25);m.liga(a,c,b);l.position.copy(b);l.modo(mo||'punho');const r=rot||[0,0,0];l.rotation.set(...r)};
    br(mE,lE,-1,p.mE,p.modoE,p.rotE,p.cotE);br(mD,lD,1,p.mD,p.modoD,p.rotD,p.cotD);
    const pes=p.pes||[V(-.62,.05,.1),V(.62,.05,.1)];[[pE,bE,-1,0],[pD,bD,1,1]].forEach(([m,b,s,i])=>{const a=quad(s),c=pes[i],j=V((a.x+c.x)/2+s*.28,(a.y+c.y)/2+.1,(a.z+c.z)/2+.3);m.liga(a,j,V(c.x,c.y+.2,c.z));b.position.copy(c);b.rotation.set(p.peR?p.peR[i]:0,s*.3,0)});
    const vb=!p.semMembros;for(const o of[mE,mD,lE,lD])o.visible=vb&&!p.semBracos;for(const o of[pE,pD,bE,bD])o.visible=vb&&!p.semPernas;
    if(cel){cel.visible=!!p.cel;if(p.cel){const h=p.mE;cel.position.set(h.x+.02,h.y+.16,h.z+.26);cel.rotation.set(-.35,(p.celY??.75),-.12);
      cx.fillStyle='#0c2a1c';cx.fillRect(0,0,128,256);cx.fillStyle='#ea4530';cx.beginPath();cx.arc(64,58,p.grava?20:12,0,7);cx.fill();cx.fillStyle='#f1eec0';(p.onda||[]).forEach((v,i)=>{const hh=6+v*92;cx.fillRect(10+i*9,166-hh/2,6,hh)});ct.needsUpdate=true}}
  }
  return {raiz,corpo,arg,olhos,lata,posa,lE,lD,cel}
}
