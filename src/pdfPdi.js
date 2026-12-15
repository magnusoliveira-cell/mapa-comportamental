import { jsPDF } from 'jspdf';
import { logoPDF } from './marca.js';
import { FN, fmtD } from './engine.js';

export function montaPDFdoPDI(P,r,d,empresa,cargo){
 const doc=new jsPDF({unit:'mm',format:'a4'});
 const M=18,L=210-2*M,FIM=272,INK=[17,18,20],MUT=[91,95,103],LINHA=[217,219,224],SOFT=[244,245,247];
 const RGB={E:[224,65,43],I:[233,164,0],P:[43,154,102],A:[47,95,214]};
 let y=M;
 const fonte=(e,s,c)=>{doc.setFont('helvetica',e);doc.setFontSize(s);doc.setTextColor(...(c||INK))};
 const quebra=h=>{if(y+h>FIM){doc.addPage();y=M}};
 const par=(t,s=9.5,c=INK,x=M,w=L)=>{const ls=doc.splitTextToSize(String(t||''),w);quebra(ls.length*s*.42+2);fonte('normal',s,c);doc.text(ls,x,y+3);y+=ls.length*s*.42+2};

 logoPDF(doc,M,y-1.2,5.5,INK,RGB);y+=9;
 fonte('normal',11,MUT);doc.text('Plano de Desenvolvimento Individual'+(empresa?'  ·  '+empresa:''),M,y+4);y+=9;
 fonte('bold',21);doc.text(r.name,M,y+7);y+=12;
 fonte('normal',10,MUT);doc.text(FN[d.ord[0]]+' com traço '+FN[d.ord[1]]+(cargo?'  ·  referência: '+cargo.nome:''),M,y+3);y+=7;
 let x=M;for(const f of d.ord){const w=L*d.p[f]/100;doc.setFillColor(...RGB[f]);doc.rect(x,y,w,4,'F');x+=w}y+=9;
 if(P.objetivo){fonte('bold',10);doc.text('Objetivo',M,y+3);y+=5;par(P.objetivo,10)}
 y+=2;

 P.itens.forEach((it,i)=>{
  const ac=(it.acoes||[]).map(a=>'•  '+a);
  const linhas=[it.situacao,it.meta,...ac].reduce((s,t)=>s+doc.splitTextToSize(String(t||''),L-8).length,0);
  quebra(28+linhas*4.2);
  const y0=y;
  fonte('normal',7.5,MUT);doc.text(((i+1)+'.  '+(it.tipo||'Item')).toUpperCase(),M+4,y+5);
  fonte('bold',7.5,it.status==='Concluído'?[43,154,102]:MUT);doc.text(String(it.status||''),M+L-4,y+5,{align:'right'});
  y+=7;fonte('bold',12);const tl=doc.splitTextToSize(it.tema||'',L-8);doc.text(tl,M+4,y+4);y+=tl.length*5+2;
  if(it.situacao){fonte('bold',8.5);doc.text('Situação atual',M+4,y+3);y+=4.4;par(it.situacao,9,MUT,M+4,L-8)}
  if(it.meta){fonte('bold',8.5);doc.text('Meta',M+4,y+3);y+=4.4;par(it.meta,9,INK,M+4,L-8)}
  if(ac.length){fonte('bold',8.5);doc.text('Ações',M+4,y+3);y+=4.4;ac.forEach(a=>par(a,9,INK,M+4,L-8))}
  const meta=[['Prazo',fmtD(it.prazo)],['Responsável',it.responsavel||'a definir'],['Como medir',it.indicador||'a definir']];
  y+=1;const cw=(L-8)/3;meta.forEach(([k,v],j)=>{fonte('normal',7,MUT);doc.text(k,M+4+j*cw,y+3);fonte('normal',8.5);doc.text(doc.splitTextToSize(v,cw-3).slice(0,2),M+4+j*cw,y+7)});y+=12;
  doc.setDrawColor(...LINHA);doc.setLineWidth(.3);doc.roundedRect(M,y0,L,y-y0,2,2,'S');y+=5;
 });
 if(P.observacoes){quebra(14);fonte('bold',10);doc.text('Observações e combinados',M,y+3);y+=6;par(P.observacoes)}
 quebra(30);y+=10;doc.setDrawColor(...INK);doc.setLineWidth(.2);
 doc.line(M,y+10,M+75,y+10);doc.line(M+L-75,y+10,M+L,y+10);fonte('normal',8,MUT);
 doc.text(r.name,M,y+14);doc.text('Gestor(a)',M+L-75,y+14);

 const n=doc.internal.getNumberOfPages();
 for(let i=1;i<=n;i++){doc.setPage(i);doc.setDrawColor(...LINHA);doc.line(M,282,M+L,282);fonte('normal',7.2,MUT);
  doc.text('PDI  ·  '+r.name+'  ·  '+fmtD(P.atualizado_em||new Date().toISOString()),M,286.5);doc.text(String(i),M+L,286.5,{align:'right'})}
 return doc}
