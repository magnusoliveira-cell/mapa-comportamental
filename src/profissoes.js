// Profissões que mais combinam com o perfil NATURAL da pessoa.
// Cada profissão tem um perfil típico (Executor, Comunicador, Planejador, Analista, somando 100)
// e as competências que mais pesa. A afinidade usa a mesma conta do match com cargos:
// 40% aderência do perfil natural + 60% competências (nível intermediário).
import { F, TAL } from './engine.js';
import { matchCargo } from './match.js';

const ehTal=new Set(TAL.map(t=>t[0]));
// [nome, área, [E,I,P,A], competências]
const LISTA=[
 // Gestão e liderança
 ['Diretor(a) / executivo(a)','Gestão e liderança',[40,24,14,22],['Comando','Dominância','Foco em resultado','Independência']],
 ['Empreendedor(a)','Gestão e liderança',[40,30,10,20],['Independência','Proatividade','Dinamismo','Comando']],
 ['Gerente comercial','Gestão e liderança',[36,32,14,18],['Gestão de equipe','Negociação','Foco em resultado','Persuasão']],
 ['Gerente de operações','Gestão e liderança',[32,14,22,32],['Comando','Operação e processos','Organização','Foco em resultado']],
 ['Gerente de projetos','Gestão e liderança',[30,18,18,34],['Projetos e qualidade','Organização','Multitarefas','Gestão de equipe']],
 ['Supervisor(a) de equipe','Gestão e liderança',[30,16,28,26],['Gestão de equipe','Constância','Organização','Operação e processos']],
 // Comercial e vendas
 ['Vendedor(a) externo / representante','Comercial e vendas',[30,40,14,16],['Prospecção e abertura','Persuasão','Dinamismo','Negociação']],
 ['Corretor(a) de imóveis','Comercial e vendas',[32,38,14,16],['Prospecção e abertura','Negociação','Persuasão','Independência']],
 ['Pré-vendas / SDR','Comercial e vendas',[26,38,18,18],['Prospecção e abertura','Dinamismo','Persuasão','Entusiasmo']],
 ['Executivo(a) de contas','Comercial e vendas',[26,30,24,20],['Negociação','Atendimento e relacionamento','Persuasão','Constância']],
 ['Consultor(a) de vendas técnicas','Comercial e vendas',[22,26,20,32],['Venda consultiva','Perfil técnico','Escuta ativa','Persuasão']],
 ['Vendedor(a) de loja','Comercial e vendas',[18,38,28,16],['Atendimento e relacionamento','Sociabilidade','Persuasão','Paciência']],
 ['Comprador(a)','Comercial e vendas',[30,18,16,36],['Negociação','Análise e controle','Rigor','Foco em resultado']],
 // Marketing e comunicação
 ['Profissional de marketing','Marketing e comunicação',[24,34,14,28],['Persuasão','Entusiasmo','Projetos e qualidade','Dinamismo']],
 ['Comunicação e relações públicas','Marketing e comunicação',[18,42,24,16],['Extroversão','Sociabilidade','Empatia','Persuasão']],
 ['Produtor(a) de eventos','Marketing e comunicação',[30,36,12,22],['Multitarefas','Dinamismo','Sociabilidade','Organização']],
 ['Designer / criação','Marketing e comunicação',[16,30,20,34],['Detalhismo','Concentração','Entusiasmo','Projetos e qualidade']],
 ['Jornalista / redator(a)','Marketing e comunicação',[24,30,14,32],['Independência','Perfil técnico','Concentração','Persuasão']],
 // Pessoas e educação
 ['Analista ou gestor(a) de RH','Pessoas e educação',[18,30,32,20],['Empatia','Escuta ativa','Treinamento','Organização']],
 ['Recrutador(a)','Pessoas e educação',[20,36,28,16],['Escuta ativa','Sociabilidade','Empatia','Persuasão']],
 ['Professor(a) / instrutor(a)','Pessoas e educação',[16,32,32,20],['Treinamento','Paciência','Entusiasmo','Escuta ativa']],
 ['Coach / facilitador(a)','Pessoas e educação',[24,36,26,14],['Persuasão','Empatia','Escuta ativa','Entusiasmo']],
 ['Psicólogo(a) / orientador(a)','Pessoas e educação',[10,26,42,22],['Escuta ativa','Empatia','Paciência','Concentração']],
 // Saúde e cuidado
 ['Médico(a)','Saúde e cuidado',[24,16,24,36],['Perfil técnico','Rigor','Concentração','Empatia']],
 ['Enfermeiro(a)','Saúde e cuidado',[18,20,36,26],['Paciência','Empatia','Rigor','Constância']],
 ['Fisioterapeuta / terapeuta','Saúde e cuidado',[14,26,38,22],['Paciência','Empatia','Escuta ativa','Constância']],
 ['Assistente social','Saúde e cuidado',[12,26,44,18],['Empatia','Escuta ativa','Tolerância','Paciência']],
 // Administração e finanças
 ['Controller / planejamento financeiro','Administração e finanças',[26,10,20,44],['Análise e controle','Foco em resultado','Rigor','Organização']],
 ['Analista financeiro(a)','Administração e finanças',[16,8,26,50],['Análise e controle','Rigor','Detalhismo','Concentração']],
 ['Contador(a)','Administração e finanças',[12,8,30,50],['Análise e controle','Detalhismo','Rigor','Constância']],
 ['Auditor(a)','Administração e finanças',[22,8,18,52],['Rigor','Análise e controle','Independência','Detalhismo']],
 ['Assistente administrativo(a)','Administração e finanças',[12,18,40,30],['Organização','Constância','Operação e processos','Condescendência']],
 ['Secretário(a) executivo(a)','Administração e finanças',[14,26,34,26],['Organização','Multitarefas','Atendimento e relacionamento','Detalhismo']],
 // Tecnologia e dados
 ['Gerente de produto','Tecnologia e dados',[30,30,12,28],['Projetos e qualidade','Persuasão','Foco em resultado','Multitarefas']],
 ['Desenvolvedor(a) de software','Tecnologia e dados',[16,10,28,46],['Perfil técnico','Concentração','Detalhismo','Constância']],
 ['Analista de dados / BI','Tecnologia e dados',[16,12,24,48],['Análise e controle','Perfil técnico','Concentração','Rigor']],
 ['Analista de qualidade e processos','Tecnologia e dados',[20,8,28,44],['Projetos e qualidade','Rigor','Detalhismo','Organização']],
 ['Suporte técnico','Tecnologia e dados',[14,24,36,26],['Atendimento e relacionamento','Paciência','Perfil técnico','Escuta ativa']],
 // Engenharia, operações e logística
 ['Engenheiro(a)','Engenharia e operações',[24,10,20,46],['Perfil técnico','Rigor','Projetos e qualidade','Concentração']],
 ['Arquiteto(a) / projetista','Engenharia e operações',[22,22,16,40],['Projetos e qualidade','Detalhismo','Perfil técnico','Entusiasmo']],
 ['Coordenador(a) de logística','Engenharia e operações',[30,14,26,30],['Operação e processos','Organização','Multitarefas','Foco em resultado']],
 ['Técnico(a) de produção / manutenção','Engenharia e operações',[16,8,40,36],['Constância','Perfil técnico','Concentração','Operação e processos']],
 // Jurídico e setor público
 ['Advogado(a)','Jurídico e setor público',[34,24,10,32],['Persuasão','Rigor','Negociação','Independência']],
 ['Analista jurídico / compliance','Jurídico e setor público',[14,10,30,46],['Rigor','Detalhismo','Análise e controle','Constância']],
 ['Servidor(a) público / administrativo','Jurídico e setor público',[10,22,42,26],['Constância','Paciência','Organização','Atendimento e relacionamento']],
 // Atendimento
 ['Sucesso do cliente','Atendimento',[20,32,30,18],['Atendimento e relacionamento','Escuta ativa','Persuasão','Constância']],
 ['Atendimento ao cliente / SAC','Atendimento',[12,32,38,18],['Atendimento e relacionamento','Paciência','Escuta ativa','Tolerância']],
 ['Recepção e hospitalidade','Atendimento',[12,38,34,16],['Sociabilidade','Atendimento e relacionamento','Paciência','Organização']],
];

