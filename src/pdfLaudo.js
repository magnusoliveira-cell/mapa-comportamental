// Laudo completo: mesma sequência de seções e tipos de gráfico de um laudo DISC tradicional,
// com textos e visual próprios do Evolua.
import { jsPDF } from 'jspdf';
import { logoPDF, logoLarg } from './marca.js';
import { profissoes } from './profissoes.js';
import { F, FN, LID, T, COMP, TAL, fmtD, fmtT, low, lvI, lvF } from './engine.js';
import { matchCargo, faixaMatch, NIVEIS, avaliaCHA, itensCHA, AVAL } from './match.js';
import { mapaPalavras, leiturasPalavras, CATS } from './palavras.js';
import { alertas, momento, pedidoAmbiente, intensidade, entrevista, devolutiva } from './guia.js';

const RGB={E:[214,58,42],I:[236,160,0],P:[46,150,96],A:[44,98,200]};
const INK=[24,26,30],MUT=[96,100,108],LINHA=[214,217,222],SOFT=[242,243,246],FAIXA=[31,41,55];
const AZUL=[37,84,214],VERM=[205,40,40];
const sigla={'Extremamente baixo':'EB','Extremamente alto':'EA','Muito baixo':'MB','Baixo':'B','Normal baixo':'NB','Normal alto':'NA','Alto':'A','Muito alto':'MA'};

const INDX=[
 ['EN','Energia','ener','Fôlego disponível agora para trabalhar, mudar e absorver pressão. Já desconta o esforço que o ambiente exige. Se estiver baixa, olhe o IEM: pode ser o ambiente pedindo demais.'],
 ['IEM','Índice de exigência do meio','exig','Quanto o ambiente pede um comportamento diferente do natural. Compara como a pessoa é com como sente que precisa ser no trabalho.'],
 ['IA','Índice de aproveitamento','aprov','Quanto das características naturais está sendo usado no papel atual. Baixo indica talento parado: função, fluxo ou estrutura que não aproveitam a pessoa.'],
 ['MRL','Moral','moral','Como a pessoa avalia o próprio momento profissional. Alto: sente que está no caminho certo. Baixo: sente que muita coisa precisa mudar para render mais.'],
 ['IP','Índice de positividade','posit','Equilíbrio entre os pontos fortes e os pontos a desenvolver que a pessoa reconhece em si. Ligado à autoestima e à autocrítica.'],
 ['AMP','Amplitude','ampl','Quanto um fator domina o perfil. Alta: a pessoa marca o ambiente e é marcada por ele, para o bem ou para o mal.'],
 ['TR','Tempo de resposta','tr','Tempo usado para responder. Entre 3 e 11 minutos é o esperado. Muito rápido pode indicar pouca reflexão; muito lento, dificuldade de se definir.'],
 ['IF','Índice de flexibilidade','flex','Facilidade para mudar de comportamento conforme a situação e absorver novos conceitos. Depende também do momento em que o teste foi feito.'],
 ['ENP','Energia do perfil','enp','Energia natural do perfil, independente da fase. É o potencial que a pessoa pode entregar quando o ambiente ajuda.'],
 ['INC','Incitabilidade','incit','Velocidade de reação a estímulos: o quanto a pessoa se acende com uma ideia nova ou um desafio.']];

const PALAVRAS={E:['Autoconfiante','Enérgico e direto','Gosta de desafios','Competitivo','Corajoso'],I:['Comunicativo','Persuasivo','Entusiasmado','Otimista','Fácil de relacionar'],P:['Estável','Paciente','Calmo','Ritmo constante','Cooperativo'],A:['Preciso','Atento a detalhes','Diligente','Organizado','Criterioso']};

const X={
E:{apr:'Aprende fazendo. Testa, erra rápido e corrige no caminho. Rende mais quando o conteúdo tem aplicação imediata e perde o interesse em explicações longas sem resultado à vista.',
 des:'Entrega com senso de urgência e assume responsabilidade pelo resultado. É exigente com quem trabalha junto.',
 bus:'Mobiliza pessoas e recursos para chegar ao resultado no menor prazo possível. Remove obstáculos em vez de contorná-los.',
 nec:'Autonomia, desafio e reconhecimento por resultado.',
 org:'Planeja de cabeça e executa rápido. O plano existe, mas raramente no papel. Prazo importa mais do que refinamento.',
 vant:'Competitivo, resolve problemas sem se intimidar, decide com pouca informação e separa bem o problema da emoção. Puxa o time para a meta.',
 desv:'As desvantagens costumam ser excessos da força: pode soar frio, atropelar opiniões, centralizar e reagir com impaciência quando o ritmo dos outros é diferente.',
 lid:'Lidera pela meta e pelo exemplo de entrega. Define padrão alto, cobra de perto e tende a fazer sozinho quando acha que vai sair melhor. Funciona muito bem em crise e em virada de resultado.'},
I:{apr:'Aprende conversando, trocando experiências e ensinando. Retém melhor com exemplos, histórias e grupos. Conteúdo solitário e repetitivo cansa rápido.',
 des:'Engaja o time e cria clima. Rende muito em início de projeto e contato com pessoas; precisa de apoio para fechar pontas.',
 bus:'Busca resultado por meio das pessoas: convence, inspira e articula. Abre portas com facilidade.',
 nec:'Reconhecimento, convivência e liberdade para criar.',
 org:'Organiza-se melhor com ferramentas visíveis e alguém junto. Tende a deixar detalhes e acompanhamento para depois.',
 vant:'Comunicação fácil, influência, otimismo e capacidade de mobilizar pessoas em torno de uma ideia.',
 desv:'Pode prometer mais do que entrega, dispersar em muitas frentes e evitar conversas difíceis para não perder a simpatia do grupo.',
 lid:'Lidera pelo entusiasmo e pela proximidade. Dá visibilidade ao time, celebra conquistas e cria senso de pertencimento. Precisa de estrutura para sustentar a cobrança.'},
P:{apr:'Aprende com passo a passo, repetição e tempo para praticar. Prefere entender o processo completo antes de aplicar e retém o que aprende por muito tempo.',
 des:'Constante e confiável. Mantém a rotina funcionando com qualidade, sem picos e sem quedas.',
 bus:'Chega ao resultado pela consistência: faz bem feito todo dia, coopera e sustenta o processo até o fim.',
 nec:'Segurança, previsibilidade e ambiente harmônico.',
 org:'Organiza a rotina com método e prefere planejar antes de começar. Mudanças de prioridade no meio do caminho desorganizam.',
 vant:'Lealdade, paciência, escuta e capacidade de manter o time unido e a operação estável.',
 desv:'Pode resistir a mudanças bruscas, evitar confronto e acumular insatisfação sem falar.',
 lid:'Lidera pelo apoio. Escuta, protege o time e constrói confiança no longo prazo. Precisa praticar a cobrança direta e a decisão rápida.'},
A:{apr:'Aprende estudando a fundo, com fontes confiáveis e lógica clara. Quer entender o porquê antes de aceitar. Retém muito bem conteúdo técnico e estruturado.',
 des:'Entrega com qualidade e precisão. Confere, documenta e antecipa riscos.',
 bus:'Busca resultado pelo método: dados, critério e padrão. Prefere fazer certo a fazer rápido.',
 nec:'Informação, critério claro e tempo para analisar.',
 org:'É organizado e segue padrões. Planeja em detalhe e se incomoda com improviso.',
 vant:'Precisão, raciocínio lógico, qualidade e capacidade de enxergar problemas antes dos outros.',
 desv:'Pode travar por perfeccionismo, ser crítico demais consigo e com os outros e adiar decisões esperando mais dados.',
 lid:'Lidera pelo padrão e pela competência técnica. Define processos, critérios e qualidade. Precisa cuidar do lado humano e da velocidade.'}};

