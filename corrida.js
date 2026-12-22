// Regras da corrida, sem desenho nem som (dá para testar no node). s = metros na pista, d = onde o vermelho está.
export const PISTA=2,FRASES=[['VOCÊ TÁ','ACHANDO','O QUÊ?'],['EU VOU','PEGAR','A CHAVE'],['EU','QUERO','MINHA','CHAVE']],GRITOS=3,PULO=11.4,GRAV=33,DESLIZA=.7;
export const TIPOS={caixa:{f:.45},placa:{f:.3},porta:{f:.3},caminhao:{f:2.9},relogio:{f:.5}};
export const fase=n=>({v0:15.5+n*1.6,vmax:21.5+n*2,folga:Math.max(.98,1.14-n*.05),cheia:Math.min(.8,.36+n*.13)});
export function nova(n=0,ensina=false,rnd=Math.random){const j={n,c:fase(n),rnd,d:0,t:0,v:0,pista:1,x:0,y:0,vy:0,desl:0,fila:0,tropeco:0,inv:0,turbo:0,grito:0,letras:0,gritos:0,moedas:0,obs:[],itens:[],rota:[{s:0,p:1}],prox:38,linhas:0,semLetra:0,semZap:0,ima:0,ensina,fim:null,cama:24,id:0};j.v=j.c.v0;enche(j);return j}
// velocidade em cada ponto da pista: os vãos seguem a mesma conta
export const vel=(j,s)=>Math.min(j.c.vmax,j.c.v0+Math.max(0,s)*.009);
const poe=(j,t,p,s)=>j.obs.push({id:++j.id,t,p,s,s0:s});
function enche(j){const r=j.rnd;while(j.prox<j.d+95){const s=j.prox,ult=j.rota.at(-1).p,k=j.linhas++;let p=Math.max(0,Math.min(2,ult+[-1,0,1][r()*3|0])),noP=null;
    if(j.ensina&&k<3){ // três primeiras linhas ensinam: lado, pulo, escorregão
      if(k===0){p=ult===1?2:1;poe(j,'porta',ult,s);poe(j,'porta',3-ult-p,s)}else for(let q=0;q<3;q++)poe(j,noP=k===1?'caixa':'placa',q,s);if(k)p=ult}
    else{const cheia=r()<j.c.cheia;if(cheia){noP=r()<.55?'caixa':'placa';poe(j,noP,p,s)}
      for(let q=0;q<3;q++)if(q!==p&&r()<.88){const z=r();poe(j,z<.24?'caixa':z<.42?'placa':z<.66?'porta':z<.84?'caminhao':'relogio',q,z>=.66&&z<.84?s+1.5:s)}}
    j.rota.push({s,p,noP});const gap=vel(j,s)*j.c.folga*(j.ensina&&k<3?1.25:1);
    // moedas no caminho: em arco por cima da caixa, ou em fila até a próxima linha
    if(noP==='caixa')for(let i=-2;i<=2;i++)j.itens.push({id:++j.id,t:'moeda',p,s:s+i*1.7,y:.9+1.5*(1-(i/2.6)**2)});
    else if(r()<.55&&!noP)for(let i=0;i<4;i++)j.itens.push({id:++j.id,t:'moeda',p,s:s-2+i*1.7,y:.8});
    // palavra da frase: no meio do vão, na pista do caminho ou vizinha
    const viz=()=>Math.max(0,Math.min(2,p+(r()<.5?-1:1)));if(++j.semLetra>=3&&k>1){j.semLetra=0;const alta=!noP&&r()<.35;j.itens.push({id:++j.id,t:'letra',p:r()<.35?p:viz(),s:s+gap*.46,y:alta?2.75:1.1,alta})}
    // áudio recebido: toca uma fala e puxa as moedas enquanto toca
    else if(++j.semZap>=5&&k>3&&j.semLetra===1){j.semZap=0;j.itens.push({id:++j.id,t:'zap',p:viz(),s:s+gap*.5,y:1.1})}
    j.prox=s+gap}}
