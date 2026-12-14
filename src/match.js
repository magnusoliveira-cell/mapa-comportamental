// Match entre pessoa e cargo, e geração do PDI.
import { F, FN, T, COMP, TAL, aderencia, alvoCargo, cl, today } from './engine.js';

export const NIVEIS={1:['Básico',45],2:['Intermediário',60],3:['Avançado',75]};
export const PESOS={1:'Desejável',2:'Essencial'};
export const CATALOGO=[
 ...COMP.map(([n])=>({tipo:'comp',nome:n,grupo:'Competências comportamentais'})),
 ...TAL.map(([n,,ds])=>({tipo:'tal',nome:n,ds,grupo:'Áreas de habilidade'}))];

const valorDe=(d,it)=>{const l=it.tipo==='tal'?d.tal:d.comp;const x=l.find(c=>c[0]===it.nome);return x?x[1]:0};

// d = derive(r); cargo = {e,i,p,a,competencias:[{tipo,nome,nivel,peso}]}
export function matchCargo(d,cargo){
 const disc=aderencia(d.p,alvoCargo(cargo));
 const reqs=Array.isArray(cargo.competencias)?cargo.competencias:[];
 const itens=reqs.map(it=>{const v=valorDe(d,it),alvo=NIVEIS[it.nivel||2][1];
  return{...it,v,alvo,gap:Math.max(0,alvo-v),ok:v>=alvo,atend:Math.min(1,v/alvo)}});
 const pw=itens.reduce((s,x)=>s+(x.peso||1),0);
 const comp=pw?cl(itens.reduce((s,x)=>s+(x.peso||1)*x.atend,0)/pw*100):null;
 const total=comp===null?disc:cl(.4*disc+.6*comp);
 const faltaEssencial=itens.filter(x=>x.peso===2&&!x.ok).length;
 return{total,disc,comp,itens,faltaEssencial}}

// ---------- CHA: conhecimentos e habilidades do cargo (atitudes vêm do teste) ----------
export const AVAL={0:'Não avaliado',1:'Não atende',2:'Atende parcialmente',3:'Atende'};
export const itensCHA=c=>[...(c?.conhecimentos||[]).map(x=>({...x,tipo:'C',k:'C:'+x.nome})),...(c?.habilidades||[]).map(x=>({...x,tipo:'H',k:'H:'+x.nome}))];
// linhas de texto -> itens; "*" no início marca como essencial
export const lerLista=txt=>String(txt||'').split('\n').map(l=>l.trim()).filter(Boolean).map(l=>l.startsWith('*')?{nome:l.slice(1).trim(),peso:2}:{nome:l,peso:1}).filter(x=>x.nome);
export const listaTexto=arr=>(arr||[]).map(x=>(x.peso===2?'* ':'')+x.nome).join('\n');
// av = {"C:nome": 0..3}; m = matchCargo(d,cargo)
export function avaliaCHA(cargo,av,m){
 av=av||{};const its=itensCHA(cargo).map(x=>({...x,nv:+av[x.k]||0}));
 const pct=t=>{const l=its.filter(x=>x.tipo===t&&x.nv>0);if(!l.length)return null;const pw=l.reduce((s,x)=>s+(x.peso||1),0);return cl(l.reduce((s,x)=>s+(x.peso||1)*(x.nv-1)/2,0)/pw*100)};
 const C=pct('C'),H=pct('H'),A=m?m.total:null,vals=[C,H,A].filter(v=>v!==null);
 return{its,C,H,A,geral:vals.length?cl(vals.reduce((s,v)=>s+v,0)/vals.length):null,pendentes:its.filter(x=>!x.nv).length}}

export const faixaMatch=v=>v>=80?'Match alto':v>=65?'Match bom':v>=50?'Match parcial':'Match baixo';

// sugere o perfil DISC ideal a partir das competências escolhidas
export function perfilSugerido(reqs){
 if(!reqs.length)return null;
 const s={E:0,I:0,P:0,A:0};let tot=0;
 for(const it of reqs){const w=(it.peso||1)*(it.nivel||2);
  let v;if(it.tipo==='tal'){const t=TAL.find(x=>x[0]===it.nome);v=t?t[1].map(x=>x/100):null}
  else{const c=COMP.find(x=>x[0]===it.nome);v=c?c[1]:null}
  if(!v)continue;F.forEach((f,i)=>s[f]+=w*v[i]);tot+=w}
 if(!tot)return null;
 const p={};F.forEach(f=>p[f]=Math.round(25*.4+60*(s[f]/tot)));
 const soma=F.reduce((a,f)=>a+p[f],0);p.A+=100-soma; // fecha em 100
 return p}

