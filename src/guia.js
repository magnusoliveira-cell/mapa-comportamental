// Leituras de apoio ao consultor: validação detalhada, momento (energia × exigência),
// o que o ambiente está pedindo, intensidade de cada fator, guia de entrevista e roteiro de devolutiva.
import { F, FN, T, W, lvI, FAIXA } from './engine.js';

/* ---------- intensidade de cada fator ---------- */
const NIV=['Extremamente baixo','Muito baixo','Baixo','Alto','Muito alto','Extremamente alto'];
// centro em cada fator = média calibrada (limite entre Normal baixo e Normal alto)
export const nivelFator=(v,f)=>{const t=FAIXA[f];return v<t[0]?0:v<t[1]?1:v<t[3]?2:v<t[5]?3:v<t[6]?4:5};
const ESCALA={
 E:['Evita confronto e risco; tende a se omitir em decisões','Cede com facilidade e prefere que outros decidam','Cooperativo, conciliador, cauteloso com riscos','Gosta de desafio, autoconfiante, toma iniciativa','Ousado, competitivo e muito independente','Impositivo; pode atropelar pessoas para chegar ao resultado'],
 I:['Muito reservado; evita exposição e contato social','Discreto e sensível a críticas','Pensativo e sério; escolhe bem quando falar','Comunicativo, otimista e persuasivo','Muito expansivo e idealista; adapta-se rápido','Disperso; pode soar superficial ou inconveniente'],
 P:['Ritmo muito acelerado; pouca paciência e reações fortes','Tenso, rápido, incomoda-se com rotina','Senso de urgência; inquieto e intenso','Calmo e paciente; valoriza estabilidade','Muito estável e constante; prefere o conhecido','Lento para mudar; pode parecer passivo'],
 A:['Ignora regras e organização','Informal; assume riscos e foge de controles','Flexível e casual; convive bem com incerteza','Preciso, atento a detalhes e disciplinado','Muito detalhista; segue regras à risca','Perfeccionista e crítico; pode travar por medo de errar']};
export const intensidade=p=>F.map(f=>{const n=nivelFator(p[f],f);return{f,nome:FN[f],v:p[f],nivel:NIV[n],txt:ESCALA[f][n]}});

/* ---------- o que o ambiente está pedindo ---------- */
const PEDE={
 E:{mais:'mais iniciativa e firmeza, decidir com mais rapidez e assumir a frente',menos:'menos dominância, mais escuta e decisões mais compartilhadas'},
 I:{mais:'mais comunicação e presença, envolver e animar as pessoas',menos:'mais foco e reserva, menos impulsividade e mais organização'},
 P:{mais:'mais paciência, método e constância, menos pressa',menos:'ritmo mais rápido, mais abertura a mudanças e a riscos'},
 A:{mais:'mais estrutura, cuidado técnico e precisão',menos:'menos perfeccionismo, mais flexibilidade e agilidade'}};
export function pedidoAmbiente(d){
 if(!d.q||d.soPct)return[];
 return F.map(f=>{const dif=d.q[f]-d.p[f];return{f,nome:FN[f],dif,txt:Math.abs(dif)<4?null:dif>0?PEDE[f].mais:PEDE[f].menos,forca:Math.abs(dif)>=12?'forte':Math.abs(dif)>=7?'moderado':'leve'}})
  .filter(x=>x.txt).sort((a,b)=>Math.abs(b.dif)-Math.abs(a.dif))}

/* ---------- energia × exigência ---------- */
export function momento(ind){
 if(!ind)return null;
 const e=ind.ener,x=ind.exig;let tit,txt;
 if(x>=60&&e<40){tit='Sinal de desgaste';txt='O ambiente pede bastante mudança e a energia está baixa. A pessoa provavelmente está pagando um preço alto para se adaptar. Vale reduzir a pressão, rever a carga e conversar antes de cobrar mais.'}
 else if(x>=60){tit='Exigência alta, energia preservada';txt='O ambiente pede ajustes importantes, mas a pessoa está lidando bem e pode estar usando a cobrança como desenvolvimento. Acompanhe para não virar desgaste.'}
 else if(x<20&&e<40){tit='Pouco desafio';txt='O ambiente quase não pede mudança e a energia está baixa. A causa pode estar fora do trabalho ou na falta de desafio. Pergunte com cuidado.'}
 else if(x<20){tit='Zona de conforto';txt='O ambiente quase não exige adaptação. Bom encaixe no momento; verifique se há desafio suficiente para manter o desenvolvimento.'}
 else if(e<40){tit='Energia baixa';txt='A exigência do ambiente é moderada, então a energia baixa pode ter origem pessoal, cansaço ou um período difícil. Trate com discrição.'}
 else{tit='Momento equilibrado';txt='Exigência e energia em níveis saudáveis: a pessoa se adapta sem grande custo.'}
 return{tit,txt,ener:e,exig:x,nivelE:lvI(e),nivelX:lvI(x)}}