export function move(j,m){if(j.fim)return;if(m==='esq'&&j.pista>0)j.pista--;else if(m==='dir'&&j.pista<2)j.pista++;else if(m==='pula'){if(j.y<=.02){j.vy=PULO;j.y=.03;j.desl=0;return'pulo'}j.fila=.16;return}else if(m==='desce'){if(j.y>.02)j.vy=-20;j.desl=DESLIZA;return'desliza'}else return;return'lado'}
export function passo(j,dt){const ev=[];if(j.fim)return ev;j.t+=dt;
  const alvo=vel(j,j.d)*(j.turbo>0?1.35:1);j.v+=(alvo-j.v)*Math.min(1,dt*2.2);j.d+=j.v*dt;
  for(const k of['tropeco','inv','turbo','fila','ima'])if(j[k]>0){j[k]=Math.max(0,j[k]-dt);if(!j[k]&&k==='turbo'){j.inv=.9;ev.push('fimTurbo')}}
  const lx=(j.pista-1)*PISTA,dx=lx-j.x,px=15*dt;j.x+=Math.abs(dx)<px?dx:Math.sign(dx)*px;
  if(j.y>0||j.vy>0){j.vy-=GRAV*dt;j.y+=j.vy*dt;if(j.y<=0){j.y=0;j.vy=0;ev.push('chao');if(j.fila>0){j.fila=0;j.vy=PULO;j.y=.03;ev.push('pulo')}}}
  if(j.desl>0&&j.y<=.02)j.desl=Math.max(0,j.desl-dt);
  const alvoC=24-3*j.gritos+(j.tropeco>4?3:0);j.cama+=(alvoC-j.cama)*Math.min(1,dt*1.6);
  for(const o of j.obs){if(o.foi)continue;if(o.t==='relogio')o.s=o.s0+.4*Math.max(0,o.s0-j.d);if(Math.abs(o.s-j.d)>TIPOS[o.t].f+.35||Math.abs((o.p-1)*PISTA-j.x)>1.12)continue;
    const passa=o.t==='caixa'?j.y>.6:o.t==='placa'?j.desl>0&&j.y<.4:o.t==='relogio'?j.y>1.05:false;if(passa){o.toque=0;continue}
    if(j.turbo>0){o.foi=1;ev.push(['quebra',o]);continue}if(j.inv>0)continue;
    // perdão: quem pula ou abaixa um tiquinho atrasado ainda passa
    if((o.t==='caixa'||o.t==='placa')&&(o.toque=(o.toque||0)+dt)<.05)continue;
    o.foi=1;if(j.tropeco>0){j.fim='caiu';ev.push(['caiu',o]);return ev}j.tropeco=7;j.inv=1.1;j.v*=.72;ev.push(['tropeca',o]);if(j.letras>0){j.letras--;ev.push('perdeLetra')}}
  for(const i of j.itens){if(i.foi||Math.abs(i.s-j.d)>(j.turbo>0||j.ima>0&&i.t==='moeda'?1.6:.75))continue;const ix=(i.p-1)*PISTA;if(i.t!=='moeda'||(j.turbo<=0&&j.ima<=0)){if(Math.abs(ix-j.x)>1.0||(i.t==='moeda'?Math.abs(i.y-.8-j.y)>1.15:i.alta&&j.y<.75))continue}
    if(i.t==='moeda'){i.foi=1;j.moedas++;ev.push('moeda')}
    else if(i.t==='zap'){i.foi=1;ev.push('zap')}
    else if(j.turbo<=0){i.foi=1;j.letras++;ev.push(['letra',j.letras-1]);if(j.letras===FRASES[Math.min(j.gritos,2)].length){j.letras=0;j.gritos++;j.turbo=j.gritos>2?3.6:4.4;j.tropeco=0;ev.push('grito')}}}
  const tr=j.d-10;j.obs=j.obs.filter(o=>o.s>tr);j.itens=j.itens.filter(o=>o.s>tr);while(j.rota.length>2&&j.rota[1].s<tr)j.rota.shift();enche(j);
  if(j.gritos>=GRITOS&&j.turbo>0&&j.turbo<1.5){j.fim='alcancou';ev.push('alcancou')}
  return ev}
// a cama escapou no cabo de guerra: volta a correr e junta a frase principal de novo
export function escapou(j){j.fim=null;j.gritos=2;j.letras=0;j.turbo=0;j.inv=1.6;j.x=(j.pista-1)*PISTA;j.y=j.vy=j.desl=0;j.obs=[];j.itens=[];j.rota=[{s:j.d,p:j.pista}];j.prox=j.d+34;enche(j)}
// piloto: segue o caminho livre. Serve para testar se a pista é sempre possível.
export function piloto(j,{erro=0,antes=.30}={}){const r=j.rota.find(r=>r.s>j.d+.8);if(!r)return null;const eta=(r.s-j.d)/j.v;
  const lt=j.turbo<=0&&j.itens.find(i=>i.t==='letra'&&!i.foi&&i.s>j.d&&i.s<r.s-2&&i.s-j.d<j.v*.6);const preso=j.obs.some(o=>o.t==='caminhao'&&!o.foi&&o.s-3.4<j.d+1&&o.s+3.4>j.d);
  const p=lt?lt.p:r.p;if(j.pista!==p&&!preso&&(lt||eta<.95))return p<j.pista?'esq':'dir';
  if(lt&&lt.alta&&!lt.ok&&(lt.s-j.d)/j.v<.27){lt.ok=1;return'pula'}
  if(!lt&&r.noP&&!r.ok&&eta<antes){r.ok=1;if(j.rnd()<erro)return null;return r.noP==='caixa'?'pula':'desce'}return null}