// ações de desenvolvimento por competência ou área
export const ACOES={
 'Foco em resultado':['Definir com o gestor 3 metas mensuráveis para o trimestre e revisar o placar toda semana','Encerrar cada reunião com responsável e prazo para cada decisão'],
 'Dominância':['Conduzir uma reunião ou projeto pequeno do início ao fim, com autonomia para decidir','Praticar posicionamento: levar uma recomendação própria, e não só opções, para cada problema'],
 'Independência':['Assumir uma entrega sem acompanhamento diário, com um único ponto de checagem combinado','Montar o próprio plano da semana antes de receber prioridades'],
 'Proatividade':['Trazer toda semana uma melhoria identificada sem ter sido pedida','Antecipar riscos de um projeto e propor ação antes que virem problema'],
 'Dinamismo':['Trabalhar em blocos curtos com entregas parciais visíveis','Assumir uma frente com prazo curto e ritmo intenso, com apoio do gestor'],
 'Multitarefas':['Usar um quadro único de tarefas com prioridade definida a cada manhã','Praticar a revisão de prioridades no meio do dia em vez de seguir a lista fixa'],
 'Extroversão':['Apresentar um resultado do time em reunião, com preparação prévia','Participar de um evento ou contato externo por mês'],
 'Sociabilidade':['Marcar conversas curtas com pessoas de outras áreas','Assumir o acolhimento de um colega novo'],
 'Persuasão':['Estruturar argumentos em benefício para o outro, não em características','Treinar com o gestor a apresentação de uma proposta e as objeções esperadas'],
 'Entusiasmo':['Compartilhar com o time uma conquista ou aprendizado por semana','Ligar as tarefas do dia a um propósito ou impacto concreto'],
 'Empatia':['Antes de responder, reformular o que a outra pessoa disse para confirmar o entendimento','Pedir feedback sobre como as próprias mensagens estão sendo recebidas'],
 'Escuta ativa':['Em conversas importantes, fazer ao menos duas perguntas antes de propor solução','Anotar e devolver os pontos principais ao final de cada reunião'],
 'Paciência':['Identificar os gatilhos de impaciência e combinar uma pausa antes de reagir','Acompanhar a curva de aprendizado de alguém mais novo no time'],
 'Constância':['Criar rotinas fixas para as tarefas recorrentes, com checklist','Acompanhar um indicador semanal por 90 dias sem trocar de método'],
 'Tolerância':['Mapear os diferentes estilos do time e o que cada um precisa','Buscar entender o motivo antes de corrigir um erro de outra pessoa'],
 'Condescendência':['Praticar ceder em pontos menores para ganhar nos essenciais','Construir acordos em vez de impor soluções'],
 'Organização':['Adotar um sistema único para tarefas e documentos, revisado toda sexta','Planejar a semana na segunda-feira com blocos de tempo definidos'],
 'Detalhismo':['Usar checklist de conferência antes de toda entrega','Pedir revisão cruzada de um colega nas entregas críticas'],
 'Rigor':['Documentar o padrão de qualidade de cada entrega antes de começar','Medir retrabalho e erros e revisar a causa mensalmente'],
 'Perfil técnico':['Escolher um tema técnico do cargo e estudar com meta de aplicação em 60 dias','Acompanhar um especialista interno em uma demanda real'],
 'Concentração':['Bloquear períodos sem notificações para tarefas que exigem foco','Reduzir trocas de contexto agrupando tarefas parecidas'],
 'Comando':['Liderar uma frente com meta e prazo definidos, prestando contas do resultado','Praticar decisões rápidas em situações reversíveis'],
 'Negociação':['Preparar cada negociação com objetivo, limite e alternativas definidos','Revisar com o gestor negociações recentes: o que cedeu e o que poderia ter mantido'],
 'Gestão de equipe':['Fazer conversas individuais quinzenais com cada liderado','Delegar uma entrega importante com acompanhamento, e não execução'],
 'Venda consultiva':['Montar roteiro de diagnóstico com perguntas antes de apresentar solução','Estudar os casos de clientes com maior ticket e entender o que decidiu a compra'],
 'Prospecção e abertura':['Reservar blocos diários fixos para prospecção ativa','Testar e medir duas abordagens diferentes de primeiro contato'],
 'Atendimento e relacionamento':['Criar uma rotina de contato pós-venda com clientes-chave','Registrar e tratar cada reclamação até o fechamento'],
 'Treinamento':['Documentar um processo do dia a dia em formato de passo a passo','Conduzir um treinamento curto para colegas'],
 'Operação e processos':['Mapear um processo da área e propor uma melhoria','Criar indicadores simples de prazo e qualidade da rotina'],
 'Análise e controle':['Montar um relatório semanal com os números da área e comentar as variações','Conferir dados antes de decisões e registrar as premissas'],
 'Projetos e qualidade':['Conduzir um projeto curto com cronograma, marcos e revisão final','Aplicar uma revisão de lições aprendidas ao final de cada entrega']};

