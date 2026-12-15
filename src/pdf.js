import { jsPDF } from 'jspdf';
import { logoPDF } from './marca.js';
import { F, FN, LID, T, IND, MODOS, lvI, fmtD, fmtT, low } from './engine.js';

export const limpaNome=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z0-9 _.-]/g,'').trim()||'perfil';

// r: resposta; d: derive(r, cargos); modo: pro|pes|hib; empresa: nome
export function montaPDF(r,d,modo,empresa){
 const doc=new jsPDF({unit:'mm',format:'a4'});
 const M=18,L=210-2*M,FIM=272;
 const RGB={E:[224,65,43],I:[233,164,0],P:[43,154,102],A:[47,95,214]};
 const INK=[17,18,20],MUT=[91,95,103],LINHA=[217,219,224],SOFT=[240,241,244];
 const [f1,f2]=d.ord,lo=d.ord[3],t1=T[f1],t2=T[f2];
 const pro=modo!=='pes',pes=modo!=='pro',hib=modo==='hib';
 let y=M;
 const fonte=(e,s,c)=>{doc.setFont('helvetica',e);doc.setFontSize(s);doc.setTextColor(...(c||INK))};
 const lh=s=>s*0.42;
 const quebra=h=>{if(y+h>FIM){doc.addPage();y=M}};
 const h1=t=>{quebra(14);fonte('bold',21);doc.text(t,M,y+7);y+=12};
 const h2=t=>{quebra(12);y+=3;fonte('bold',13);doc.text(t,M,y+4);y+=9};
 const h3=t=>{quebra(8);fonte('bold',9.5);doc.text(t,M,y+3);y+=5.4};
 const par=(t,s,c)=>{s=s||9.5;const ls=doc.splitTextToSize(String(t),L);
  quebra(ls.length*lh(s)+2);fonte('normal',s,c);doc.text(ls,M,y+3);y+=ls.length*lh(s)+2};
 const regra=()=>{quebra(5);doc.setDrawColor(...LINHA);doc.setLineWidth(.2);doc.line(M,y+2,M+L,y+2);y+=5};
 const lista=its=>its.forEach(t=>{const ls=doc.splitTextToSize(t,L-5);quebra(ls.length*lh(9.5)+1.6);
  fonte('normal',9.5);doc.text('•',M,y+3);doc.text(ls,M+4.5,y+3);y+=ls.length*lh(9.5)+1.6});
 const faixa=()=>{quebra(20);let x=M;for(const f of d.ord){const w=L*d.p[f]/100;
  doc.setFillColor(...RGB[f]);doc.rect(x,y,w,16,'F');
  const tc=f==='I'?INK:[255,255,255];
  fonte('bold',13,tc);if(doc.getTextWidth(d.p[f].toFixed(1)+'%')<w-4)doc.text(d.p[f].toFixed(1)+'%',x+2.5,y+7.5);
  fonte('normal',6.6,tc);if(doc.getTextWidth(FN[f])<w-4)doc.text(FN[f],x+2.5,y+13);x+=w}
  y+=20};
 const etiquetas=ts=>{quebra(16);const w=L/ts.length;ts.forEach((t,i)=>{const x=M+i*w;
  doc.setFillColor(...SOFT);doc.setDrawColor(...LINHA);doc.rect(x,y,w-1.5,14,'FD');
  fonte('normal',6.4,MUT);doc.text(t[0],x+2.5,y+4);
  fonte('bold',7.4,INK);doc.text(doc.splitTextToSize(t[1],w-5).slice(0,2),x+2.5,y+8)});y+=17};
 const LBW=40,dirW=26;
 const rot=(lb,dy)=>{let s=8.2;fonte('bold',s);
  while(doc.getTextWidth(lb)>LBW-2&&s>5.8){s-=.4;fonte('bold',s)}
  let t=lb;while(t.length>5&&doc.getTextWidth(t)>LBW-2)t=t.slice(0,-1);
  doc.text(t===lb?t:t.trim()+'.',M,y+dy)};
 const linhaBarra=(lb,v,max,cor,dir)=>{quebra(6.6);rot(lb,3.4);
  const x0=M+LBW,bw=L-LBW-dirW;
  doc.setFillColor(...SOFT);doc.roundedRect(x0,y+.9,bw,3.4,1.1,1.1,'F');
  doc.setFillColor(...cor);doc.roundedRect(x0,y+.9,Math.max(1.1,bw*Math.min(1,v/max)),3.4,1.1,1.1,'F');
  fonte('normal',7.6,INK);doc.text(dir,M+L,y+3.4,{align:'right'});y+=6.6};
 const halter=(lb,a,b,f,max)=>{quebra(7.2);rot(lb,3.6);
  const x0=M+LBW,bw=L-LBW-dirW,px=v=>x0+bw*Math.min(1,v/max);
  doc.setDrawColor(...RGB[f]);doc.setLineWidth(1);doc.line(px(a),y+3,px(b),y+3);
  doc.setFillColor(...RGB[f]);doc.circle(px(a),y+3,1.7,'F');
  doc.setFillColor(255,255,255);doc.setDrawColor(...RGB[f]);doc.setLineWidth(.7);
  doc.circle(px(b),y+3,1.7,'FD');
  const dif=b-a;fonte('normal',7.6,INK);
  doc.text(Math.abs(dif)<.05?'igual':(dif>0?'+':'')+dif.toFixed(1)+' p.p.',M+L,y+4,{align:'right'});y+=7.2};
 const bullet=(lb,v)=>{quebra(6.6);rot(lb,3.4);
  const x0=M+LBW,bw=L-LBW-dirW-6;
  doc.setFillColor(...SOFT);doc.rect(x0,y+.6,bw,4,'F');
  doc.setFillColor(225,227,232);doc.rect(x0+bw*.4,y+.6,bw*.2,4,'F');
  doc.setFillColor(...INK);doc.rect(x0,y+1.8,bw*v/100,1.6,'F');
  fonte('normal',7.6,INK);doc.text(v+', '+lvI(v).toLowerCase(),M+L,y+3.6,{align:'right'});y+=6.6};
 const diverg=(lb,pos,neg,f,lim,cp,cn)=>{quebra(6.6);rot(lb,3.4);
  const x0=M+LBW,bw=L-LBW-dirW,meio=x0+bw/2;
  doc.setFillColor(...SOFT);doc.rect(x0,y+.8,bw,3.8,'F');
  doc.setFillColor(...RGB[f]);doc.rect(meio,y+.8,bw/2*Math.min(1,pos/lim),3.8,'F');
  doc.setFillColor(RGB[f][0]*.45+150,RGB[f][1]*.45+150,RGB[f][2]*.45+150);
  const wn=bw/2*Math.min(1,neg/lim);doc.rect(meio-wn,y+.8,wn,3.8,'F');
  doc.setDrawColor(...INK);doc.setLineWidth(.3);doc.line(meio,y+.2,meio,y+5.2);
  fonte('normal',7.6,INK);doc.text(Math.round(neg)+'%'+(cn!=null?' ('+cn+')':'')+' / '+Math.round(pos)+'%'+(cp!=null?' ('+cp+')':''),M+L,y+3.4,{align:'right'});y+=6.6};

 /* capa */
 {const lw=logoPDF(doc,M,y-1.2,5.5,INK,RGB);if(empresa){fonte('normal',11,MUT);doc.text('·   '+empresa,M+lw+3.5,y+4)}}y+=10;
 h1(r.name);
 fonte('normal',11,MUT);doc.text(FN[f1]+' com traço '+FN[f2],M,y+3);y+=9;
 faixa();
 etiquetas([['Código',d.code],['Tomada de decisão',d.dec.txt],
  ['Tempo de resposta',d.soPct?'importado':fmtT(r.secs)],['Validade',d.soPct?'importado':d.val.length?'verificar':'consistente']]);
 fonte('normal',8.4,MUT);
 doc.text(doc.splitTextToSize('Versão '+MODOS[modo][0].toLowerCase()+'. '+MODOS[modo][1]+
  (r.role?' Cargo ou vaga: '+r.role+'.':'')+' Data: '+fmtD(r.date)+'.',L),M,y+3);y+=10;
 if(d.val.length)par('Atenção na leitura: '+d.val.join('; ')+'.',8.4,INK);
 regra();
 h3('Leitura em uma página');
 par(modo==='pes'?t1.pes:t1.res);
 par('Como segundo traço, '+FN[f2].toLowerCase()+': '+low(t2.res.split('. ')[0])+'.');
 par('Fator mais baixo, '+FN[lo].toLowerCase()+': '+low(T[lo].low));
 y+=2;h3('Pontos fortes');lista([...t1.f,...t2.f.slice(0,2)]);
 y+=1;h3('Pontos de atenção');lista([...t1.a,t2.a[0]]);
 regra();
 par('Instrumento de apoio baseado nos quatro fatores do modelo DISC. Serve para orientar conversa, '+
  'desenvolvimento e escolha de função, nunca como critério único de decisão e nunca como diagnóstico '+
  'de qualquer natureza.',8.4,MUT);

 if(!d.soPct){
  doc.addPage();y=M;
  h2('Natureza e ambiente');
  const maxF=Math.max(...F.map(f=>Math.max(d.p[f],d.q[f])))*1.05;
  fonte('normal',7.6,MUT);doc.text('Ponto cheio: natural. Ponto vazado: exigido pelo ambiente.',M,y+3);y+=6;
  d.ord.forEach(f=>halter(FN[f],d.p[f],d.q[f],f,maxF));
  par('A distância entre os dois pontos é esforço de adaptação. Diferenças grandes consomem energia e '+
   'também produzem aprendizado; diferenças pequenas indicam boa acomodação ao papel atual.',8.4,MUT);
  h2(pro?'Estilo de liderança':'Como você se apresenta');
  d.ord.forEach(f=>halter(LID[f],d.p[f],d.q[f],f,maxF));
  h2(pro?'Indicadores':'Como você está agora');
  const chaves=pro?IND:IND.filter(i=>['ener','exig','aprov','moral','posit'].includes(i[0]));
  chaves.forEach(([k,n])=>bullet(n,d.ind[k]));
  par('A faixa mais escura no meio da barra é o intervalo normal.',8.4,MUT);
  doc.addPage();y=M;
  h2('Forças e excessos');
  const limD=Math.max(55,Math.max(...F.map(f=>Math.max(d.pp[f],d.np[f])))*1.2);
  fonte('normal',7.6,MUT);doc.text('À esquerda, pontos de melhoria. À direita, pontos fortes. Cada lado soma 100%; entre parênteses, o número de palavras.',M,y+3);y+=6;
  d.ord.forEach(f=>diverg(FN[f],d.pp[f],d.np[f],f,limD,d.cnt?.pf[f],d.cnt?.nf[f]));
  if(d.cnt&&d.cnt.neg<3)par('Poucas palavras negativas marcadas ('+d.cnt.neg+'): o lado de melhoria tem pouco peso nesta leitura.',8,MUT);
 } else { doc.addPage();y=M }
 if(pes){h3('A sombra do ponto forte');par(t1.sombra);par(t2.sombra)}

 if(pro){h2('No trabalho');
  [['Gestão que funciona',t1.g],['Comunicação',t1.c],['Estilo de vendas',t1.v],
   ['O que motiva',t1.m+' Também: '+low(t2.m)],['Ambiente e rotina ideais',t1.rot],
   ['Sob pressão',t1.pr]].forEach(([h,t])=>{h3(h);par(t,8.6)});
  h2('Guia rápido para o gestor');
  [['Como dar feedback',t1.fb],['Diante de mudanças',t1.mu],['Medos mais comuns',t1.me],
   ['O que afasta',t1.af+' '+t2.af],['Valoriza nos outros',t1.vo],
   ['Como decide',d.dec.txt+'. '+t1.dec]].forEach(([h,t])=>{h3(h);par(t,8.6)})}
 if(pes){h2('Fora do trabalho');
  [['Relacionamentos',t1.rel],['Como você decide',d.dec.txt+'. '+t1.dec],
   ['O que te tira do eixo',t1.me+' '+t1.pr],['Diante de mudanças',t1.mu],
   ['O que te dá energia',t1.m],['Rotina que te serve',t1.rot]].forEach(([h,t])=>{h3(h);par(t,8.6)});
  h3('Caminho de equilíbrio');par(t1.eq);par(t2.eq)}

 doc.addPage();y=M;
 h2('Competências');
 const maxC=Math.max(...d.comp.map(c=>c[1]));
 d.comp.forEach(([n,v,f])=>linhaBarra(n,v,maxC,RGB[f],String(v)));
 par('A escala compara a pessoa consigo mesma: mostra onde ela tem mais e menos facilidade, não o quanto ela sabe fazer.',8.4,MUT);
 h2('Áreas de talento');
 d.tal.forEach(([n,v])=>linhaBarra(n,v,100,INK,v+'%'));
 y+=1;lista(d.tal.slice(0,3).map(([n,v,ds])=>n+', '+v+'%. '+ds));
 if(pro&&d.cargos.length){h2('Aderência aos cargos'+(empresa?' da '+empresa:''));
  d.cargos.forEach(([n,v])=>linhaBarra(n,v,100,RGB.A,v+'%'));
  par('Aderência alta não garante desempenho e aderência baixa não elimina ninguém: trate o número como '+
   'pergunta para a entrevista, não como resposta.',8.4,MUT)}

 h2('Três movimentos para os próximos 90 dias');
 lista((pro?['Usar a força principal de propósito. '+t1.f[0]+': escolha uma entrega do trimestre onde isso decide o resultado.',
   'Vigiar o excesso. '+t1.a[0]+'. Combine com alguém do time um sinal para avisar na hora em que acontecer.',
   'Pedir o ambiente certo. '+t1.g]
  :['Praticar o contrário do automático. '+t1.eq,'Nomear a sombra quando ela aparecer. '+t1.sombra,'Proteger o que te dá energia. '+t1.m])
  .concat(hib?['No pessoal. '+t1.eq]:[]));

 const n=doc.internal.getNumberOfPages();
 for(let i=1;i<=n;i++){doc.setPage(i);
  doc.setDrawColor(...LINHA);doc.setLineWidth(.2);doc.line(M,282,M+L,282);
  fonte('normal',7.2,MUT);
  doc.text(r.name+'  ·  versão '+MODOS[modo][0].toLowerCase()+'  ·  '+fmtD(r.date),M,286.5);
  doc.text(String(i),M+L,286.5,{align:'right'})}
 return doc}