export const PROFISSOES=LISTA.map(([nome,area,v,comps])=>({nome,area,e:v[0],i:v[1],p:v[2],a:v[3],
 fator:F[v.indexOf(Math.max(...v))],
 competencias:comps.map(n=>({tipo:ehTal.has(n)?'tal':'comp',nome:n,nivel:2,peso:1}))}));

// d = derive(r): usa d.p (perfil natural) e as competências que vêm dele.
// Devolve todas as profissões ordenadas, e as áreas pela média das 3 melhores de cada uma.
export function profissoes(d){
 const todas=PROFISSOES.map(pr=>{const m=matchCargo(d,pr);
  return{...pr,total:m.total,disc:m.disc,comp:m.comp,
   favor:m.itens.filter(x=>x.ok).sort((a,b)=>b.v-a.v).map(x=>x.nome),
   esforco:m.itens.filter(x=>!x.ok).sort((a,b)=>b.gap-a.gap).map(x=>x.nome)}}).sort((a,b)=>b.total-a.total||b.disc-a.disc);
 const porArea={};todas.forEach(p=>(porArea[p.area]=porArea[p.area]||[]).push(p));
 const areas=Object.entries(porArea).map(([area,ps])=>{const top=ps.slice(0,3);return{area,total:Math.round(top.reduce((s,p)=>s+p.total,0)/top.length),melhor:ps[0].nome}}).sort((a,b)=>b.total-a.total);
 return{todas,areas};
}