const somaDias=(n)=>{const d=new Date();d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)};

// gera o PDI inicial: lacunas do cargo + ponto de atenção + força a alavancar
export function gerarPDI(r,d,cargo,av){
 const [f1,f2]=d.ord,t1=T[f1];
 const itens=[];
 if(cargo){
  const m=matchCargo(d,cargo);
  const gaps=m.itens.filter(x=>!x.ok).sort((a,b)=>(b.peso-a.peso)||(b.gap-a.gap)).slice(0,4);
  gaps.forEach((g,i)=>itens.push({tema:g.nome,tipo:'Lacuna do cargo',
   situacao:`Hoje em ${g.v}, o cargo pede ${NIVEIS[g.nivel||2][0].toLowerCase()} (${g.alvo}). ${PESOS[g.peso||1]}.`,
   meta:`Chegar ao nível ${NIVEIS[g.nivel||2][0].toLowerCase()} em ${g.nome.toLowerCase()}`,
   acoes:(ACOES[g.nome]||['Definir com o gestor uma ação prática para esta competência']).slice(),
   prazo:somaDias(i<2?60:90),responsavel:'',indicador:'',status:'Não iniciado'}));
 }
 if(cargo){
  const ch=avaliaCHA(cargo,av).its.filter(x=>x.nv===1||x.nv===2).sort((a,b)=>(b.peso-a.peso)||(a.nv-b.nv)).slice(0,3);
  ch.forEach(x=>{const con=x.tipo==='C';itens.push({tema:x.nome,tipo:con?'Conhecimento do cargo':'Habilidade técnica',
   situacao:`${AVAL[x.nv]} ao que o cargo pede${x.peso===2?' (essencial)':''}.`,
   meta:con?`Dominar ${x.nome} no nível que o cargo exige`:`Executar ${x.nome} com autonomia e padrão de qualidade`,
   acoes:con?['Definir com o gestor o conteúdo mínimo e uma fonte de estudo (curso, material, especialista interno)','Aplicar o conteúdo numa entrega real e apresentar o resultado']:['Acompanhar alguém experiente executando e depois executar com supervisão','Praticar em situações reais com checklist e feedback a cada entrega'],
   prazo:somaDias(x.peso===2?60:90),responsavel:'',indicador:'',status:'Não iniciado'})});
 }
 itens.push({tema:t1.a[0],tipo:'Ponto de atenção do perfil',
  situacao:`Tendência natural do perfil ${FN[f1]}. ${t1.sombra}`,
  meta:'Reconhecer o padrão na hora e reduzir o impacto no time',
  acoes:[t1.eq,'Combinar com alguém de confiança um sinal para avisar quando o padrão aparecer'],
  prazo:somaDias(90),responsavel:'',indicador:'',status:'Não iniciado'});
 itens.push({tema:t1.f[0],tipo:'Força a alavancar',
  situacao:`Força natural do perfil ${FN[f1]} com traço ${FN[f2]}.`,
  meta:'Usar a força de propósito numa entrega que decide resultado',
  acoes:['Escolher uma entrega do trimestre onde esta força faz diferença e assumir a frente','Ensinar ou apoiar um colega com mais dificuldade neste ponto'],
  prazo:somaDias(90),responsavel:'',indicador:'',status:'Não iniciado'});
 return{objetivo:cargo?`Desenvolver ${r.name.split(' ')[0]} para o cargo de ${cargo.nome}`:`Plano de desenvolvimento de ${r.name.split(' ')[0]}`,
  itens,observacoes:''}}
export const STATUS=['Não iniciado','Em andamento','Concluído'];
export { today };