const DEF_COMP={'Foco em resultado':'Orientação para metas e entregas concretas.','Dominância':'Predisposição a assumir o comando das situações.','Independência':'Capacidade e necessidade de autonomia.','Proatividade':'Agir antes de ser pedido e antecipar problemas.','Dinamismo':'Energia e ritmo para muitas frentes.','Multitarefas':'Conduzir várias tarefas ao mesmo tempo.','Extroversão':'Expansividade e facilidade de se expor.','Sociabilidade':'Busca por convivência e relacionamento.','Persuasão':'Capacidade de convencer e influenciar.','Entusiasmo':'Energia emocional e animação com o trabalho.','Empatia':'Compreender o que o outro sente e precisa.','Escuta ativa':'Ouvir com atenção antes de responder.','Paciência':'Manter a calma diante de demora e pressão.','Constância':'Manter ritmo e qualidade ao longo do tempo.','Tolerância':'Aceitar estilos e ritmos diferentes.','Condescendência':'Ponderar a opinião alheia e ceder quando vale.','Organização':'Ordem, método e planejamento.','Detalhismo':'Atenção minuciosa a fatos e detalhes.','Rigor':'Exigência com padrão e qualidade.','Perfil técnico':'Aptidão para temas técnicos e especializados.','Concentração':'Foco sustentado em tarefas que exigem atenção.'};
const FUNC_TAL={'Comando':'Gestão, direção, coordenação de operações','Negociação':'Vendas complexas, compras, parcerias','Gestão de equipe':'Liderança de times, supervisão, coordenação','Venda consultiva':'Consultoria, vendas técnicas, projetos sob medida','Prospecção e abertura':'Pré-vendas, novos negócios, expansão','Atendimento e relacionamento':'Pós-venda, sucesso do cliente, atendimento','Treinamento':'Educação corporativa, onboarding, suporte','Operação e processos':'Administrativo, logística, expedição','Análise e controle':'Finanças, controladoria, dados, qualidade','Projetos e qualidade':'Gestão de projetos, engenharia, implantação'};

