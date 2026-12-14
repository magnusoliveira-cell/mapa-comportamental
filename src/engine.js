// Motor do teste: palavras, textos por fator, cálculos. Sem dependência de tela.
export const F=['E','I','P','A'];
export const FN={E:'Executor',I:'Comunicador',P:'Planejador',A:'Analista'};
export const LID={E:'Diretivo',I:'Inspirador',P:'Apoiador',A:'Normativo'};
export const LET={E:'E',I:'C',P:'P',A:'A'};
export const W=[
['Assertivo','E'],['Decidido','E'],['Independente','E'],['Competitivo','E'],['Focado em resultado','E'],['Autogerenciado','E'],['Corajoso','E'],['Objetivo','E'],['Ousado','E'],['Arrogante','E',1],['Impaciente','E',1],['Insensível','E',1],['Intolerante','E',1],['Orgulhoso','E',1],['Mandão','E',1],['Autoritário','E',1],
['Otimista','I'],['Envolvente','I'],['Comunicativo','I'],['Persuasivo','I'],['Sociável','I'],['Entusiasmado','I'],['Espontâneo','I'],['Carismático','I'],['Intuitivo','I'],['Volúvel','I',1],['Indisciplinado','I',1],['Desorganizado','I',1],['Egocêntrico','I',1],['Ingênuo','I',1],['Exagerado','I',1],['Disperso','I',1],
['Paciente','P'],['Tolerante','P'],['Metódico','P'],['Modesto','P'],['Prestativo','P'],['Calmo','P'],['Leal','P'],['Constante','P'],['Bom ouvinte','P'],['Desmotivado','P',1],['Temeroso','P',1],['Indeciso','P',1],['Acomodado','P',1],['Introvertido','P',1],['Melindroso','P',1],['Resistente a mudanças','P',1],
['Cuidadoso','A'],['Disciplinado','A'],['Ponderado','A'],['Preciso','A'],['Detalhista','A'],['Organizado','A'],['Criterioso','A'],['Especialista','A'],['Lógico','A'],['Pessimista','A',1],['Crítico','A',1],['Inflexível','A',1],['Desconfiado','A',1],['Perfeccionista','A',1],['Fechado','A',1],['Teimoso','A',1]
].map(([w,f,n])=>({w,f,neg:!!n}));
export const ORDER=(()=>{let s=20261209;const a=W.map((_,i)=>i);for(let i=a.length-1;i>0;i--){s=s*16807%2147483647;const j=s%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a})();

export const T={
E:{res:'Movido a metas e desafios. Decide rápido, assume o comando quando a situação pede e se incomoda com lentidão e indefinição.',
 pes:'Em casa e entre amigos continua sendo quem puxa, organiza e decide. Tem dificuldade de ficar parado e de pedir ajuda, e costuma assumir responsabilidade pelos outros sem que ninguém peça.',
 f:['Foco em resultado e senso de urgência','Decide mesmo com pouca informação','Enfrenta problemas difíceis sem rodeios','Puxa o ritmo do time'],
 a:['Pode atropelar pessoas e processos','Impaciência com quem tem outro ritmo','Tende a centralizar decisões'],
 sombra:'O mesmo impulso que resolve também machuca: a frase dita rápido, a decisão tomada sozinha, a conversa encerrada antes do outro terminar.',
 g:'Dê metas claras, autonomia e espaço para decidir. Cobre por resultado, sem microgestão, e combine antes os limites que não podem ser cruzados.',
 c:'Direta e curta. Vai ao ponto e espera o mesmo dos outros. Conversas longas sem conclusão drenam a paciência.',
 v:'Vende pelo resultado que o cliente vai ter. Bom em negociação e fechamento, precisa de cuidado para não pressionar clientes mais cautelosos.',
 m:'Desafio, autonomia, reconhecimento por resultado e chance de crescer.',
 fb:'Funciona melhor como desafio: mostre onde a pessoa pode ir mais longe. Feedback que tira autonomia gera resistência.',
 pr:'Acelera, cobra mais e pode ficar ríspido. Tende a puxar tudo para si.',
 mu:'Gosta de mudança quando ela traz resultado ou um desafio novo.',
 me:'Perder o controle, perder espaço, falhar na frente dos outros.',
 af:'Microgestão, lentidão e falta de autonomia.',
 vo:'Competência, rapidez e palavra cumprida.',
 rel:'Leal e protetor com quem respeita, mas pouco paciente com rodeios. Resolve antes de acolher, e por isso às vezes passa por frio sem querer.',
 dec:'Decide rápido, com poucos dados, e raramente volta atrás. O risco é decidir sozinho quando a decisão era de mais gente.',
 rot:'Precisa de desafio no meio da rotina, senão desanima. Funciona bem com metas curtas e placar visível.',
 eq:'O exercício mais útil é esperar: ouvir a pessoa terminar, dormir sobre uma decisão que não é urgente, e perguntar antes de resolver pelo outro.',
 low:'Pouca necessidade de comando. Prefere decidir por consenso e pode hesitar em situações de confronto.'},
I:{res:'Energia social e otimismo. Cria conexão com facilidade, influencia pelo entusiasmo e rende mais em ambientes com gente e movimento.',
 pes:'É quem anima o grupo, junta as pessoas e sustenta as amizades. Precisa de convivência para se sentir bem e sofre de verdade quando se sente excluído.',
 f:['Abre portas e cria relacionamento rápido','Persuasão e entusiasmo contagiante','Traz leveza e energia ao time','Lida bem com o novo'],
 a:['Dispersão e dificuldade com rotina','Promete mais do que consegue entregar','Pode deixar detalhes e follow-up de lado'],
 sombra:'O desejo de agradar cobra um preço: dizer sim quando queria dizer não, prometer no impulso e depois carregar o peso de não entregar.',
 g:'Dê visibilidade, reconhecimento público e metas curtas. Ajude com estrutura: checklist, CRM e rituais de acompanhamento.',
 c:'Expansiva e calorosa. Conta histórias, usa exemplos e prefere conversar a escrever.',
 v:'Vende pela experiência e pela relação. Excelente em prospecção e primeiro contato, precisa de processo para não perder o pós-venda.',
 m:'Reconhecimento, ambiente alegre, contato com pessoas e liberdade para criar.',
 fb:'Comece pelo que está bom, numa conversa próxima. Crítica em público machuca mais do que ajuda.',
 pr:'Pode se dispersar, falar mais e prometer além do possível.',
 mu:'Adapta-se rápido e se anima com novidades.',
 me:'Ser rejeitado, ficar de fora, passar despercebido.',
 af:'Rotina pesada, isolamento e falta de reconhecimento.',
 vo:'Simpatia, abertura e bom humor.',
 rel:'Faz amizade com facilidade e é generoso com o tempo. O desafio é a profundidade: muitos vínculos, poucos sustentados com constância.',
 dec:'Decide pelo entusiasmo e pela intuição, às vezes antes de ter os números. Ganha muito quando dorme sobre a ideia.',
 rot:'Rotina longa sem variação pesa. Rende melhor com pausas, metas visíveis e alguém cobrando junto.',
 eq:'Ganha mais em escrever o que prometeu e revisar antes de aceitar algo novo. Dizer não a tempo protege a palavra dada.',
 low:'Pouco foco em exposição social. Tende a ser reservado, comunica mais por fatos do que por emoção e pode parecer distante.'},
P:{res:'Estável, leal e constante. Trabalha bem em equipe, gosta de previsibilidade e costuma ser quem segura a operação no dia a dia.',
 pes:'É o porto seguro da família e do grupo de amigos. Cuida sem cobrar, lembra das datas, e costuma deixar a própria vontade em segundo plano.',
 f:['Consistência e confiabilidade','Escuta com atenção e acolhe','Paciência com processos longos','Cria clima de cooperação'],
 a:['Resistência a mudanças bruscas','Dificuldade em dizer não ou confrontar','Ritmo mais lento sob pressão'],
 sombra:'Evitar conflito parece paz, mas acumula. O ressentimento guardado por meses costuma sair de uma vez, numa conversa que pegou todos de surpresa.',
 g:'Explique o porquê das mudanças com antecedência, dê tempo de adaptação e reconheça a constância, não só os picos.',
 c:'Calma e cordial. Ouve antes de falar e evita conflito aberto. Pode concordar por fora e discordar por dentro.',
 v:'Vende pela confiança. Ótimo em relacionamento de longo prazo e pós-venda, precisa de apoio para acelerar fechamentos.',
 m:'Segurança, ambiente harmônico, rotina clara e sentir que ajuda as pessoas.',
 fb:'Em particular, com calma e exemplos concretos. Reforce a confiança antes de apontar o ajuste.',
 pr:'Fica mais quieto e cauteloso, e pode acumular insatisfação sem falar.',
 mu:'Aceita bem quando é avisado com antecedência e entende o motivo.',
 me:'Conflito, perder a estabilidade, magoar ou ser magoado.',
 af:'Mudança sem aviso, clima tenso e cobrança agressiva.',
 vo:'Lealdade, respeito e constância.',
 rel:'Vínculos longos e poucos. É quem as pessoas procuram para desabafar, e quem raramente desabafa de volta.',
 dec:'Pensa bem, consulta os envolvidos e evita risco. Decisões grandes podem ficar paradas por muito tempo esperando o momento certo.',
 rot:'Rende melhor com rotina estável e expectativas claras. Mudança de prioridade no meio do caminho desorganiza.',
 eq:'O exercício é falar na hora: dizer o que incomodou quando incomoda, e pedir o que precisa sem esperar que o outro perceba.',
 low:'Pouca paciência com rotina e repetição. Busca variedade e pode mudar de rumo rápido.'},
A:{res:'Preciso, criterioso e orientado a qualidade. Decide com base em dados, segue padrões e não aceita trabalho mal feito.',
 pes:'Organiza a própria vida com critério, estuda antes de decidir e tem padrões altos para si mesmo. Costuma ser mais exigente consigo do que com qualquer outra pessoa.',
 f:['Qualidade e atenção a detalhe','Raciocínio lógico e analítico','Organização e respeito a regras','Antecipa riscos'],
 a:['Perfeccionismo que atrasa entregas','Crítico consigo e com os outros','Pode travar sem informação completa'],
 sombra:'A exigência que garante a qualidade também corrói: o trabalho bom que nunca parece pronto, a crítica que vem antes do elogio, inclusive para si mesmo.',
 g:'Dê critérios claros, padrões de qualidade e tempo para analisar. Traga dados, não opiniões, e evite mudanças sem justificativa.',
 c:'Objetiva e fundamentada. Prefere fatos, números e registro por escrito, e desconfia de argumentos só emocionais.',
 v:'Vende pela especificação técnica e pela segurança da decisão. Forte com perfis técnicos, pode soar frio em vendas emocionais.',
 m:'Fazer bem feito, ter informação e critério, autonomia técnica e ambiente organizado.',
 fb:'Traga fatos e critérios, de preferência por escrito. Crítica vaga ou emocional fica remoendo por muito tempo.',
 pr:'Se fecha, revisa demais e pode travar decisões.',
 mu:'Precisa de dados e de um plano antes de aderir.',
 me:'Errar, ser exposto, decidir sem ter avaliado tudo.',
 af:'Improviso constante, falta de padrão e desorganização.',
 vo:'Competência técnica, capricho e responsabilidade.',
 rel:'Reservado no começo e profundo depois. Demonstra cuidado resolvendo problemas, mais do que falando de sentimento.',
 dec:'Junta informação, compara e só então decide. O risco é adiar uma decisão boa esperando a informação que nunca chega.',
 rot:'Precisa de ambiente organizado e sem interrupção para render. Improviso constante desgasta.',
 eq:'Ganha em definir o que é bom o suficiente antes de começar, e em dizer em voz alta o que costuma guardar.',
 low:'Pouco apego a regras e detalhes. Prefere a visão geral e pode deixar pontas soltas.'}};

export const COMP=[['Foco em resultado',[.8,.1,0,.1]],['Dominância',[.85,.15,0,0]],['Independência',[.7,.1,0,.2]],['Proatividade',[.6,.4,0,0]],['Dinamismo',[.5,.5,0,0]],['Multitarefas',[.4,.5,0,.1]],['Extroversão',[0,1,0,0]],['Sociabilidade',[0,.9,.1,0]],['Persuasão',[.3,.7,0,0]],['Entusiasmo',[0,.85,.15,0]],['Empatia',[0,.35,.65,0]],['Escuta ativa',[0,.15,.85,0]],['Paciência',[0,0,.85,.15]],['Constância',[0,0,.7,.3]],['Tolerância',[0,.2,.75,.05]],['Condescendência',[0,0,.8,.2]],['Organização',[0,0,.3,.7]],['Detalhismo',[0,0,.15,.85]],['Rigor',[.1,0,0,.9]],['Perfil técnico',[.1,0,.1,.8]],['Concentração',[0,0,.3,.7]]];
export const TAL=[['Comando',[40,18,20,22],'Assumir a frente, decidir rápido e responder por resultado.'],['Negociação',[34,32,16,18],'Conduzir acordos, sustentar preço e fechar.'],['Gestão de equipe',[30,24,28,18],'Puxar ritmo sem perder o time pelo caminho.'],['Venda consultiva',[24,26,22,28],'Explicar solução técnica e dar segurança na decisão.'],['Prospecção e abertura',[28,38,18,16],'Abrir portas, criar vínculo e gerar oportunidade.'],['Atendimento e relacionamento',[16,28,34,22],'Cuidar do cliente no pós e sustentar a relação.'],['Treinamento',[18,28,30,24],'Ensinar, repetir com paciência e formar gente.'],['Operação e processos',[16,14,34,36],'Manter a rotina rodando com padrão e previsibilidade.'],['Análise e controle',[14,10,26,50],'Trabalhar com dados, conferência e precisão.'],['Projetos e qualidade',[28,14,20,38],'Levar projeto ao fim com prazo e padrão alto.']];
export const IND=[['ener','Energia disponível'],['exig','Exigência do ambiente'],['aprov','Aproveitamento'],['moral','Moral'],['posit','Positividade'],['flex','Flexibilidade'],['ampl','Amplitude'],['auto','Automotivação'],['incit','Incitabilidade']];
export const MODOS={pro:['Profissional','Leitura voltada ao trabalho: liderança, gestão, comunicação, vendas e aderência a cargos.'],pes:['Pessoal','Leitura voltada ao autoconhecimento: forças, sombras, relacionamentos, decisões e equilíbrio.'],hib:['Completo','O profissional e o pessoal no mesmo documento, de forma condensada.']};

export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
export const cl=v=>Math.max(0,Math.min(100,Math.round(v)));
export const lvI=v=>v<20?'Muito baixo':v<40?'Baixo':v<50?'Normal baixo':v<60?'Normal alto':v<80?'Alto':'Muito alto';
export const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
export const fmtD=s=>{const a=String(s||'').slice(0,10).split('-');return a.length===3?a[2]+'/'+a[1]+'/'+a[0]:'sem data'};
export const fmtT=s=>s?Math.floor(s/60)+"'"+String(s%60).padStart(2,'0')+'"':'não medido';
export const low=s=>s.charAt(0).toLowerCase()+s.slice(1);

// Faixas por fator, calibradas com laudos de referência: cada fator tem média própria na população
// (Executor e Comunicador aparecem mais que Planejador e Analista), então o mesmo percentual
// pode ser "baixo" num fator e "alto" em outro. Limites: EB|MB|B|NB|NA|A|MA|EA.
export const FAIXA={E:[16,19.5,25.2,25.6,26,31.3,38],I:[14,20,26.05,26.3,26.55,30.5,40],P:[16,21,24.25,24.32,24.4,28.7,33],A:[14,18.1,23.4,23.5,23.6,30,34]};
export const NIVF=['Extremamente baixo','Muito baixo','Baixo','Normal baixo','Normal alto','Alto','Muito alto','Extremamente alto'];
export const nivelIdx=(f,v)=>{const t=FAIXA[f];let i=0;while(i<7&&v>=t[i])i++;return i};
export const lvF=(f,v)=>NIVF[nivelIdx(f,v)];

// Forma: (Executor + Analista) contra (Comunicador + Planejador).
// Velocidade: Executor (acelera) contra Planejador (freia).
export function decisao(p){
 const rac=(p.A+p.E)-(p.I+p.P), vel=p.E-p.P;
 const nr=rac>=17?'Extremamente racional':rac>=6.6?'Muito racional':rac>=-3.25?'Racional':rac>=-12?'Emocional':rac>=-22?'Muito emocional':'Extremamente emocional';
 const nv=vel>=11.5?'Muito rápido':vel>=2.2?'Rápido':vel>=-2.05?'Velocidade normal':vel>=-8?'Comedido':'Muito comedido';
 return{rac,vel,nr,nv,txt:nr+', '+nv.toLowerCase()}}

function count(list){const c={E:0,I:0,P:0,A:0},pf={E:0,I:0,P:0,A:0},nf={E:0,I:0,P:0,A:0};let pos=0,neg=0;
 for(const w of list){const o=W.find(x=>x.w===w);if(!o)continue;c[o.f]++;if(o.neg){neg++;nf[o.f]++}else{pos++;pf[o.f]++}}
 return{c,pf,nf,pos,neg}}
function validity(r,N,neg){const v=[];if(r.secs&&r.secs<150)v.push('respondido muito rápido, menos de 2,5 minutos');if(r.secs&&r.secs>720)v.push('levou mais de 12 minutos, pode indicar dificuldade em se definir');if(N<10)v.push('poucas palavras marcadas na etapa 1');if(N>45)v.push('muitas palavras marcadas na etapa 1, perfil pouco definido');if(neg===0)v.push('nenhum ponto de melhoria marcado, possível autoimagem idealizada');return v}

// aderência entre um perfil (p) e um alvo {E,I,P,A}
export const aderencia=(p,alvo)=>cl(100-F.reduce((s,f)=>s+Math.abs(p[f]-(+alvo[f]||0)),0)*1.6);
export const alvoCargo=c=>({E:+c.e,I:+c.i,P:+c.p,A:+c.a});

// percentuais naturais de uma resposta (para médias e perfil ideal)
export function percentuais(r){
 if(r.pct){const p={};F.forEach(f=>p[f]=+r.pct[f]||0);return p}
 const n=count(r.nat),N=r.nat.length||1,p={};F.forEach(f=>p[f]=n.c[f]/N*100);return p}

// r: {name,role,date,secs,nat,adp,pct?}; cargos: [{id,nome,e,i,p,a}]
export function derive(r,cargos=[]){
 const fim=(p,o)=>{
  const ord=[...F].sort((x,y)=>p[y]-p[x]);
  const comp=COMP.map(([nm,w])=>[nm,cl(F.reduce((s,f,i)=>s+w[i]*p[f],0)/40*100),F[w.indexOf(Math.max(...w))]]).sort((x,y)=>y[1]-x[1]);
  const tal=TAL.map(([nm,v,ds])=>[nm,aderencia(p,{E:v[0],I:v[1],P:v[2],A:v[3]}),ds]).sort((x,y)=>y[1]-x[1]);
  const carg=cargos.map(c=>[c.nome,aderencia(p,alvoCargo(c)),c.id]).sort((x,y)=>y[1]-x[1]);
  const code=ord.filter(f=>p[f]>=25).map(f=>LET[f]).join('')||LET[ord[0]];
  return{p,ord,comp,tal,cargos:carg,code,dec:decisao(p),...o}};
 if(r.pct){const p=percentuais(r);return fim(p,{q:p,ind:null,pp:null,np:null,N:0,M:0,val:[],soPct:true})}
 const n=count(r.nat),a=count(r.adp),N=r.nat.length||1,M=r.adp.length||1;
 const p={},q={};F.forEach(f=>{p[f]=n.c[f]/N*100;q[f]=a.c[f]/M*100});
 const ord=[...F].sort((x,y)=>p[y]-p[x]);
 const diff=F.reduce((s,f)=>s+Math.abs(q[f]-p[f]),0)/2, amp=p[ord[0]]-p[ord[3]];
 const eP=cl((N-5)/25*100), inter=r.adp.filter(w=>r.nat.includes(w)).length;
 // moral: quanto do próprio jeito a pessoa manteria (palavras da etapa 1 repetidas na 2) e quanto se vê com pontos fortes.
 // Quem quer mudar muito de si e marca muitos pontos negativos tem moral baixa.
 const ind={exig:cl(diff*3),ener:cl(eP-diff*1.2),aprov:cl(inter/M*100),moral:cl(((inter/N)*.6+(n.pos/N)*.4-.35)/.5*100),posit:cl((n.pos/N-.6)/.4*100),flex:cl(100-amp*3.5),ampl:cl(amp*4),auto:cl(eP*.5+(p.E+p.A-40)*2+25),incit:cl((p.I*1.3+p.E*.7-20)*2.5)};
 const pp={},np={};F.forEach(f=>{pp[f]=n.pos?n.pf[f]/n.pos*100:0;np[f]=n.neg?n.nf[f]/n.neg*100:0});
 return fim(p,{q,ind,pp,np,cnt:{pf:n.pf,nf:n.nf,pos:n.pos,neg:n.neg},N,M,val:validity(r,N,n.neg)})}

// código MC1 (vindo do artifact antigo): as palavras em dois números
const deb64=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)));
export function decodifica(txt){
 const p=String(txt).trim().split('-');
 if(p.length<5||p[0]!=='MC1')return null;
 try{
  const bits=h=>{const a=BigInt('0x'+h);return W.filter((o,i)=>(a>>BigInt(i))&1n).map(o=>o.w)};
  const [nome,cargo,data]=deb64(p.slice(4).join('-')).split('|');
  const r={name:nome||'Sem nome',role:cargo||'',date:data||today(),secs:parseInt(p[3],36)||0,nat:bits(p[1]),adp:bits(p[2])};
  return r.nat.length&&r.adp.length?r:null}
 catch(e){return null}}