/* ---------- validação detalhada ---------- */
export function alertas(r,d){
 if(d.soPct)return[{grave:false,txt:'Perfil importado só com percentuais: a validação não se aplica.'}];
 const out=[],p=d.p,vs=F.map(f=>p[f]),amp=Math.max(...vs)-Math.min(...vs),[a,b]=d.ord;
 const neg=(r.nat||[]).filter(w=>W.find(x=>x.w===w)?.neg).length,N=d.N||1;
 if(r.secs&&r.secs<180)out.push({grave:true,txt:'Respondido em menos de 3 minutos: pode ter sido feito sem reflexão.'});
 if(r.secs&&r.secs>660)out.push({grave:false,txt:'Levou mais de 11 minutos: pode indicar dificuldade em se descrever ou interrupções.'});
 if(N<10)out.push({grave:true,txt:'Poucas palavras marcadas no jeito natural: retrato pouco definido.'});
 if(neg/N<.05)out.push({grave:true,txt:'Quase nenhum ponto de melhoria marcado: possível tentativa de mostrar só o lado bom. Confirme na entrevista.'});
 if(N>=36&&F.every(f=>p[f]>=20))out.push({grave:true,txt:'Muitas qualidades em todas as áreas ao mesmo tempo: resultado raro, que costuma indicar desejo de parecer bom em tudo.'});
 if(amp<4)out.push({grave:true,txt:'Perfis extremamente equalizados: a pessoa não indicou um padrão claro. O relatório fica pouco descritivo.'});
 else if(amp<8)out.push({grave:false,txt:'Perfis equalizados: pode ser alguém que transita bem por todos os estilos ou alguém em fase de estresse. Pergunte quais são suas maiores qualidades.'});
 if(((a==='E'&&b==='P')||(a==='P'&&b==='E')||(a==='I'&&b==='A')||(a==='A'&&b==='I'))&&p[b]>=25)out.push({grave:false,txt:`Os dois fatores mais altos (${FN[a]} e ${FN[b]}) são opostos. É raro, mas costuma ser verdadeiro: observe as contradições na entrevista.`});
 if(p[a]>=45)out.push({grave:false,txt:`${FN[a]} muito acentuado: confira se as características desse fator aparecem de fato.`});
 if(p[d.ord[3]]<=5)out.push({grave:false,txt:`${FN[d.ord[3]]} quase ausente: confira na entrevista se a pessoa realmente evita as situações típicas desse fator.`});
 if(d.ind&&d.ind.ener<20)out.push({grave:false,txt:'Energia muito baixa: a pessoa identificou poucas características em si. Pode ser cansaço, estresse ou pouca prática em se descrever.'});
 if(d.np&&(!d.cnt||d.cnt.neg>=3))F.filter(f=>d.np[f]>55).forEach(f=>out.push({grave:false,txt:`Mais da metade dos pontos de melhoria está em ${FN[f]}: a própria pessoa percebe dificuldade nessa área, bom tema para desenvolvimento.`}));
 return out}

/* ---------- guia de entrevista ---------- */
const PERG_ALTO={
 E:['Como você se sente quando alguém acompanha de perto cada passo do seu trabalho?','Conte uma situação em que a sua firmeza gerou atrito com alguém. Como terminou?'],
 I:['Como seria passar o dia num lugar silencioso, sem contato com pessoas?','Fale de algo que você começou com entusiasmo e não terminou. O que aconteceu?'],
 P:['Como você reage quando chegam várias urgências ao mesmo tempo?','Quando foi a última vez que precisou acelerar muito o ritmo? Como foi para você?'],
 A:['Como você trabalha num lugar sem regras e processos definidos?','Alguém já te achou crítico ou pessimista demais? Em que situação?']};
const ESPERA={E:'tende a preferir autonomia e pode se incomodar com controle.',I:'tende a preferir gente por perto e pode ter dificuldade em concluir.',P:'tende a preferir uma coisa de cada vez, em ritmo estável.',A:'tende a se incomodar com improviso e falta de padrão.'};
const PERG_BAIXO={
 E:'O que você faz quando precisa assumir um risco ou dar uma notícia difícil?',
 I:'Quanto do seu dia ideal envolve atender, conversar e convencer pessoas?',
 P:'Como você lida com projetos longos, que levam meses para dar resultado?',
 A:'Como você lida com tarefas muito detalhadas, de conferência e controle?'};