export function montaLaudo(r,d,empresa,cargos=[],cargoAvaliado=null,chaAv=null){
 const doc=new jsPDF({unit:'mm',format:'a4'});
 const M=18,L=210-2*M,FIM=274;
 let y=M;
 const fonte=(e,s,c)=>{doc.setFont('helvetica',e);doc.setFontSize(s);doc.setTextColor(...(c||INK))};
 const nova=()=>{doc.addPage();y=M};
 const quebra=h=>{if(y+h>FIM)nova()};
 const par=(t,s=9.5,c=INK,x=M,w=L)=>{fonte('normal',s,c);const ls=doc.splitTextToSize(String(t||''),w);quebra(ls.length*s*.43+2);fonte('normal',s,c);doc.text(ls,x,y+3);y+=ls.length*s*.43+2.4};
 const faixa=t=>{quebra(22);doc.setFillColor(...FAIXA);doc.rect(M-4,y,L+8,13,'F');fonte('bold',15,[255,255,255]);doc.text(t.toUpperCase(),M+3,y+9);y+=19};
 const sub=t=>{quebra(18);fonte('bold',10);doc.text(t,M,y+3);y+=5};
 const legenda=(x,yy,its)=>{its.forEach(([cor,t,forma],i)=>{const yy2=yy+i*5;doc.setFillColor(...cor);forma==='q'?doc.rect(x,yy2-1.8,3.2,3.2,'F'):doc.circle(x+1.6,yy2,1.6,'F');fonte('normal',7.6,MUT);doc.text(t,x+5,yy2+1)})};
 const [f1,f2]=d.ord, t1=T[f1], t2=T[f2], x1=X[f1], x2=X[f2];
 const nome=r.name, pn=nome.split(' ')[0];
 const AL=alertas(r,d),GR=AL.filter(x=>x.grave);

 /* ---------- gráficos ---------- */
 function linhas(x,yy,w,h,titulo,rot,series,lim=25){
  fonte('bold',7.5,MUT);doc.text(titulo.toUpperCase(),x+w/2,yy-1.5,{align:'center'});
  doc.setDrawColor(...LINHA);doc.setLineWidth(.2);doc.rect(x,yy,w,h);
  for(let k=-lim;k<=lim;k+=5){const py=yy+h/2-(k/lim)*(h/2);if(k%10===0){doc.setFillColor(...SOFT);}
   doc.setDrawColor(...(k===0?INK:LINHA));doc.setLineWidth(k===0?.35:.12);doc.line(x,py,x+w,py);
   fonte('normal',5.5,MUT);doc.text(String(k),x-1.2,py+1,{align:'right'})}
  const px=i=>x+w*(i+.5)/rot.length, py=v=>yy+h/2-Math.max(-lim,Math.min(lim,v))/lim*(h/2);
  rot.forEach((t,i)=>{fonte('normal',6,MUT);doc.text(t,px(i),yy+h/2+4,{align:'center'})});
  series.forEach(s=>{doc.setDrawColor(...s.cor);doc.setLineWidth(.5);
   for(let i=1;i<s.v.length;i++)doc.line(px(i-1),py(s.v[i-1]),px(i),py(s.v[i]));
   s.v.forEach((v,i)=>{doc.setFillColor(...s.cor);s.q?doc.rect(px(i)-1.2,py(v)-1.2,2.4,2.4,'F'):doc.circle(px(i),py(v),1.25,'F')})});
 }
 const isolado=(x,yy,w,h)=>linhas(x,yy,w,h,'Perfil isolado',['Exec','Com','Plan','Anal'],[{v:F.map(f=>d.q[f]-25),cor:VERM,q:1},{v:F.map(f=>d.p[f]-25),cor:AZUL}]);
 const lideranca=(x,yy,w,h)=>linhas(x,yy,w,h,'Estilo de liderança',['Dom','Inf','Con','For'],[{v:F.map(f=>d.q[f]-25),cor:VERM,q:1},{v:F.map(f=>d.p[f]-25),cor:AZUL}]);
 const atual=(x,yy,w,h)=>linhas(x,yy,w,h,'Liderança atual',['Dom','Inf','Con','For'],[{v:F.map(f=>(d.p[f]+d.q[f])/2-25),cor:AZUL}]);

 // mapa de talentos: eixo X tarefas x pessoas, eixo Y ritmo
 const eixo=v=>({x:(v.E+v.A)-(v.I+v.P),y:(v.E+v.I)-(v.P+v.A)});
 function mapaTalento(x,yy,w,h,mostraNum=true){
  const lim=60, px=v=>x+w/2+v/lim*(w/2), py=v=>yy+h/2-v/lim*(h/2);
  fonte('bold',7.5,MUT);doc.text('ÁREA DE TALENTO',x+w/2,yy-1.5,{align:'center'});
  doc.setDrawColor(...LINHA);doc.setLineWidth(.2);doc.rect(x,yy,w,h);
  TAL.forEach(([n,v],i)=>{const c=eixo({E:v[0],I:v[1],P:v[2],A:v[3]});
   doc.setFillColor(236,238,242);doc.setDrawColor(200,203,210);doc.setLineWidth(.3);doc.ellipse(px(c.x),py(c.y),w*.062,h*.058,'FD');
   if(mostraNum){fonte('bold',w>80?11:7,[150,154,162]);doc.text(String(i+1),px(c.x),py(c.y)+(w>80?1.8:1.2),{align:'center'})}});
  doc.setDrawColor(...INK);doc.setLineWidth(.25);doc.line(x,py(0),x+w,py(0));doc.line(px(0),yy,px(0),yy+h);
  if(w>80){fonte('normal',6,MUT);[-40,-20,20,40].forEach(k=>{doc.text(String(k),px(k),py(0)+3.5,{align:'center'})});
   doc.text('Pessoas',x+2,py(0)-1.5);doc.text('Tarefas',x+w-2,py(0)-1.5,{align:'right'});doc.text('Ritmo rápido',px(0)+1.5,yy+4);doc.text('Ritmo comedido',px(0)+1.5,yy+h-2)}
  const n=eixo(d.p),q=eixo(d.q);
  doc.setDrawColor(...INK);doc.setLineWidth(.35);doc.circle(px(n.x),py(n.y),w*.13);
  doc.setFillColor(...VERM);doc.rect(px(q.x)-1.4,py(q.y)-1.4,2.8,2.8,'F');
  doc.setFillColor(...AZUL);doc.circle(px(n.x),py(n.y),1.6,'F');
 }
 function radar(cx,cy,R,rot,vals,cor,max=100,fs=6){
  const n=rot.length,ang=i=>-Math.PI/2+i*2*Math.PI/n;
  doc.setLineWidth(.15);for(let k=1;k<=5;k++){doc.setDrawColor(190,196,214);doc.circle(cx,cy,R*k/5)}
  rot.forEach((t,i)=>{const a=ang(i);doc.setDrawColor(150,155,165);doc.line(cx,cy,cx+R*Math.cos(a),cy+R*Math.sin(a));
   fonte('normal',fs,INK);const tx=cx+(R+3)*Math.cos(a),ty=cy+(R+3)*Math.sin(a);doc.text(t,tx,ty+1,{align:Math.abs(Math.cos(a))<.2?'center':Math.cos(a)>0?'left':'right'})});
  [20,40,60,80,100].forEach(k=>{fonte('normal',5,MUT);doc.text(String(k),cx+1,cy-R*k/100+2)});
  const pts=vals.map((v,i)=>[cx+R*Math.min(1,v/max)*Math.cos(ang(i)),cy+R*Math.min(1,v/max)*Math.sin(ang(i))]);
  doc.setGState(new doc.GState({opacity:.28}));doc.setFillColor(...cor);
  doc.lines(pts.slice(1).map((p,i)=>[p[0]-pts[i][0],p[1]-pts[i][1]]),pts[0][0],pts[0][1],[1,1],'F',true);
  doc.setGState(new doc.GState({opacity:1}));doc.setDrawColor(...cor);doc.setLineWidth(.6);
  doc.lines(pts.slice(1).map((p,i)=>[p[0]-pts[i][0],p[1]-pts[i][1]]),pts[0][0],pts[0][1],[1,1],'S',true);
 }

 /* ---------- 1. capa ---------- */
 doc.setFillColor(...FAIXA);doc.rect(0,0,210,118,'F');
 // mosaico dos quatro fatores
 const bx=118,by=24,s=24;[['I',0,0],['P',1,0],['E',0,1],['A',1,1]].forEach(([f,i,j])=>{doc.setFillColor(...RGB[f]);doc.roundedRect(bx+i*(s+3),by+j*(s+3),s,s,3,3,'F');fonte('bold',20,[255,255,255]);doc.text(f==='I'?'C':f,bx+i*(s+3)+s/2,by+j*(s+3)+s/2+3,{align:'center'});fonte('normal',6.5,[255,255,255]);doc.text(FN[f],bx+i*(s+3)+s/2,by+j*(s+3)+s-3,{align:'center'})});
 {const lw=logoPDF(doc,M,23.9,6.5,[255,255,255],{E:[255,106,82],I:[255,197,61],P:[60,193,130],A:[106,147,255]});if(empresa){fonte('normal',10,[200,205,215]);doc.text('·   '+empresa.toUpperCase(),M+lw+4,30.1)}}
 fonte('bold',26,[255,255,255]);doc.text(doc.splitTextToSize('Relatório de mapeamento de perfil comportamental',90),M,48);
 y=134;fonte('bold',20);doc.text(nome.toUpperCase(),M,y);y+=8;
 const cart=[['Perfil',d.code],['Predominante',FN[f1]],['Cargo ou vaga',r.role||'não informado'],['Data',fmtD(r.date)]];
 const cw=L/4;cart.forEach(([k,v],i)=>{const x=M+i*cw;doc.setFillColor(...AZUL);doc.rect(x,y,cw-2,20,'F');fonte('normal',7.5,[220,228,255]);doc.text(k,x+3,y+5);fonte('bold',i===0?17:9.5,[255,255,255]);doc.text(doc.splitTextToSize(String(v),cw-7).slice(0,2),x+3,y+(i===0?15:12))});
 y+=30;
 fonte('bold',9,MUT);doc.text('PROCESSADO EM:',M,y);fonte('normal',9);doc.text(fmtD(r.date)+(r.secs?'   ·   tempo de resposta '+fmtT(r.secs):''),M+30,y);y+=6;
 fonte('bold',9,MUT);doc.text('VALIDAÇÃO DO TESTE:',M,y);y+=4.5;
 par(d.soPct?'Perfil importado a partir de percentuais de um relatório anterior.':GR.length?'Verificar na leitura: '+GR.map(x=>x.txt).join(' '):'O teste indica ter sido respondido de forma consistente.',9);
 y+=6;doc.setDrawColor(...LINHA);doc.line(M,y,M+L,y);y+=6;
 fonte('italic',10,MUT);par('“Conhecer o próprio estilo é o primeiro passo para escolher quando usá-lo e quando moderá-lo.”',10,MUT);
 y=258;fonte('normal',7.6,MUT);doc.text(doc.splitTextToSize('Instrumento de apoio baseado nos quatro fatores do modelo DISC (Dominância, Influência, Estabilidade e Conformidade), aqui chamados de Executor, Comunicador, Planejador e Analista. Serve para orientar conversa, desenvolvimento e escolha de função, nunca como critério único de decisão e nunca como diagnóstico de qualquer natureza.',L),M,y);

 /* ---------- 2. índices ---------- */
 nova();faixa('Entenda os índices');
 const enp=d.ind?Math.min(100,Math.round((d.N-5)/25*100)):null;
 INDX.forEach(([sg,nm,k,ds])=>{
  let val,cls;
  if(k==='tr'){val=fmtT(r.secs);cls=!r.secs?'Não medido':r.secs<180?'Rápido':r.secs>660?'Lento':'Normal'}
  else if(k==='enp'){val=enp==null?'—':String(Math.max(0,enp));cls=enp==null?'Importado':lvI(Math.max(0,enp))}
  else{const v=d.ind?d.ind[k]:null;val=v==null?'—':String(v);cls=v==null?'Importado':lvI(v)}
  quebra(21);doc.setFillColor(64,68,76);doc.rect(M+6,y,30,20,'F');
  fonte('bold',13,[245,180,70]);doc.text(sg,M+21,y+7,{align:'center'});fonte('normal',8.5,[215,218,224]);doc.text(cls,M+21,y+12.5,{align:'center'});doc.text(val,M+21,y+17.5,{align:'center'});
  const y0=y;fonte('bold',10.5,AZUL);doc.text(nm,M+42,y+4);y+=6.5;par(ds,8.4,INK,M+42,L-42);y=Math.max(y,y0+20)+3});

 /* ---------- 3. gráficos ---------- */
 nova();faixa('Gráficos');
 legenda(M+L-46,y-2,[[RGB.E,'Executor / Dominância'],[RGB.I,'Comunicador / Influência'],[RGB.P,'Planejador / Estabilidade'],[RGB.A,'Analista / Conformidade']]);y+=20;
 const gw=62,gh=52;
 const bloco=(fn,txt)=>{quebra(gh+16);fn(M+6,y+4,gw,gh);const y0=y;y+=2;par(txt,8.6,INK,M+gw+16,L-gw-16);y=Math.max(y,y0+gh+8);doc.setLineDashPattern([.6,1.2],0);doc.setDrawColor(...LINHA);doc.line(M,y,M+L,y);doc.setLineDashPattern([],0);y+=8};
 if(d.soPct){par('Os gráficos de linha dependem das duas etapas do teste. Este perfil foi importado só com os percentuais, então eles mostram apenas o perfil natural.',8.6,MUT);y+=4}
 bloco(isolado,'Mostra o perfil natural e a cobrança do meio. Cada ponto é um fator: Executor, Comunicador, Planejador e Analista. A linha azul é como a pessoa é, à vontade. A linha vermelha é como ela sente que o ambiente pede que seja. A distância entre as linhas, em cada fator, é a mudança de comportamento exigida. Distâncias grandes consomem energia e também ensinam; distâncias pequenas indicam boa adaptação e pouco desafio.');
 bloco(lideranca,'O mesmo dado lido como estilo de liderança: Dominância, Influência, Condescendência e Formalidade. Pontos acima da linha central são os estilos predominantes. A linha azul é o estilo natural e a vermelha, o cobrado pelo meio. Compare com o IEM para ver a intensidade da mudança e com a Energia para ver o fôlego disponível para ela.');
 bloco(atual,'Indica como a pessoa está liderando hoje: o ponto de equilíbrio entre o estilo natural e o que o ambiente cobra. Compare o desenho com o gráfico anterior para ver se a pessoa entrega o modelo pedido ou se precisa de ajuste no estilo ou na própria demanda.');

 /* ---------- 4. sobre os perfis ---------- */
 nova();faixa('Sobre os perfis');
 legenda(M+L-42,y-2,[[[50,110,210],'+  Pontos fortes'],[[120,124,132],'-  Pontos a desenvolver']]);y+=10;
 const pp=d.pp||{E:0,I:0,P:0,A:0},np=d.np||{E:0,I:0,P:0,A:0};
 F.forEach((f,k)=>{const col=k%2,lin=Math.floor(k/2),x0=M+col*(L/2),y0=y+lin*62;
  fonte('normal',11);doc.text(FN[f],x0+4,y0+4);
  const base=y0+50,maxh=40,bw=8;
  F.forEach((g,j)=>{const hh=maxh*Math.min(1,d.p[g]/45);doc.setFillColor(...(g===f?RGB[f]:[214,216,220]));doc.rect(x0+4+j*(bw+2.5),base-hh,bw,hh,'F');
   fonte(g===f?'bold':'normal',6,g===f?RGB[f]:MUT);doc.text('('+sigla[lvF(g,d.p[g])]+')',x0+4+j*(bw+2.5)+bw/2,base+4,{align:'center'})});
  doc.setDrawColor(...MUT);doc.setLineWidth(.2);doc.line(x0+2,base,x0+4+4*(bw+2.5),base);
  const tx=x0+52;[['+',pp[f],[50,110,210]],['-',np[f],[120,124,132]],['G',d.p[f],[60,64,72]]].forEach(([s,v,c],i)=>{
   doc.setFillColor(...c);doc.circle(tx,y0+12+i*12,3.6,'F');fonte('bold',s==='G'?6:11,[255,255,255]);doc.text(s==='G'?'GERAL':s,tx,y0+12+i*12+(s==='G'?1:1.6),{align:'center'});
   fonte('normal',13);doc.text(d.soPct&&s!=='G'?'—':v.toFixed(2).replace('.',', ')+'%',tx+6,y0+14+i*12)});
  fonte('italic',7,MUT);doc.text('('+lvF(f,d.p[f])+')',tx+6,y0+44)});
 y+=128;
 quebra(36);const qw=L/4;F.forEach((f,i)=>{const x=M+i*qw;doc.setFillColor(...RGB[f]);doc.rect(x,y,qw-2,2.2,'F');doc.setFillColor(...SOFT);doc.rect(x,y+2.2,qw-2,30,'F');
  fonte('bold',8.5);doc.text(FN[f].toUpperCase(),x+3,y+8);fonte('normal',7.2,MUT);PALAVRAS[f].forEach((w,j)=>doc.text(w.toUpperCase(),x+3,y+13+j*3.8))});y+=40;

 /* ---------- 5. área de talento ---------- */
 quebra(130);if(y>M+10)nova();faixa('Perfil profissional');
 legenda(M+L-38,y-2,[[AZUL,'Melhor área de atuação'],[VERM,'Exigência do meio','q']]);y+=10;
 mapaTalento(M+20,y+4,L-40,100);y+=112;
 const cols=[TAL.slice(0,5),TAL.slice(5)];cols.forEach((c,ci)=>c.forEach(([n],i)=>{fonte('bold',9,AZUL);doc.text(String(ci*5+i+1),M+20+ci*75,y+i*6.5);fonte('normal',8.5);doc.text(n.toUpperCase(),M+26+ci*75,y+i*6.5)}));y+=36;
 fonte('normal',8.4,MUT);par(`Melhores áreas para ${pn}: ${d.tal.slice(0,3).map(([n,v])=>n.toLowerCase()+' ('+v+'%)').join(', ')}.`,8.6,INK);

 /* ---------- 6. perfil profissional (textos) ---------- */
 nova();faixa('Perfil profissional');
 const sec=(h,t)=>{sub(h);par(t,9.3);y+=1.5};
 sec('Visão geral',`${pn} tem perfil predominante ${FN[f1]}, com traço ${FN[f2]}. ${t1.res} ${t2.res.split('. ')[0]}.`);
 sec('Como absorve conhecimento',x1.apr+' '+x2.apr.split('. ')[0]+'.');
 sec('Habilidades comuns',t1.f.join('. ')+'. '+t2.f.slice(0,2).join('. ')+'.');
 sec('Sub-características',`As características que mais se destacam no perfil são: ${d.comp.slice(0,3).map(c=>c[0].toLowerCase()).join(', ')}.`);
 sec('Desempenho de tarefas',x1.des);
 sec('Forma como busca resultados',x1.bus);
 sec('Relacionando-se com os outros',t1.rel);
 sec('Ambiente de trabalho',t1.rot);
 sec('Reação sob pressão',t1.pr);
 sec('Relação com mudanças',t1.mu);
 sec('Fatores de afastamento',t1.af+' '+t2.af);
 sec('Fatores motivadores',t1.m+' Também: '+low(t2.m));
 sec('Estilo de comunicação',t1.c+' '+t2.c.split('. ')[0]+'.');
 sec('Necessidades básicas',x1.nec);
 sec('Valoriza os outros por',t1.vo);
 sec('Vantagens',x1.vant);
 sec('Desvantagens',x1.desv+' '+t1.sombra);
 sec('Organização e planejamento',x1.org);
 sec('Estilo de liderança',x1.lid);
 sec('Estilo de gestão requerido',t1.g+' '+t1.fb);
 sec('Tomando decisões',t1.dec);
 fonte('bold',9.5);quebra(8);doc.text('Tomada de decisão: ',M,y+3);fonte('normal',9.5);doc.text(d.dec.txt,M+33,y+3);y+=8;

 /* ---------- 7. preferência de quadrante ---------- */
 nova();faixa('Preferência cerebral');
 const cx=105,cy=y+58,R=48;
 doc.setDrawColor(...MUT);doc.setLineWidth(.5);doc.ellipse(cx-R*.5,cy,R*.52,R*1.05,'S');doc.ellipse(cx+R*.5,cy,R*.52,R*1.05,'S');
 doc.setLineWidth(.2);doc.setDrawColor(...LINHA);doc.line(cx-R*1.1,cy,cx+R*1.1,cy);doc.line(cx,cy-R*1.1,cx,cy+R*1.1);
 const dg=[['A',-1,-1],['E',1,-1],['I',1,1],['P',-1,1]];
 dg.forEach(([f,sx,sy])=>{doc.setLineDashPattern([.8,1],0);doc.line(cx,cy,cx+sx*R*.75,cy+sy*R*.75);doc.setLineDashPattern([],0)});
 const pq=dg.map(([f,sx,sy])=>{const k=Math.min(1,d.p[f]/50)*.75*R;return[cx+sx*k,cy+sy*k]});
 doc.setGState(new doc.GState({opacity:.35}));doc.setFillColor(...VERM);doc.lines(pq.slice(1).map((p,i)=>[p[0]-pq[i][0],p[1]-pq[i][1]]),pq[0][0],pq[0][1],[1,1],'F',true);
 doc.setGState(new doc.GState({opacity:1}));doc.setDrawColor(...VERM);doc.setLineWidth(.5);doc.lines(pq.slice(1).map((p,i)=>[p[0]-pq[i][0],p[1]-pq[i][1]]),pq[0][0],pq[0][1],[1,1],'S',true);
 fonte('bold',20,[236,160,0]);doc.text('E',cx-R*1.25,cy+3,{align:'center'});doc.text('D',cx+R*1.25,cy+3,{align:'center'});
 fonte('normal',7.5,MUT);doc.text('FRONTAL',cx,cy-R*1.12,{align:'center'});doc.text('POSTERIOR',cx,cy+R*1.18,{align:'center'});
 dg.forEach(([f,sx,sy])=>{fonte('bold',8,RGB[f]);doc.text(FN[f]+' '+d.p[f].toFixed(0)+'%',cx+sx*R*.82,cy+sy*R*.82+(sy>0?4:-2),{align:sx>0?'left':'right'})});
 y=cy+R*1.3+6;
 par('Representação dos quatro fatores em quadrantes, ao modo das teorias de preferência cerebral. É uma leitura de estilo, não uma medida neurológica. Os quadrantes são lidos assim:',8.8);
 ['Lado esquerdo: detalhe, lógica, sequência, objetividade.','Lado direito: visão geral, intuição, improviso, ousadia.','Frontal: reservado, racional, formal.','Posterior: social, informal, orientado a relacionamentos.'].forEach(t=>par('•  '+t,8.8));
 par('Executor: frontal direito.  Comunicador: posterior direito.  Planejador: posterior esquerdo.  Analista: frontal esquerdo.',8.8,MUT);

 /* ---------- 8. competências ---------- */
 nova();faixa('Competências');
 const ordC=COMP.map(c=>c[0]);const vC=ordC.map(n=>d.comp.find(c=>c[0]===n)[1]);
 radar(105,y+66,56,ordC,vC,VERM);y+=136;
 par('A escala compara a pessoa consigo mesma: mostra onde ela tem mais e menos facilidade, não o quanto ela sabe fazer. Competência baixa não impede o resultado, só custa mais esforço.',8.4,MUT);
 sub('Mais desenvolvidas');par(d.comp.slice(0,5).map(c=>c[0]+' ('+c[1]+')').join(',  '),9);
 sub('Menos desenvolvidas');par(d.comp.slice(-5).reverse().map(c=>c[0]+' ('+c[1]+')').join(',  '),9);

 /* ---------- 8b. profissões que mais combinam ---------- */
 {const {todas,areas}=profissoes(d);nova();faixa('Profissões que mais combinam');
  par(`Afinidade entre o perfil natural de ${pn} e o perfil típico de cada profissão, somada às competências que ela mais pede (40% perfil e 60% competências, a mesma conta do match com cargos). Mostra onde tende a render com menos esforço. Não considera formação, experiência nem interesse.`,8.6,MUT);y+=2;
  sub('As 10 profissões com mais afinidade');
  todas.slice(0,10).forEach((p,i)=>{quebra(11);fonte('bold',8.8,MUT);doc.text(String(i+1),M,y+3.4);fonte('bold',9.2);doc.text(p.nome,M+6,y+3.4);
   const nw=doc.getTextWidth(p.nome);fonte('normal',7.6,MUT);doc.text(p.area,M+6+nw+2,y+3.4);fonte('bold',9.5);doc.text(p.total+'%',M+L,y+3.4,{align:'right'});
   const x0=M+6,bw=L-6-14;doc.setFillColor(...SOFT);doc.rect(x0,y+4.9,bw,2.4,'F');doc.setFillColor(...RGB[p.fator]);doc.rect(x0,y+4.9,bw*p.total/100,2.4,'F');
   const nt=[p.favor.length?'A favor: '+p.favor.slice(0,3).join(', ').toLowerCase():'',p.esforco.length?'Pede esforço: '+p.esforco.slice(0,2).join(', ').toLowerCase():''].filter(Boolean).join('   ·   ');
   fonte('normal',7.4,MUT);doc.text(nt,x0,y+10.2);y+=12});
  fonte('normal',7.4,MUT);let lx=M+6;F.forEach(f=>{doc.setFillColor(...RGB[f]);doc.rect(lx,y-.6,3,3,'F');doc.text(FN[f],lx+4.2,y+1.8);lx+=doc.getTextWidth(FN[f])+10});doc.text('cor da barra = perfil típico da profissão',lx+2,y+1.8);y+=7;
  sub('Áreas com mais afinidade (média das três profissões mais próximas de cada área)');
  areas.forEach(a=>{quebra(7);fonte('normal',8.6);doc.text(a.area,M,y+3.4);const x0=M+52,bw=L-52-14;doc.setFillColor(...SOFT);doc.rect(x0,y+.8,bw,3.6,'F');doc.setFillColor(...INK);doc.rect(x0,y+.8,bw*a.total/100,3.6,'F');fonte('normal',8);doc.text(a.total+'%',M+L,y+3.4,{align:'right'});y+=5.3});
  y+=3;
  sub('Menos afinidade');par(todas.slice(-5).reverse().map(p=>p.nome+' ('+p.total+'%)').join(', ')+'. Não é impedimento: indica onde o esforço de adaptação seria maior.',8.6)}

 /* ---------- 9. match (se houver cargos) ---------- */
 if(cargos.length){nova();faixa('Aderência aos cargos');
  if(cargoAvaliado){const m=matchCargo(d,cargoAvaliado);
   fonte('normal',9,MUT);doc.text('Cargo avaliado',M,y+3);fonte('bold',13);doc.text(cargoAvaliado.nome,M,y+9);
   fonte('bold',30,AZUL);doc.text(m.total+'%',M+L,y+10,{align:'right'});fonte('normal',8.5,MUT);doc.text(faixaMatch(m.total),M+L,y+15,{align:'right'});y+=22;
   par(`Perfil comportamental: ${m.disc}%.`+(m.comp!=null?` Competências exigidas: ${m.comp}%.`:'')+(m.faltaEssencial?` ${m.faltaEssencial} competência(s) essencial(is) abaixo do exigido.`:''),9);
   if(m.itens.length){y+=2;m.itens.sort((a,b)=>(b.peso-a.peso)||(b.gap-a.gap)).forEach(it=>{quebra(7);fonte('normal',8.4);doc.text((it.peso===2?'* ':'')+it.nome,M,y+3.4);
    const x0=M+62,bw=L-62-30;doc.setFillColor(...SOFT);doc.rect(x0,y+.8,bw,3.6,'F');doc.setFillColor(...(it.ok?RGB.P:VERM));doc.rect(x0,y+.8,bw*Math.min(1,it.v/100),3.6,'F');
    doc.setDrawColor(...INK);doc.setLineWidth(.5);doc.line(x0+bw*it.alvo/100,y,x0+bw*it.alvo/100,y+5.2);
    fonte('normal',7.8);doc.text(it.ok?'atende':'falta '+it.gap,M+L,y+3.4,{align:'right'});y+=6.6});
    par('* essencial. A barra é a pessoa e o traço vertical é o nível exigido ('+Object.values(NIVEIS).map(n=>n[0].toLowerCase()+' '+n[1]).join(', ')+').',7.8,MUT)}
   if(itensCHA(cargoAvaliado).length){const ch=avaliaCHA(cargoAvaliado,chaAv,m);y+=3;sub('CHA do cargo');
    par(`Conhecimentos: ${ch.C===null?'não avaliado':ch.C+'%'}   |   Habilidades técnicas: ${ch.H===null?'não avaliado':ch.H+'%'}   |   Atitudes (teste): ${ch.A}%   |   CHA geral: ${ch.geral}%`,9);
    ch.its.forEach(x=>{quebra(6);fonte('normal',8.4);doc.text((x.tipo==='C'?'Conhecimento: ':'Habilidade: ')+(x.peso===2?'* ':'')+x.nome,M,y+3.4);fonte(x.nv===3?'bold':'normal',8.2,x.nv===1?VERM:x.nv===3?RGB.P:MUT);doc.text(AVAL[x.nv],M+L,y+3.4,{align:'right'});y+=5.6});
    par('Conhecimentos e habilidades são avaliados pelo consultor na entrevista; atitudes vêm do teste.',7.8,MUT)}
   y+=6}
  sub('Todos os cargos'+(empresa?' da '+empresa:''));
  cargos.map(c=>[c,matchCargo(d,c)]).sort((a,b)=>b[1].total-a[1].total).forEach(([c,m])=>{quebra(7);fonte('normal',8.6);doc.text(c.nome,M,y+3.4);
   const x0=M+62,bw=L-62-18;doc.setFillColor(...SOFT);doc.rect(x0,y+.8,bw,3.6,'F');doc.setFillColor(...AZUL);doc.rect(x0,y+.8,bw*m.total/100,3.6,'F');fonte('normal',8);doc.text(m.total+'%',M+L,y+3.4,{align:'right'});y+=6.6});
  par('Aderência alta não garante desempenho e aderência baixa não elimina ninguém: use o número como pergunta para a entrevista.',7.8,MUT)}

 /* ---------- 10. resumo ---------- */
 nova();faixa('Resumo');
 fonte('bold',10);doc.text('Perfil: '+d.code,M,y+3);y+=7;
 if(d.ind){const it=INDX.filter(i=>!['tr','enp'].includes(i[2])).map(([sg,,k])=>sg+': '+d.ind[k]+' ('+lvI(d.ind[k])+')');it.splice(6,0,'TR: '+fmtT(r.secs));it.push('ENP: '+Math.max(0,enp)+' ('+lvI(Math.max(0,enp))+')');par(it.join('  |  '),8.6)}
 y+=2;doc.setDrawColor(...INK);doc.setLineWidth(.3);doc.rect(M,y,L,8);fonte('bold',8.6);doc.text('Validação do teste: ',M+2,y+5.3);fonte('normal',8.6);doc.text(d.soPct?'perfil importado.':GR.length?'verificar (ver Leitura do momento).':'teste respondido de forma consistente.',M+31,y+5.3);y+=13;
 fonte('bold',8);const cx0=M+28;['Perfil +','Perfil -','Geral','Gráfico do perfil geral'].forEach((t,i)=>doc.text(t,cx0+i*17,y));y+=4;
 F.forEach(f=>{fonte('normal',8.4);doc.text(FN[f],cx0-4,y+3,{align:'right'});fonte('bold',8.4);doc.text({E:'D',I:'I',P:'S',A:'C'}[f],cx0-1,y+3);fonte('normal',8.4);
  [pp[f],np[f],d.p[f]].forEach((v,i)=>doc.text(d.soPct&&i<2?'—':v.toFixed(2).replace('.',', ')+'%',cx0+3+i*17,y+3));
  doc.setFillColor(...SOFT);doc.rect(cx0+52,y,50,3.8,'F');doc.setFillColor(...RGB[f]);doc.rect(cx0+52,y,50*Math.min(1,d.p[f]/45),3.8,'F');
  fonte('normal',8);doc.text('('+sigla[lvF(f,d.p[f])]+')',cx0+105,y+3);y+=5.4});
 y+=8;const mw=52,mh=42;isolado(M+6,y,mw,mh);lideranca(M+6+mw+8,y,mw,mh);atual(M+6+2*(mw+8),y,mw,mh);y+=mh+10;
 mapaTalento(M+6,y,mw,mh,false);const y0=y;par(`${t1.res} ${x1.vant}`,8.6,INK,M+mw+14,L-mw-14);y=Math.max(y,y0+mh)+4;
 fonte('bold',9.5);doc.text('Tomada de decisão: ',M,y+3);fonte('normal',9.5);doc.text(d.dec.txt,M+33,y+3);y+=8;

 /* ---------- 10a. mapa das palavras ---------- */
 if(!d.soPct){nova();faixa('Mapa das palavras');
  const mp=mapaPalavras(r),LT=leiturasPalavras(mp,pn);
  par(`As 64 palavras do teste, cruzando as duas etapas: como ${pn} é (${mp.total.nat} palavras) e como sente que o trabalho pede que seja (${mp.total.adp}). São as escolhas da própria pessoa, o material mais concreto para a devolutiva.`,9,MUT);y+=1;
  const CINZA=[176,180,186];
  const chip=(x,yy,w,t,cat,cor,clara)=>{doc.setLineWidth(.35);
   if(cat==='ambos'){doc.setFillColor(...cor);doc.roundedRect(x,yy,w,4.5,1.5,1.5,'F');fonte('bold',7.4,clara?INK:[255,255,255])}
   else if(cat==='nat'){doc.setDrawColor(...cor);doc.roundedRect(x,yy,w,4.5,1.5,1.5,'S');fonte('normal',7.4,INK)}
   else if(cat==='ped'){doc.setDrawColor(...cor);doc.setLineDashPattern([.9,.7],0);doc.roundedRect(x,yy,w,4.5,1.5,1.5,'S');doc.setLineDashPattern([],0);fonte('italic',7.4,INK)}
   else fonte('normal',7.4,CINZA);
   doc.text(t,x+2.2,yy+3.2)};
  // legenda
  let lx=M;[['ambos','Natural e pedido'],['nat','Natural, não pedido'],['ped','Pedido, não natural'],['nada','Não marcada']].forEach(([k,t])=>{const w=doc.getTextWidth?36:36;chip(lx,y,33,t,k,MUT,false);fonte('bold',7.6,INK);if(k!=='nada')doc.text(String(mp.cont[k]),lx+34.5,y+3.6);lx+=L/4});y+=10;
  const cw=L/4,y0=y;let yMax=y;
  F.forEach((f,i)=>{const x=M+i*cw,w=cw-3.5;let yy=y0;
   doc.setFillColor(...RGB[f]);doc.rect(x,yy,w,1.3,'F');fonte('bold',10,INK);doc.text(FN[f],x,yy+6);yy+=9;
   [['QUALIDADES',false],['PONTOS DE MELHORIA',true]].forEach(([tt,ng])=>{fonte('normal',6.2,MUT);doc.text(tt,x,yy+2.4);yy+=4;
    mp.por[f].filter(z=>z.neg===ng).forEach(z=>{chip(x,yy,w,z.w,z.cat,RGB[f],f==='I');yy+=5.3});yy+=2});
   yMax=Math.max(yMax,yy)});
  y=yMax+3;
  LT.forEach(l=>{quebra(22);fonte('bold',9.5,l.alerta?VERM:INK);doc.text(l.tit+'  ·  '+l.itens.length,M,y+3);y+=5.5;
   par(l.itens.map(z=>z.w).join(', '),8.2,INK);par(l.txt+' Pergunta para a devolutiva: '+l.perg,8,MUT);y+=1.5});
 }

 /* ---------- 10b. leitura do momento ---------- */
 if(!d.soPct){nova();faixa('Leitura do momento');
  const mo=momento(d.ind),pe=pedidoAmbiente(d);
  if(mo){sub(mo.tit);par(`Energia ${mo.ener} (${mo.nivelE.toLowerCase()}) e exigência do ambiente ${mo.exig} (${mo.nivelX.toLowerCase()}). ${mo.txt}`,9.2);y+=3}
  sub('O que o ambiente está pedindo');
  if(pe.length)pe.forEach(x=>par(`${x.nome} (${x.forca}): ${x.txt}.`,9));else par('O ambiente pede praticamente o mesmo jeito natural da pessoa.',9);
  y+=3;sub('Intensidade de cada fator');
  intensidade(d.p).forEach(x=>{quebra(10);doc.setFillColor(...RGB[x.f]);doc.rect(M,y+.6,3,3,'F');fonte('bold',9);doc.text(`${x.nome} ${x.v.toFixed(1)}%`,M+5,y+3.2);fonte('normal',8.2,MUT);doc.text(x.nivel,M+5,y+7.2);
   const ls=doc.splitTextToSize(x.txt,L-55);fonte('normal',9);doc.text(ls,M+55,y+3.2);y+=Math.max(10,ls.length*4+3)});
  y+=3;sub('Validação detalhada');
  if(AL.length)AL.forEach(x=>par((x.grave?'Verificar: ':'• ')+x.txt,8.8,x.grave?VERM:INK));else par('Teste feito de forma consistente: nenhum sinal de manipulação ou de resposta apressada.',9);
 }

 /* ---------- 10c. entrevista e devolutiva ---------- */
 {nova();faixa('Guia de entrevista');
  const m=cargoAvaliado?matchCargo(d,cargoAvaliado):null;
  entrevista(r,d,m).forEach(b=>{sub(b.tit);par(b.nota,8.4,MUT);b.pergs.forEach(q=>par('•  '+q,9.2,INK,M+3,L-3));y+=2});
  if(y>150)nova();else y+=4;faixa('Roteiro de devolutiva');
  devolutiva(r,d).forEach((x,i)=>{quebra(14);fonte('bold',9.4);doc.text((i+1)+'. '+x.tit,M,y+3);y+=4.6;par(x.txt,9,INK,M+5,L-5);y+=1.2});
 }

 /* ---------- 11. dicionários ---------- */
 nova();faixa('Dicionário de competências');
 const metade=Math.ceil(COMP.length/2),cw2=(L-8)/2;let ys=[y,y];
 COMP.forEach(([n],i)=>{const c=i<metade?0:1;const ls=doc.splitTextToSize(n.toUpperCase()+': '+DEF_COMP[n],cw2);fonte('normal',8.4);
  doc.setFont('helvetica','bold');doc.text(n.toUpperCase()+':',M+c*(cw2+8),ys[c]+3);doc.setFont('helvetica','normal');
  const rest=doc.splitTextToSize(DEF_COMP[n],cw2);doc.text(rest,M+c*(cw2+8),ys[c]+7);ys[c]+=8+rest.length*3.7});
 y=Math.max(...ys)+6;
 quebra(60);if(y>150)nova();faixa('Dicionário dos perfis');
 F.forEach(f=>{sub(FN[f]+':');par(T[f].res+' '+X[f].vant+' '+X[f].lid.split('. ')[0]+'.',8.8);y+=1});
 nova();faixa('Dicionário de talentos');
 TAL.forEach(([n,,ds],i)=>{quebra(12);fonte('bold',9);doc.text((i+1)+') '+n+':',M,y+3);y+=4.6;par(ds+' Funções típicas: '+FUNC_TAL[n]+'.',8.8);y+=1});

 /* rodapé */
 const tot=doc.internal.getNumberOfPages();
 for(let i=2;i<=tot;i++){doc.setPage(i);fonte('normal',7,MUT);doc.text(fmtD(r.date),M,10);{const lh=3.2,lw=logoLarg(lh),et=empresa?'·  '+empresa:'',tw=et?doc.getTextWidth(et)+2.2:0,x0=105-(lw+tw)/2;logoPDF(doc,x0,10-lh*.948,lh,INK,RGB);if(et)doc.text(et,x0+lw+2.2,10)}
  doc.setDrawColor(...LINHA);doc.setLineWidth(.2);doc.line(M,284,M+L,284);doc.text(nome,M,289);doc.text(i+'/'+tot,M+L,289,{align:'right'})}
 return doc}
