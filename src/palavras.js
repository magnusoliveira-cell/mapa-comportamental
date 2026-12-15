// Mapa das palavras: cruza as duas etapas do teste palavra por palavra.
// Etapa 1 = como a pessoa é (natural). Etapa 2 = como sente que o trabalho pede que ela seja.
import { F, FN, W } from './engine.js';

export const CATS={
 ambos:{nome:'Natural e pedido',curto:'é e o trabalho pede'},
 nat:{nome:'Natural, não pedido',curto:'é, mas o trabalho não pede'},
 ped:{nome:'Pedido, não natural',curto:'o trabalho pede, mas não é natural'},
 nada:{nome:'Não marcada',curto:'não marcada em nenhuma etapa'}};

export function mapaPalavras(r){
 const N=new Set(r.nat||[]),A=new Set(r.adp||[]);
 const cat=w=>N.has(w)&&A.has(w)?'ambos':N.has(w)?'nat':A.has(w)?'ped':'nada';
 const por={};F.forEach(f=>por[f]=W.filter(x=>x.f===f).map(x=>({w:x.w,neg:x.neg,f,cat:cat(x.w)})));
 const todas=F.flatMap(f=>por[f]),cont={ambos:0,nat:0,ped:0,nada:0};todas.forEach(x=>cont[x.cat]++);
 const sel=fn=>todas.filter(fn);
 const g={
  forca:sel(x=>!x.neg&&x.cat==='ambos'),
  esforco:sel(x=>!x.neg&&x.cat==='ped'),
  guardado:sel(x=>!x.neg&&x.cat==='nat'),
  cobrado:sel(x=>x.neg&&(x.cat==='ped'||x.cat==='ambos')),
  reconhecido:sel(x=>x.neg&&x.cat==='nat')};
 return{por,cont,g,total:{nat:N.size,adp:A.size}}}

// leituras prontas para o consultor; nome = primeiro nome da pessoa
export function leiturasPalavras(m,nome,semPalavras=false){
 const lista=a=>a.map(x=>x.w).join(', ');
 const out=[];
 if(m.g.forca.length)out.push({k:'forca',tit:'Força em uso',itens:m.g.forca,
  txt:`É assim e o trabalho pede. É onde ${nome} entrega com menos esforço e mais naturalidade.`,
  perg:'Em que situação do trabalho você sente que está sendo você mesmo?'});
 if(m.g.esforco.length)out.push({k:'esforco',tit:'Esforço de adaptação',itens:m.g.esforco,
  txt:`O trabalho pede e não é natural. ${nome} consegue entregar, mas gasta energia; quanto mais palavras aqui, maior o desgaste ao longo do tempo.`,
  perg:'Destas, qual custa mais no dia a dia? O que ajudaria?'});
 if(m.g.guardado.length)out.push({k:'guardado',tit:'Talento guardado',itens:m.g.guardado,
  txt:`É natural, mas ${nome} não sente que o trabalho pede. Pode ser talento parado na função atual, ou algo que só aparece fora do trabalho.`,
  perg:'Onde você poderia usar mais isso aqui dentro?'});
 if(m.g.cobrado.length)out.push({k:'cobrado',tit:'Excesso cobrado pelo ambiente',itens:m.g.cobrado,alerta:true,
  txt:`Pontos de melhoria que ${nome} sente que o trabalho pede${semPalavras?'':' ('+lista(m.g.cobrado)+')'}. Costuma indicar pressão, cultura ou liderança que reforça o excesso. Vale investigar com cuidado.`,
  perg:'O que no seu trabalho faz você sentir que precisa ser assim?'});
 if(m.g.reconhecido.length)out.push({k:'reconhecido',tit:'Pontos que reconhece em si',itens:m.g.reconhecido,
  txt:`${nome} reconhece em si e sente que o trabalho não pede. É material para o PDI com boa chance de adesão, porque a própria pessoa já identificou.`,
  perg:'Qual destes você mais gostaria de trabalhar primeiro?'});
 return out}