export function entrevista(r,d,m){
 const blocos=[];
 const altos=F.filter(f=>d.p[f]>=30).sort((x,y)=>d.p[y]-d.p[x]);if(!altos.length)altos.push(d.ord[0]);
 altos.forEach(f=>blocos.push({tit:`Confirmar o ${FN[f]} alto`,nota:'Resposta comum: '+ESPERA[f],pergs:PERG_ALTO[f]}));
 const baixos=F.filter(f=>d.p[f]<14);
 if(baixos.length)blocos.push({tit:'Confirmar os fatores baixos',nota:'Fator muito baixo costuma vir com aversão às situações típicas dele.',pergs:baixos.map(f=>PERG_BAIXO[f])});
 if(d.ind){
  const pm=[];
  if(d.ind.ener<40)pm.push('Como está a sua rotina hoje: sono, atividade física, tempo livre?','Tem algo fora do trabalho exigindo muito de você neste momento?');
  if(d.ind.exig>=50)pm.push('O que o seu ambiente atual cobra de você que não é do seu jeito natural?');
  if(d.ind.ampl>=60)pm.push('Descreva o ambiente em que você rende mais: barulho, pessoas, ritmo, autonomia.');
  if(pm.length)blocos.push({tit:'Momento atual',nota:'Perguntas abertas e com discrição; o objetivo é entender, não investigar a vida pessoal.',pergs:pm});
 }
 if(m&&m.itens.length){const g=m.itens.filter(x=>!x.ok).sort((a,b)=>(b.peso-a.peso)||(b.gap-a.gap)).slice(0,3);
  if(g.length)blocos.push({tit:'Lacunas do cargo',nota:'Peça fatos e exemplos, não opiniões.',pergs:g.map(x=>`Me dê um exemplo concreto, recente, em que você precisou de ${x.nome.toLowerCase()}. O que você fez?`)})}
 const al=alertas(r,d).filter(x=>x.grave);
 if(al.length)blocos.push({tit:'Pontos de validação',nota:'O teste levantou sinais que merecem checagem.',pergs:['Quais são as suas três maiores qualidades? E as duas maiores dificuldades?','Em que situação recente você errou e o que aprendeu?']});
 return blocos}

/* ---------- roteiro de devolutiva ---------- */
const COMO_FALAR={
 E:'Seja direto e objetivo. Comece pelo resultado principal, use pouco contexto e apresente o desenvolvimento como desafio. Evite rodeios e detalhes demais.',
 I:'Converse mais e crie um clima leve. Use exemplos e histórias e deixe a pessoa falar. Feche com combinados claros e por escrito, porque a atenção se dispersa.',
 P:'Traga mais informação e contexto, sem pressa. Mostre que é um processo seguro e de apoio. Pergunte a opinião: a pessoa pode não se colocar espontaneamente.',
 A:'Seja mais formal e conceitual. Explique o método, os critérios e os números. Espere perguntas detalhadas e faça críticas específicas, sempre em particular.'};
export function devolutiva(r,d){
 const [f1,f2]=d.ord,t1=T[f1],nome=r.name.split(' ')[0],mo=momento(d.ind),pe=pedidoAmbiente(d);
 return[
  {tit:'Prepare',txt:`Leia o laudo antes e escolha duas forças e um ponto de desenvolvimento para focar. Reserve uns 40 minutos em local reservado.`},
  {tit:'Abra a conversa',txt:`Explique que não é prova nem avaliação de desempenho: não existe perfil melhor ou pior. O objetivo é ${nome} se conhecer e decidir o que desenvolver.`},
  {tit:'Explique os quatro perfis',txt:'Todos temos os quatro fatores (Executor, Comunicador, Planejador e Analista), em intensidades diferentes. O que muda é a combinação e o fator que predomina.'},
  {tit:`Como falar com ${nome}`,txt:`Perfil ${FN[f1]} com traço ${FN[f2]}. ${COMO_FALAR[f1]}`},
  {tit:'Comece pelas forças',txt:'Desenvolver o que já é forte rende mais do que corrigir lacunas. Mostre: '+t1.f.slice(0,3).map(x=>x.charAt(0).toLowerCase()+x.slice(1)).join('; ')+'.'},
  {tit:'Pontos de desenvolvimento',txt:'Apresente como tendência, não como defeito, e pergunte se aparece no dia a dia: '+t1.a.slice(0,2).map(x=>x.charAt(0).toLowerCase()+x.slice(1)).join('; ')+'.'},
  ...(mo?[{tit:'Momento atual',txt:mo.tit+'. '+mo.txt+(pe.length?' O ambiente está pedindo '+pe.slice(0,2).map(x=>x.txt).join(' e ')+'.':'')}]:[]),
  {tit:'Valide',txt:'Pergunte: de 0 a 10, quanto disso descreve você? O que não fez sentido? Ajuste a leitura com o que a pessoa trouxer.'},
  {tit:'Feche com ação',txt:'Combine uma ou duas ações concretas, com prazo, e marque uma data de retorno. Use o PDI para registrar.'},
  {tit:'Cuidados',txt:'Não mostre o relatório a terceiros sem consentimento, não use rótulos pejorativos e nunca use o resultado como justificativa única para desligar ou deixar de contratar.'}]}
