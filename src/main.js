import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { F, FN, LID, T, W, ORDER, IND, MODOS, esc, lvI, today, fmtD, fmtT, low, derive, decisao, percentuais, decodifica, alvoCargo } from './engine.js';
import { mapaPalavras, leiturasPalavras, CATS } from './palavras.js';
import { CATALOGO, NIVEIS, PESOS, STATUS, matchCargo, faixaMatch, perfilSugerido, gerarPDI, AVAL, ACOES, itensCHA, lerLista, listaTexto, avaliaCHA } from './match.js';
import { alertas, momento, pedidoAmbiente, intensidade, entrevista, devolutiva } from './guia.js';
import { montaPDF, limpaNome } from './pdf.js';
import { montaPDFdoPDI } from './pdfPdi.js';
import { montaLaudo } from './pdfLaudo.js';
import { logoSVG } from './marca.js';
import { profissoes } from './profissoes.js';

const sb=createClient(SUPABASE_URL,SUPABASE_KEY,{db:{schema:'mapa'}});
const app=document.getElementById('app'), nav=document.getElementById('nav');
const $=s=>app.querySelector(s), $$=s=>[...app.querySelectorAll(s)];
document.querySelector('header.top .brand').innerHTML=logoSVG();
let sessao=null, admin=false;
const ui={modo:'pro'};

function toast(t){const d=document.createElement('div');d.className='toast';d.role='status';d.textContent=t;document.body.append(d);setTimeout(()=>d.remove(),2600)}
const erro=(e)=>{console.error(e);toast('Não deu certo: '+(e?.message||e))};
const tela=html=>{app.innerHTML=html;window.scrollTo(0,0)};
const linkTeste=tok=>location.origin+location.pathname+'#/t/'+tok;
// PDF: no celular abre a folha de compartilhar (WhatsApp, Arquivos, e-mail) com o arquivo em si;
// no computador baixa o arquivo. Evita o endereço "blob:", que só existe no aparelho que gerou o PDF.
function entregaPDF(doc,nome){
 try{const f=new File([doc.output('blob')],nome,{type:'application/pdf'});
  const toque=matchMedia('(pointer:coarse)').matches;
  if(toque&&navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f],title:nome.replace(/\.pdf$/i,'')}).catch(e=>{if(e&&e.name!=='AbortError')doc.save(nome)});return}
 }catch(e){}
 doc.save(nome)}
const fromDB=r=>({id:r.id,name:r.nome,role:r.cargo_texto,date:r.data,secs:r.secs,nat:r.nat||[],adp:r.adp||[],pct:r.pct||null,email:r.email||'',cargo_id:r.cargo_id,empresa_id:r.empresa_id,cha:r.cha||{}});

/* ---------- peças de gráfico ---------- */
const rowBar=(lb,v,max,col,rb,mark)=>`<div class="row"><div class="lb">${esc(lb)}</div><div class="trk"><i style="width:${Math.min(100,v/max*100)}%;background:${col}"></i>${mark!=null?`<em style="left:${Math.min(100,mark/max*100)}%" title="Exigido"></em>`:''}</div><div class="lv">${rb}</div></div>`;
function rowDumb(lb,a,b,f,max){const x=v=>v/max*100,l=Math.min(x(a),x(b)),w=Math.abs(x(a)-x(b)),d=b-a;
 return `<div class="row"><div class="lb">${esc(lb)}</div><div class="db"><u style="left:${l}%;width:${w}%;background:var(--${f})"></u><s style="left:${x(a)}%;background:var(--${f})"></s><s class="ex" style="left:${x(b)}%;border-color:var(--${f})"></s></div><div class="lv">${Math.abs(d)<.05?'igual':(d>0?'+':'')+d.toFixed(1)+' p.p.'}</div></div>`}
const rowDiv=(lb,a,b,f,lim,ca,cb)=>`<div class="row"><div class="lb">${esc(lb)}</div><div class="dv"><i class="neg" style="right:50%;width:${b/lim*50}%;background-color:var(--${f})"></i><i style="left:50%;width:${a/lim*50}%;background-color:var(--${f})"></i></div><div class="lv"><span class="mut">${Math.round(b)}%${cb!=null?` <small>(${cb})</small>`:''}</span> · ${Math.round(a)}%${ca!=null?` <small>(${ca})</small>`:''}</div></div>`;
// gráfico de forças e excessos: cabeçalho, barras com contagem de palavras e leitura da amostra
const forcas=(d,lim)=>{const c=d.cnt;const pl=n=>n+(n===1?' palavra':' palavras');
 const cab=`<div class="row dv-cab"><div class="lb"></div><div class="dv-tit"><span>← Melhoria</span><span>Fortes →</span></div><div class="lv small mut">melhoria · fortes</div></div>`;
 const linhas=d.ord.map(f=>rowDiv(FN[f],d.pp[f],d.np[f],f,lim,c?c.pf[f]:null,c?c.nf[f]:null)).join('');
 const nota=c?`<p class="small mut" style="margin-top:10px">Cada lado soma 100%. O número entre parênteses é a quantidade de palavras: ${pl(c.pos)} positivas e ${pl(c.neg)} ${c.neg===1?'negativa':'negativas'} marcadas na etapa 1.${c.neg<3?` <b>Poucas palavras negativas: o lado de melhoria tem pouco peso${c.neg?`, e ${c.neg===1?'uma única palavra já vira 100%':'cada uma vale '+Math.round(100/c.neg)+'%'}`:''}.</b>`:''}</p>`:'';
 return cab+linhas+nota};
const rowBul=(lb,v)=>`<div class="row"><div class="lb">${esc(lb)}</div><div class="bl"><u></u><i style="width:${v}%"></i></div><div class="lv"><span class="num">${v}</span> ${esc(lvI(v).toLowerCase())}</div></div>`;
const mini=p=>`<span class="mini" aria-hidden="true">${[...F].sort((x,y)=>p[y]-p[x]).map(f=>`<i style="flex-grow:${p[f]};background:var(--${f})"></i>`).join('')}</span>`;
const tagMatch=v=>`<span class="tag ${v>=65?'ok':v<50?'bad':''}">${v}% · ${faixaMatch(v).toLowerCase()}</span>`;

/* ---------- dados ---------- */
const db={
 empresas:()=>sb.from('empresas').select('*').order('nome'),
 empresa:id=>sb.from('empresas').select('*').eq('id',id).single(),
 cargos:eid=>sb.from('cargos').select('*').eq('empresa_id',eid).order('nome'),
 respostas:eid=>sb.from('respostas').select('*').eq('empresa_id',eid).order('criado_em',{ascending:false}),
 convites:eid=>sb.from('convites').select('*').eq('empresa_id',eid).order('criado_em',{ascending:false}),
};
const ok=async q=>{const {data,error}=await q;if(error)throw error;return data};

/* ---------- roteador ---------- */
async function rota(){
 const h=location.hash.slice(1)||'/';
 const p=h.split('/').filter(Boolean);
 if(p[0]==='t')return teste(p[1]);
 if(versaoNova&&sessionStorage.getItem('mc_rel')!==versaoNova){sessionStorage.setItem('mc_rel',versaoNova);location.reload();return}
 checaVersao();
 document.body.classList.remove('rsp','rsp-abre');
 if(!sessao){nav.innerHTML='';return login()}
 if(!admin){nav.innerHTML=`<button id="sair">Sair</button>`;nav.querySelector('#sair').onclick=sair;
  return tela(`<section class="band"><div class="wrap"><h1>Sem acesso</h1><p class="mut" style="margin-top:12px">Esta conta (${esc(sessao.user.email)}) entrou, mas não está na lista de administradores do Evolua.</p></div></section>`)}
 const atual=p[0]||'painel';
 nav.innerHTML=[['#/','Painel','painel'],['#/empresas','Empresas','empresas'],['#/usuarios','Usuários','usuarios']].map(([h,t,k])=>`<a class="btn${(k===atual||(k==='empresas'&&['e','r','pdi'].includes(atual)))?' pri':''}" href="${h}">${t}</a>`).join('')+`<button id="sair">Sair</button>`;nav.querySelector('#sair').onclick=sair;
 try{
  if(!p.length)return await painel();
  if(p[0]==='empresas')return await empresas();
  if(p[0]==='usuarios')return await usuarios();
  if(p[0]==='e'&&p[2]==='cargo')return await cargoEditor(p[1],p[3]);
  if(p[0]==='e')return await empresa(p[1],p[2]||'pessoas');
  if(p[0]==='r')return await relatorio(p[1]);
  if(p[0]==='pdi')return await pdi(p[1]);
  location.hash='#/';
 }catch(e){erro(e);tela(`<section class="band"><div class="wrap"><h1>Algo falhou</h1><p class="mut">${esc(e.message||e)}</p><a class="btn" href="#/">Voltar</a></div></section>`)}
}
window.addEventListener('hashchange',rota);
/* ---------- versão nova publicada: o painel recarrega sozinho na próxima navegação ---------- */
const meuJs=([...document.scripts].map(x=>x.src).find(x=>/\/assets\/index-/.test(x))||'');
let versaoNova=false,ultimaChecagem=0;
async function checaVersao(){
 if(!meuJs||versaoNova||Date.now()-ultimaChecagem<60000)return;ultimaChecagem=Date.now();
 try{const t=await(await fetch(location.pathname+'?v='+Date.now(),{cache:'no-store'})).text();
  const m=t.match(/\/assets\/index-[^"']+\.js/);if(m&&!meuJs.endsWith(m[0])){
   // só tenta uma vez por versão, para nunca entrar em ciclo de recarga
   if(sessionStorage.getItem('mc_rel')===m[0])return;versaoNova=m[0];
   // fora do teste e do PDI (onde há edição em andamento), atualiza na hora
   if(!/^#\/(t|pdi)\//.test(location.hash)){sessionStorage.setItem('mc_rel',m[0]);location.reload()}}}catch(_){}}
{const v=document.getElementById('versao');if(v)v.textContent='Versão de '+(typeof __BUILD__!=='undefined'?__BUILD__:'desenvolvimento')}
setInterval(checaVersao,5*60000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checaVersao()});
async function sair(){await sb.auth.signOut();sessao=null;admin=false;location.hash='#/';rota()}

/* ---------- login ---------- */
function login(){
 tela(`<section class="band"><div class="wrap" style="max-width:520px"><h1>Entrar</h1>
  <p class="mut" style="margin:10px 0 18px">Área do consultor. Quem responde o teste não precisa entrar: usa o link recebido.</p>
  <form class="form" id="fm" method="post" action="#/"><label class="f">E-mail<input id="em" name="username" type="email" autocomplete="username" autocapitalize="off" spellcheck="false" required value="${esc(localStorage.getItem('mc_email')||'')}"></label>
  <label class="f">Senha<input id="pw" name="password" type="password" autocomplete="current-password"></label>
  <label class="small mut" style="display:flex;gap:8px;align-items:center;margin-top:-4px"><input type="checkbox" id="ver" style="width:auto"> Mostrar senha</label>
  <div class="acts"><button class="pri" type="submit">Entrar</button><button type="button" id="mag">Receber link por e-mail</button></div>
  <p id="msg" class="small mut" role="status"></p></form></div></section>`);
 const msg=t=>$('#msg').textContent=t;
 $('#fm').onsubmit=async e=>{e.preventDefault();msg('Entrando.');
  const {error}=await sb.auth.signInWithPassword({email:$('#em').value.trim(),password:$('#pw').value});
  if(error)return msg('E-mail ou senha não conferem. Marque “Mostrar senha” para conferir o que digitou. Se esqueceu, entre por “Receber link por e-mail” e defina outra em Usuários → Minha senha.');
  localStorage.setItem('mc_email',$('#em').value.trim());
  // pede ao navegador para gravar a senha (Chrome/Edge); Safari e Firefox oferecem sozinhos pelo formulário
  try{if(window.PasswordCredential)await navigator.credentials.store(new PasswordCredential({id:$('#em').value.trim(),password:$('#pw').value,name:$('#em').value.trim()}))}catch(_){}};
 $('#ver').onchange=e=>$('#pw').type=e.target.checked?'text':'password';
 if($('#em').value)$('#pw').focus();
 $('#mag').onclick=async()=>{const email=$('#em').value.trim();if(!email)return msg('Digite o e-mail primeiro.');
  const {error}=await sb.auth.signInWithOtp({email,options:{shouldCreateUser:false,emailRedirectTo:location.origin+location.pathname}});
  msg(!error?'Link enviado. Abra o e-mail neste mesmo navegador.'
   :/signups? not allowed/i.test(error.message)?'Este e-mail não tem acesso cadastrado. Confira se foi digitado corretamente.'
   :/rate limit|security purposes/i.test(error.message)?'Muitos pedidos seguidos. Aguarde alguns minutos e tente de novo.'
   :'Não consegui enviar: '+error.message)};
}

/* ---------- empresas ---------- */
async function empresas(){
 const [es,rs]=await Promise.all([ok(db.empresas()),ok(sb.from('respostas').select('empresa_id'))]);
 const n={};rs.forEach(r=>n[r.empresa_id]=(n[r.empresa_id]||0)+1);
 tela(`<section class="band"><div class="wrap"><h1>Empresas</h1>
  <p class="mut" style="margin:10px 0 20px">${es.length} ${es.length===1?'empresa cadastrada':'empresas cadastradas'}.</p>
  <div class="lista" style="max-width:860px">${es.map(e=>`<div class="card"><div><b>${esc(e.nome)}</b><div class="small mut">${n[e.id]||0} ${(n[e.id]||0)===1?'avaliação':'avaliações'}${e.observacao?' · '+esc(e.observacao):''}</div></div><a class="btn" href="#/e/${e.id}">Abrir</a></div>`).join('')||'<p class="mut">Nenhuma empresa ainda.</p>'}</div>
  <h2 style="margin-top:32px">Nova empresa</h2>
  <form class="form" id="fm"><label class="f">Nome<input id="nm" required></label><label class="f">Observação <span class="mut small">(opcional)</span><input id="ob"></label><div><button class="pri">Cadastrar</button></div></form>
 </div></section>`);
 $('#fm').onsubmit=async e=>{e.preventDefault();try{const d=await ok(sb.from('empresas').insert({nome:$('#nm').value.trim(),observacao:$('#ob').value.trim()}).select().single());location.hash='#/e/'+d.id+'/cargos'}catch(x){erro(x)}};
}

async function empresa(id,aba){
 const [e,cargos,resps,convs,todas]=await Promise.all([ok(db.empresa(id)),ok(db.cargos(id)),ok(db.respostas(id)),ok(db.convites(id)),ok(db.empresas())]);
 const C=Object.fromEntries(cargos.map(c=>[c.id,c]));
 const pend=convs.filter(v=>v.email&&!v.respondido_em).length;
 const abas=[['pessoas','Pessoas ('+resps.length+')'],['cargos','Cargos ('+cargos.length+')'],['convites','Convites'+(pend?' ('+pend+' pendentes)':'')],['adequacao','Adequação'],['time','Painel do time'],['config','Empresa']];
 if(aba==='links')aba='convites';
 const topo=`<section class="band" style="padding-bottom:0"><div class="wrap"><div style="display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end;justify-content:space-between"><div><p class="small mut" style="margin:0 0 6px"><a href="#/empresas">Empresas</a></p><h1>${esc(e.nome)}</h1></div>${todas.length>1?`<label class="f small" style="font-size:13px">Trocar de empresa<select id="trocaE" style="min-width:14em">${todas.map(x=>`<option value="${x.id}" ${x.id===id?'selected':''}>${esc(x.nome)}</option>`).join('')}</select></label>`:''}</div>
  <nav class="tabs">${abas.map(([k,t])=>`<a href="#/e/${id}/${k}"${k===aba?' aria-current="page"':''}>${t}</a>`).join('')}</nav></div></section>`;
 let corpo='';
 if(aba==='pessoas'){
  const rows=resps.map(r=>{const R=fromDB(r),d=derive(R,cargos),c=C[r.cargo_id],m=c?matchCargo(d,c):null;
   return `<tr class="linha-link" data-href="#/r/${r.id}"><td><a class="nome-link" href="#/r/${r.id}"><b>${esc(r.nome)}</b></a><div class="small mut">${esc(r.cargo_texto||'')}</div></td><td>${c?esc(c.nome):'<span class="mut">sem cargo</span>'}</td><td>${mini(d.p)} <span class="small">${FN[d.ord[0]]}</span></td><td>${m?tagMatch(m.total):'<span class="mut small">—</span>'}</td><td class="n">${fmtD(r.data)}</td><td class="n"><a class="btn" href="#/r/${r.id}">Relatório</a> <a class="btn" href="#/pdi/${r.id}">PDI</a></td></tr>`}).join('');
  corpo=`<div class="tw">${resps.length?`<table class="t"><thead><tr><th>Pessoa</th><th>Cargo avaliado</th><th>Perfil</th><th>Match</th><th>Data</th><th></th></tr></thead><tbody>${rows}</tbody></table>`:'<p class="mut">Ninguém respondeu ainda. Convide pessoas na aba “Convites”.</p>'}</div>
  <h2 style="margin-top:32px">Importar respostas antigas</h2>
  <p class="small mut" style="max-width:74ch">Cole códigos <code>MC1-</code> do Mapa antigo (um por linha), ou uma lista com percentuais no formato <code>[{"name":"Fulano","role":"Vendas","date":"2026-12-10","pct":{"E":25,"I":30,"P":25,"A":20}}]</code>.</p>
  <textarea id="imp" rows="3" style="max-width:70ch;font:14px/1.4 ui-monospace,monospace"></textarea>
  <div class="acts" style="margin-top:10px"><select id="impCargo" style="max-width:22em"><option value="">Sem cargo</option>${cargos.map(c=>`<option value="${c.id}">${esc(c.nome)}</option>`).join('')}</select><button class="pri" id="bImp">Importar</button></div>`;
 }
 if(aba==='cargos'){
  corpo=`<div class="lista" style="max-width:900px">${cargos.map(c=>{const n=(c.competencias||[]).length;return `<div class="card"><div><b>${esc(c.nome)}</b><div class="small mut">${n} ${n===1?'competência':'competências'} · perfil ideal ${F.map(f=>FN[f].slice(0,3)+' '+Math.round(c[f.toLowerCase()])+'%').join(', ')}</div></div><div class="acts">${mini({E:+c.e,I:+c.i,P:+c.p,A:+c.a})}<a class="btn" href="#/e/${id}/cargo/${c.id}">Editar</a></div></div>`}).join('')||'<p class="mut">Nenhum cargo ainda.</p>'}</div>
   <div style="margin-top:18px"><a class="btn pri" href="#/e/${id}/cargo/novo">Novo cargo</a></div>`;
 }
 if(aba==='convites'){
  const pess=convs.filter(v=>v.email||v.nome), gerais=convs.filter(v=>!v.email&&!v.nome);
  const R=Object.fromEntries(resps.filter(r=>r.convite_id).map(r=>[r.convite_id,r]));
  const status=v=>v.respondido_em?`<span class="tag ok">Respondido ${fmtD(v.respondido_em)}</span>`:v.enviado_em?`<span class="tag">Enviado ${fmtD(v.enviado_em)}</span>`:'<span class="tag bad">Não enviado</span>';
  corpo=`<h2>Convidar pessoas</h2>
  <p class="mut small" style="max-width:76ch">Uma pessoa por linha, com nome e e-mail separados por vírgula ou ponto e vírgula. Cada uma recebe um link próprio, que vale para uma resposta, e o status aparece aqui sozinho quando ela responder.</p>
  <textarea id="cvLista" rows="4" style="max-width:70ch" placeholder="Maria Souza, maria@empresa.com&#10;João Lima; joao@empresa.com"></textarea>
  <div class="acts" style="margin-top:10px"><select id="cvCargo" style="max-width:24em"><option value="">Sem cargo</option>${cargos.map(c=>`<option value="${c.id}">${esc(c.nome)}</option>`).join('')}</select><button class="pri" id="bCv">Criar convites</button></div>
  <h2 style="margin-top:30px">Convites enviados</h2>
  ${pess.length?`<div class="tw"><table class="t"><thead><tr><th>Pessoa</th><th>Cargo</th><th>Status</th><th></th></tr></thead><tbody>${pess.map(v=>`<tr><td><b>${esc(v.nome)}</b><div class="small mut">${esc(v.email)}</div></td><td>${v.cargo_id&&C[v.cargo_id]?esc(C[v.cargo_id].nome):'<span class="mut">sem cargo</span>'}</td><td>${status(v)}</td>
   <td class="n">${R[v.id]?`<a class="btn" href="#/r/${R[v.id].id}">Relatório</a>`:`<button data-mail="${v.id}">Enviar e-mail</button> <button data-zap="${v.id}">WhatsApp</button> <button data-copy="${esc(v.token)}">Copiar link</button>`} <button class="danger" data-delcv="${v.id}" aria-label="Excluir convite de ${esc(v.nome)}">Excluir</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="mut">Nenhum convite pessoal ainda.</p>'}
  <h2 style="margin-top:34px">Links gerais</h2>
  <p class="mut small" style="max-width:74ch">Um link só para várias pessoas, por exemplo num grupo. Cada pessoa digita o próprio nome. Fica ativo até você desativar.</p>
  <div class="tw"><table class="t"><thead><tr><th>Cargo</th><th>Link</th><th>Respostas</th><th></th></tr></thead><tbody>${gerais.map(v=>`<tr><td>${v.cargo_id&&C[v.cargo_id]?esc(C[v.cargo_id].nome):'Geral, sem cargo'}${v.ativo?'':' <span class="tag bad">desativado</span>'}</td><td class="small" style="word-break:break-all">${esc(linkTeste(v.token))}</td><td class="n">${resps.filter(r=>r.convite_id===v.id).length}</td><td class="n"><button data-copy="${esc(v.token)}">Copiar</button> <button data-tog="${v.id}" data-on="${v.ativo}">${v.ativo?'Desativar':'Reativar'}</button></td></tr>`).join('')}</tbody></table></div>
  ${gerais.length?'':'<p class="mut">Nenhum link geral ainda.</p>'}
  <div class="acts" style="margin-top:12px"><select id="lc" style="max-width:24em"><option value="">Geral, sem cargo</option>${cargos.map(c=>`<option value="${c.id}">${esc(c.nome)}</option>`).join('')}</select><button id="bLink">Criar link geral</button></div>`;
 }
 if(aba==='adequacao')corpo=adequacao(resps.map(fromDB),cargos);
 if(false){
  corpo=`<p class="mut" style="max-width:74ch">Cada link leva a pessoa direto ao teste desta empresa. Se o link for de um cargo, a resposta já entra marcada para ele e o match sai automático. Quem responde não vê o resultado.</p>
  <div class="tw"><table class="t"><thead><tr><th>Cargo</th><th>Link</th><th>Respostas</th><th></th></tr></thead><tbody>${convs.map(v=>`<tr><td>${v.cargo_id&&C[v.cargo_id]?esc(C[v.cargo_id].nome):'Geral, sem cargo'}${v.ativo?'':' <span class="tag bad">desativado</span>'}</td><td class="small" style="word-break:break-all">${esc(linkTeste(v.token))}</td><td class="n">${resps.filter(r=>r.convite_id===v.id).length}</td><td class="n"><button data-copy="${esc(v.token)}">Copiar</button> <button data-tog="${v.id}" data-on="${v.ativo}">${v.ativo?'Desativar':'Reativar'}</button></td></tr>`).join('')}</tbody></table></div>
  ${convs.length?'':'<p class="mut">Nenhum link ainda.</p>'}
  <h2 style="margin-top:28px">Criar link</h2><div class="acts"><select id="lc" style="max-width:24em"><option value="">Geral, sem cargo</option>${cargos.map(c=>`<option value="${c.id}">${esc(c.nome)}</option>`).join('')}</select><button class="pri" id="bLink">Criar link</button></div>`;
 }
 if(aba==='time')corpo=painelTime(resps.map(fromDB),cargos);
 if(aba==='config'){
  corpo=`<form class="form" id="fe"><label class="f">Nome<input id="nm" value="${esc(e.nome)}" required></label><label class="f">Observação<input id="ob" value="${esc(e.observacao)}"></label><div><button class="pri">Salvar</button></div></form>
  <h2 style="margin-top:34px">Excluir empresa</h2><p class="small mut">Apaga a empresa com todos os cargos, links, relatórios e PDIs. Não tem volta.</p><button class="danger" id="bDelE">Excluir ${esc(e.nome)}</button>`;
 }
 tela(topo+`<section class="band"><div class="wrap">${corpo}</div></section>`);
 if($('#trocaE'))$('#trocaE').onchange=ev=>{location.hash='#/e/'+ev.target.value+'/'+aba};

 $$('td.adq').forEach(td=>{td.onclick=()=>lacunas(td.dataset.r,td.dataset.c);td.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();lacunas(td.dataset.r,td.dataset.c)}}});
 $$('tr.linha-link').forEach(tr=>tr.onclick=ev=>{if(ev.target.closest('a,button,input,select'))return;location.hash=tr.dataset.href});
 if(aba==='pessoas'&&$('#bImp'))$('#bImp').onclick=async()=>{
  const linhas=$('#imp').value.split(/[\r\n]+/).map(s=>s.trim()).filter(Boolean);const novos=[];let ruins=0;
  for(const t of linhas){
   if(t.startsWith('MC1-')){const r=decodifica(t);r?novos.push({nome:r.name,cargo_texto:r.role,data:r.date,secs:r.secs,nat:r.nat,adp:r.adp}):ruins++}
   else if(t.startsWith('[')||t.startsWith('{')){try{for(const x of [].concat(JSON.parse(t)))x&&x.name&&x.pct?novos.push({nome:String(x.name),cargo_texto:String(x.role||''),data:x.date||today(),pct:x.pct}):ruins++}catch(e){ruins++}}
   else ruins++}
  if(!novos.length)return toast('Nada reconhecido para importar.');
  const cid=$('#impCargo').value||null;
  try{await ok(sb.from('respostas').insert(novos.map(n=>({...n,empresa_id:id,cargo_id:cid}))));toast(novos.length+' importada(s)'+(ruins?', '+ruins+' linha(s) ignorada(s)':''));rota()}catch(x){erro(x)}};
 if(aba==='convites'){
  const porId=Object.fromEntries(convs.map(v=>[v.id,v]));
  const texto=v=>`Olá, ${v.nome.split(' ')[0]}!\n\nVocê foi convidado(a) pela ${e.nome} para responder a avaliação comportamental do Evolua. São duas etapas de marcar palavras, de 3 a 5 minutos no total. Não existe resposta certa.\n\nResponda por este link:\n${linkTeste(v.token)}\n\nObrigado!`;
  const marca=async id=>{await sb.from('convites').update({enviado_em:new Date().toISOString()}).eq('id',id)};
  $$('[data-mail]').forEach(b=>b.onclick=async()=>{const v=porId[b.dataset.mail];location.href=`mailto:${encodeURIComponent(v.email)}?subject=${encodeURIComponent('Avaliação comportamental Evolua · '+e.nome)}&body=${encodeURIComponent(texto(v))}`;await marca(v.id);setTimeout(rota,800)});
  $$('[data-zap]').forEach(b=>b.onclick=async()=>{const v=porId[b.dataset.zap];window.open('https://wa.me/?text='+encodeURIComponent(texto(v)),'_blank');await marca(v.id);setTimeout(rota,800)});
  $$('[data-delcv]').forEach(b=>b.onclick=async()=>{if(!confirm('Excluir este convite? O link dele deixa de funcionar.'))return;try{await ok(sb.from('convites').delete().eq('id',b.dataset.delcv));rota()}catch(x){erro(x)}});
  $('#bCv').onclick=async()=>{
   const linhas=$('#cvLista').value.split(/[\r\n]+/).map(s=>s.trim()).filter(Boolean);const novos=[],ruins=[];
   for(const l of linhas){const em=(l.match(/[^\s,;<>]+@[^\s,;<>]+\.[^\s,;<>]+/)||[])[0];const nm=l.replace(em||'','').replace(/[,;<>]/g,' ').trim();
    em&&nm?novos.push({empresa_id:id,cargo_id:$('#cvCargo').value||null,nome:nm.slice(0,120),email:em.toLowerCase()}):ruins.push(l)}
   if(!novos.length)return toast('Escreva uma pessoa por linha: nome e e-mail.');
   try{await ok(sb.from('convites').insert(novos));toast(novos.length+' convite(s) criado(s)'+(ruins.length?', '+ruins.length+' linha(s) sem nome ou e-mail':'')+'. Agora clique em Enviar e-mail em cada um.');rota()}catch(x){erro(x)}};
  $$('[data-copy]').forEach(b=>b.onclick=()=>navigator.clipboard.writeText(linkTeste(b.dataset.copy)).then(()=>toast('Link copiado.')));
  $$('[data-tog]').forEach(b=>b.onclick=async()=>{try{await ok(sb.from('convites').update({ativo:b.dataset.on!=='true'}).eq('id',b.dataset.tog));rota()}catch(x){erro(x)}});
  $('#bLink').onclick=async()=>{try{const v=await ok(sb.from('convites').insert({empresa_id:id,cargo_id:$('#lc').value||null}).select().single());await navigator.clipboard.writeText(linkTeste(v.token)).catch(()=>{});toast('Link geral criado e copiado.');rota()}catch(x){erro(x)}};
 }
 if(aba==='config'){
  $('#fe').onsubmit=async ev=>{ev.preventDefault();try{await ok(sb.from('empresas').update({nome:$('#nm').value.trim(),observacao:$('#ob').value.trim()}).eq('id',id));toast('Salvo.');rota()}catch(x){erro(x)}};
  $('#bDelE').onclick=async()=>{if(prompt(`Para excluir, digite o nome da empresa: ${e.nome}`)!==e.nome)return toast('Nome não confere, nada foi excluído.');
   try{await ok(sb.from('empresas').delete().eq('id',id));toast('Empresa excluída.');location.hash='#/'}catch(x){erro(x)}};
 }
}

/* ---------- editor de cargo ---------- */
async function cargoEditor(eid,cid){
 const [e,resps]=await Promise.all([ok(db.empresa(eid)),ok(db.respostas(eid))]);
 const c=cid==='novo'?{nome:'',descricao:'',e:25,i:25,p:25,a:25,competencias:[],conhecimentos:[],habilidades:[]}:await ok(sb.from('cargos').select('*').eq('id',cid).single());
 const sel=Object.fromEntries((c.competencias||[]).map(x=>[x.tipo+':'+x.nome,x]));
 const grupos=[...new Set(CATALOGO.map(x=>x.grupo))];
 tela(`<section class="band"><div class="wrap" style="max-width:980px"><p class="small mut" style="margin:0 0 6px"><a href="#/e/${eid}/cargos">${esc(e.nome)} · Cargos</a></p>
  <h1>${cid==='novo'?'Novo cargo':esc(c.nome)}</h1>
  <form id="fc" style="display:grid;gap:26px;margin-top:22px">
   <div class="form" style="max-width:none;grid-template-columns:1fr 1fr"><label class="f">Nome do cargo<input id="nm" value="${esc(c.nome)}" required></label><label class="f">Descrição (opcional)<input id="ds" value="${esc(c.descricao)}"></label></div>
   <div><h2>Competências e habilidades exigidas</h2>
    <p class="small mut" style="max-width:76ch">Marque o que o cargo exige, o nível e a importância. Essencial pesa o dobro no match. O match final combina 60% do atendimento às competências e 40% da proximidade com o perfil comportamental ideal.</p>
    ${grupos.map(g=>`<h3 style="margin:18px 0 6px">${g}</h3><div class="tw"><table class="t"><thead><tr><th style="width:2.5em"></th><th>Item</th><th style="width:13em">Nível exigido</th><th style="width:12em">Importância</th></tr></thead><tbody>
     ${CATALOGO.filter(x=>x.grupo===g).map(x=>{const k=x.tipo+':'+x.nome,s=sel[k];return `<tr data-k="${esc(k)}"><td><input type="checkbox" aria-label="${esc(x.nome)}" ${s?'checked':''}></td><td><b>${esc(x.nome)}</b>${x.ds?`<div class="small mut">${esc(x.ds)}</div>`:''}</td>
      <td><select class="nv">${Object.entries(NIVEIS).map(([n,[t]])=>`<option value="${n}" ${(s?.nivel||2)==n?'selected':''}>${t}</option>`).join('')}</select></td>
      <td><select class="ps">${Object.entries(PESOS).map(([n,t])=>`<option value="${n}" ${(s?.peso||1)==n?'selected':''}>${t}</option>`).join('')}</select></td></tr>`}).join('')}</tbody></table></div>`).join('')}
   </div>
   <div><h2>Conhecimentos e habilidades técnicas</h2>
    <p class="small mut" style="max-width:76ch">No modelo CHA, o teste mede as <b>Atitudes</b>. Conhecimentos (formação, cursos, domínio de temas) e Habilidades técnicas (o que a pessoa sabe fazer na prática) você avalia na entrevista e registra no relatório de cada pessoa. Um item por linha; comece com <b>*</b> para marcar como essencial.</p>
    <div class="form" style="max-width:none;grid-template-columns:1fr 1fr;margin-top:10px">
     <label class="f">Conhecimentos<textarea id="chC" rows="5" placeholder="* Legislação trabalhista&#10;Excel intermediário&#10;Gestão de estoque">${esc(listaTexto(c.conhecimentos))}</textarea></label>
     <label class="f">Habilidades técnicas<textarea id="chH" rows="5" placeholder="* Negociação com fornecedores&#10;Montagem de escala&#10;Uso do sistema de PDV">${esc(listaTexto(c.habilidades))}</textarea></label></div>
   </div>
   <div><h2>Perfil comportamental ideal</h2>
    <p class="small mut" style="max-width:76ch">Distribuição esperada entre os quatro fatores. A soma é ajustada para 100% ao salvar.</p>
    <div class="disc4">${F.map(f=>`<label><span><b class="legend" style="display:inline"><b class="sq" style="background:var(--${f})"></b></b>${FN[f]}</span><input type="number" min="0" max="100" step="1" id="d${f}" value="${Math.round(c[f.toLowerCase()])}"></label>`).join('')}</div>
    <p class="small" id="soma" style="margin-top:8px"></p>
    <div class="acts" style="margin-top:6px"><button type="button" id="sug">Sugerir pelas competências marcadas</button></div>
    ${resps.length?`<details style="margin-top:14px"><summary style="cursor:pointer;font-weight:600">Calcular pela média de pessoas que vão bem no cargo</summary>
     <div class="lista" style="margin-top:10px">${resps.map(r=>`<label class="card" style="justify-content:flex-start;gap:10px"><input type="checkbox" class="rp" value="${r.id}"> ${esc(r.nome)} <span class="small mut">${esc(r.cargo_texto||'')}</span></label>`).join('')}</div>
     <button type="button" id="med" style="margin-top:10px">Usar a média das marcadas</button></details>`:''}
   </div>
   <div class="acts"><button class="pri" type="submit">Salvar cargo</button><a class="btn" href="#/e/${eid}/cargos">Cancelar</a>${cid!=='novo'?'<button type="button" class="danger" id="del">Excluir cargo</button>':''}</div>
  </form></div></section>`);
 const lerReqs=()=>$$('tr[data-k]').filter(tr=>tr.querySelector('input').checked).map(tr=>{const [tipo,...n]=tr.dataset.k.split(':');return{tipo,nome:n.join(':'),nivel:+tr.querySelector('.nv').value,peso:+tr.querySelector('.ps').value}});
 const pôr=p=>{F.forEach(f=>$('#d'+f).value=Math.round(p[f]));soma()};
 const soma=()=>{const s=F.reduce((a,f)=>a+(+$('#d'+f).value||0),0);$('#soma').textContent='Soma atual: '+s+'%'+(s===100?'':' (será ajustada para 100%)')};
 F.forEach(f=>$('#d'+f).oninput=soma);soma();
 $('#sug').onclick=()=>{const p=perfilSugerido(lerReqs());p?pôr(p):toast('Marque ao menos uma competência.')};
 if($('#med'))$('#med').onclick=()=>{const ids=$$('.rp:checked').map(x=>x.value);if(!ids.length)return toast('Marque ao menos uma pessoa.');
  const ps=resps.filter(r=>ids.includes(r.id)).map(r=>percentuais(fromDB(r)));const m={};F.forEach(f=>m[f]=ps.reduce((s,p)=>s+p[f],0)/ps.length);pôr(m)};
 $('#fc').onsubmit=async ev=>{ev.preventDefault();
  const v={};F.forEach(f=>v[f]=Math.max(0,+$('#d'+f).value||0));const s=F.reduce((a,f)=>a+v[f],0)||1;
  const row={empresa_id:eid,nome:$('#nm').value.trim(),descricao:$('#ds').value.trim(),competencias:lerReqs(),conhecimentos:lerLista($('#chC').value),habilidades:lerLista($('#chH').value)};F.forEach(f=>row[f.toLowerCase()]=Math.round(v[f]/s*1000)/10);
  try{cid==='novo'?await ok(sb.from('cargos').insert(row)):await ok(sb.from('cargos').update(row).eq('id',cid));toast('Cargo salvo.');location.hash='#/e/'+eid+'/cargos'}catch(x){erro(x)}};
 if($('#del'))$('#del').onclick=async()=>{if(!confirm('Excluir o cargo '+c.nome+'? As avaliações ficam, só perdem a ligação com o cargo.'))return;
  try{await ok(sb.from('cargos').delete().eq('id',cid));toast('Cargo excluído.');location.hash='#/e/'+eid+'/cargos'}catch(x){erro(x)}};
}

/* ---------- adequação: pessoas x cargos ---------- */
let adeqDados=null;
// painel de lacunas: o que a pessoa precisa desenvolver para um cargo específico
const TRAZ={E:'iniciativa, decisão e senso de urgência',I:'comunicação, influência e relacionamento',P:'paciência, constância e escuta',A:'organização, rigor e atenção a detalhes'};
function lacunas(rid,cid){
 if(!adeqDados)return;const r=adeqDados.rs.find(x=>x.id===rid),c=adeqDados.cargos.find(x=>x.id===cid);if(!r||!c)return;
 const d=derive(r,adeqDados.cargos),m=matchCargo(d,c),alvo=alvoCargo(c),nome=r.name.split(' ')[0];
 const perfil=F.map(f=>({f,v:d.p[f],a:alvo[f],dif:alvo[f]-d.p[f]})).filter(x=>Math.abs(x.dif)>=4).sort((x,y)=>Math.abs(y.dif)-Math.abs(x.dif));
 const falta=m.itens.filter(x=>!x.ok).sort((a,b)=>(b.peso-a.peso)||(b.gap-a.gap)),atende=m.itens.filter(x=>x.ok);
 const av=(r.cha||{})[c.id]||{},cha=itensCHA(c).length?avaliaCHA(c,av,m):null;
 const chaBaixo=cha?cha.its.filter(x=>x.nv===1||x.nv===2).sort((a,b)=>(b.peso-a.peso)||(a.nv-b.nv)):[];
 const dlg=document.createElement('dialog');dlg.className='lac';
 dlg.innerHTML=`<form method="dialog"><button class="lac-x" aria-label="Fechar">✕</button></form>
  <p class="small mut" style="margin:0">${esc(r.name)} · ${esc(c.nome)}</p>
  <h2 style="margin:4px 0 2px">${m.total}% <span class="mut" style="font-size:.6em;font-weight:500">${faixaMatch(m.total)}</span></h2>
  ${rowBar('Perfil comportamental',m.disc,100,'var(--A)',m.disc+'%')}${m.comp!==null?rowBar('Competências',m.comp,100,'var(--A)',m.comp+'%'):''}
  <h3>Competências a desenvolver</h3>
  ${!m.itens.length?'<p class="small mut">Este cargo ainda não tem competências cadastradas.</p>':falta.length?`<ul class="lac-l">${falta.map(x=>`<li><b>${esc(x.nome)}</b>${x.peso===2?' <span class="tag">essencial</span>':''}<div class="small mut">Hoje ${x.v}, o cargo pede ${NIVEIS[x.nivel||2][0].toLowerCase()} (${x.alvo}): faltam ${x.gap} pontos.</div>${(ACOES[x.nome]||[]).slice(0,2).map(a=>`<div class="small">→ ${esc(a)}</div>`).join('')}</li>`).join('')}</ul>`:'<p class="small">Atende todas as competências exigidas.</p>'}
  ${atende.length?`<p class="small mut">Já atende: ${atende.map(x=>esc(x.nome)).join(', ')}.</p>`:''}
  <h3>Ajuste de perfil</h3>
  ${perfil.length?`<ul class="lac-l">${perfil.map(x=>`<li><b>${x.dif>0?'Mais':'Menos'} ${FN[x.f]}</b> <span class="small mut">(${x.v.toFixed(0)}%, o cargo pede ${x.a}%)</span><div class="small">${x.dif>0?`O cargo pede mais ${TRAZ[x.f]} do que é natural para ${esc(nome)}. Vai exigir esforço consciente e acompanhamento.`:`${esc(nome)} tem mais ${FN[x.f]} do que o cargo pede. Atenção a: ${esc(low(T[x.f].a[0]))}.`}</div></li>`).join('')}</ul>`:'<p class="small">O perfil está próximo do ideal do cargo, sem diferença relevante em nenhum fator.</p>'}
  ${cha?`<h3>Conhecimentos e habilidades</h3>${chaBaixo.length?`<ul class="lac-l">${chaBaixo.map(x=>`<li><b>${esc(x.nome)}</b>${x.peso===2?' <span class="tag">essencial</span>':''} <span class="small mut">· ${AVAL[x.nv].toLowerCase()}</span></li>`).join('')}</ul>`:''}${cha.pendentes?`<p class="small mut">${cha.pendentes} de ${cha.its.length} ${cha.its.length===1?'item ainda não avaliado':'itens ainda não avaliados'}. Avalie na entrevista, pelo relatório.</p>`:chaBaixo.length?'':'<p class="small">Atende os conhecimentos e habilidades avaliados.</p>'}`:''}
  <div class="acts" style="margin-top:18px"><button class="pri" data-ir="pdi">Montar PDI para este cargo</button><button data-ir="rel">Abrir relatório com este cargo</button></div>`;
 document.body.append(dlg);dlg.showModal();
 dlg.onclose=()=>dlg.remove();
 dlg.onclick=ev=>{if(ev.target===dlg)dlg.close()};
 dlg.querySelectorAll('[data-ir]').forEach(b=>b.onclick=()=>{ui.cargoSel={...(ui.cargoSel||{}),[rid]:cid};ui.pdiCargo={...(ui.pdiCargo||{}),[rid]:cid};dlg.close();location.hash=b.dataset.ir==='pdi'?'#/pdi/'+rid:'#/r/'+rid});
}
function adequacao(rs,cargos){
 if(!cargos.length)return '<p class="mut">Cadastre cargos na aba “Cargos” para ver a adequação.</p>';
 if(!rs.length)return '<p class="mut">A adequação aparece quando houver avaliações.</p>';
 const M=rs.map(r=>{const d=derive(r,cargos);return{r,d,m:cargos.map(c=>matchCargo(d,c))}});
 adeqDados={rs,cargos};
 const cor=v=>v>=80?'var(--ok)':v>=65?'color-mix(in srgb,var(--ok) 55%,var(--bg))':v>=50?'var(--band)':'color-mix(in srgb,var(--bad) 35%,var(--bg))';
 const txt=v=>v>=80?'#fff':'inherit';
 return `<p class="mut" style="max-width:78ch">Cada célula é o match da pessoa com o cargo: 60% competências exigidas e 40% perfil comportamental ideal. O contorno marca o melhor cargo de cada pessoa e o cargo em que ela foi avaliada aparece com •. <b>Clique numa célula</b> para ver o que a pessoa precisa desenvolver para aquele cargo.</p>
 <div class="legend" style="margin:12px 0"><span><b class="sq" style="background:var(--ok)"></b>80% ou mais</span><span><b class="sq" style="background:color-mix(in srgb,var(--ok) 55%,var(--bg))"></b>65 a 79%</span><span><b class="sq" style="background:var(--band)"></b>50 a 64%</span><span><b class="sq" style="background:color-mix(in srgb,var(--bad) 35%,var(--bg))"></b>abaixo de 50%</span></div>
 <div class="tw"><table class="t"><thead><tr><th>Pessoa</th>${cargos.map(c=>`<th style="text-align:center;min-width:7em">${esc(c.nome)}</th>`).join('')}<th>Melhor cargo</th></tr></thead><tbody>
 ${M.map(({r,d,m})=>{const mx=Math.max(...m.map(x=>x.total));const bi=m.findIndex(x=>x.total===mx);
  return `<tr><td><a href="#/r/${r.id}"><b>${esc(r.name)}</b></a><div class="small mut">${FN[d.ord[0]]} · ${FN[d.ord[1]]}</div></td>${m.map((x,i)=>`<td class="adq" role="button" tabindex="0" data-r="${esc(r.id)}" data-c="${esc(cargos[i].id)}" title="Ver o que ${esc(r.name.split(' ')[0])} precisa desenvolver para ${esc(cargos[i].nome)}" style="text-align:center;background:${cor(x.total)};color:${txt(x.total)};${i===bi?'outline:2px solid var(--ink);outline-offset:-2px;':''}font-variant-numeric:tabular-nums">${x.total}%${cargos[i].id===r.cargo_id?' •':''}${x.faltaEssencial?`<div class="small" style="opacity:.8">${x.faltaEssencial} essencial abaixo</div>`:''}</td>`).join('')}<td><b>${esc(cargos[bi].nome)}</b></td></tr>`}).join('')}
 </tbody></table></div>
 <h2 style="margin-top:32px">Melhores pessoas por cargo</h2>
 <div class="cards">${cargos.map((c,i)=>{const top=M.map(x=>[x.r,x.m[i].total]).sort((a,b)=>b[1]-a[1]).slice(0,3);
  return `<div class="card"><h3>${esc(c.nome)}</h3>${top.map(([r,v],k)=>`<div class="row" style="--lb:8em;--rb:3.4em;padding:3px 0"><div class="lb small">${k+1}. <a href="#/r/${r.id}">${esc(r.name)}</a></div><div class="trk"><i style="width:${v}%;background:var(--A)"></i></div><div class="lv">${v}%</div></div>`).join('')}</div>`}).join('')}</div>`;
}

/* ---------- painel inicial ---------- */
async function painel(){
 const [es,cs,rs,vs]=await Promise.all([ok(db.empresas()),ok(sb.from('cargos').select('*')),ok(sb.from('respostas').select('*').order('criado_em',{ascending:false})),ok(sb.from('convites').select('*'))]);
 const E=Object.fromEntries(es.map(e=>[e.id,e]));
 const pend=vs.filter(v=>(v.email||v.nome)&&!v.respondido_em);
 const semana=rs.filter(r=>Date.now()-new Date(r.criado_em)<7*864e5).length;
 const comb=[];rs.forEach(row=>{const cg=cs.filter(c=>c.empresa_id===row.empresa_id);if(!cg.length)return;const r=fromDB(row),d=derive(r,cg);
  cg.forEach(c=>comb.push({r,c,m:matchCargo(d,c).total}))});
 const melhores=comb.filter(x=>x.m>=65).sort((a,b)=>b.m-a.m).slice(0,10);
 const kpi=(n,t,h)=>`<a class="card" href="${h}" style="text-decoration:none;display:block"><div class="big">${n}</div><div class="mut small" style="margin-top:6px">${t}</div></a>`;
 tela(`<section class="band"><div class="wrap"><h1>Painel</h1>
  <div class="cards" style="margin-top:22px">${kpi(es.length,es.length===1?'empresa':'empresas','#/empresas')}${kpi(cs.length,'cargos cadastrados','#/empresas')}${kpi(rs.length,'avaliações'+(semana?`, ${semana} nesta semana`:''),'#/empresas')}${kpi(pend.length,'convites aguardando resposta','#/empresas')}</div>
  <div class="grid2" style="margin-top:34px">
   <div><h2>Últimas avaliações</h2>${rs.length?`<div class="lista">${rs.slice(0,8).map(row=>{const d=derive(fromDB(row),[]);return `<a class="card" href="#/r/${row.id}" style="text-decoration:none"><div><b>${esc(row.nome)}</b><div class="small mut">${esc(E[row.empresa_id]?.nome||'')} · ${FN[d.ord[0]]} com traço ${FN[d.ord[1]]} · ${fmtD(row.data)}</div></div>${mini(d.p)}</a>`}).join('')}</div>`:'<p class="mut">Nenhuma avaliação ainda.</p>'}</div>
   <div><h2>Melhores combinações pessoa e cargo</h2>${melhores.length?melhores.map(x=>rowBar(x.r.name+' · '+x.c.nome,x.m,100,'var(--A)',x.m+'%')).join('')+'<p class="small mut" style="margin-top:8px">Matches de 65% ou mais, em todas as empresas. A tabela completa fica na aba “Adequação” de cada empresa.</p>':'<p class="mut">Aparece quando houver avaliações e cargos com match de 65% ou mais.</p>'}
    <h2 style="margin-top:28px">Convites pendentes</h2>${pend.length?`<div class="lista">${pend.slice(0,8).map(v=>`<a class="card" href="#/e/${v.empresa_id}/convites" style="text-decoration:none"><div><b>${esc(v.nome)}</b><div class="small mut">${esc(E[v.empresa_id]?.nome||'')} · ${esc(v.email)}</div></div><span class="tag${v.enviado_em?'':' bad'}">${v.enviado_em?'enviado '+fmtD(v.enviado_em):'não enviado'}</span></a>`).join('')}</div>`:'<p class="mut">Nenhum convite pendente.</p>'}</div>
  </div></div></section>`);
}

/* ---------- usuários ---------- */
async function usuarios(){
 const us=await ok(sb.rpc('listar_admins'));
 tela(`<section class="band"><div class="wrap" style="max-width:900px"><h1>Usuários</h1>
  <p class="mut" style="margin:10px 0 20px;max-width:70ch">Quem pode entrar no painel. Todos os usuários veem todas as empresas. Na primeira vez, a pessoa entra pelo link por e-mail; depois pode definir uma senha aqui, em “Minha senha”.</p>
  <div class="lista">${us.map(u=>`<div class="card"><div><b>${esc(u.email)}</b>${u.user_id===sessao.user.id?' <span class="tag">você</span>':''}<div class="small mut">${u.ultimo_acesso?'último acesso '+fmtD(u.ultimo_acesso):'ainda não entrou'}</div></div>${u.user_id===sessao.user.id?'':`<button class="danger" data-rm="${u.user_id}" data-em="${esc(u.email)}">Remover acesso</button>`}</div>`).join('')}</div>
  <h2 style="margin-top:30px">Minha senha</h2>
  <p class="small mut" style="margin:0 0 10px;max-width:70ch">Defina uma senha para entrar com e-mail e senha, sem precisar do link por e-mail. O link continua funcionando como alternativa.</p>
  <form class="form" id="fs" method="post" action="#/usuarios"><input type="email" name="username" autocomplete="username" value="${esc(sessao.user.email||'')}" hidden readonly><label class="f">Nova senha<input id="s1" type="password" autocomplete="new-password" minlength="8" required></label>
   <label class="f">Repita a senha<input id="s2" type="password" autocomplete="new-password" minlength="8" required></label><div><button class="pri">Salvar senha</button></div></form>
  <h2 style="margin-top:30px">Adicionar usuário</h2>
  <form class="form" id="fu"><label class="f">E-mail<input id="ue" type="email" required></label><div><button class="pri">Dar acesso</button></div></form>
 </div></section>`);
 $('#fs').onsubmit=async ev=>{ev.preventDefault();const a1=$('#s1').value,a2=$('#s2').value;
  if(a1.length<8)return toast('Use pelo menos 8 caracteres.');if(a1!==a2)return toast('As duas senhas não são iguais.');
  const {error}=await sb.auth.updateUser({password:a1});if(error)return erro(error);try{if(window.PasswordCredential)await navigator.credentials.store(new PasswordCredential({id:sessao.user.email,password:a1,name:sessao.user.email}))}catch(_){}localStorage.setItem('mc_email',sessao.user.email||'');$('#s1').value=$('#s2').value='';toast('Senha salva. Da próxima vez, entre com e-mail e senha.')};
 $('#fu').onsubmit=async ev=>{ev.preventDefault();const em=$('#ue').value.trim();
  try{await ok(sb.rpc('adicionar_admin',{p_email:em}));toast('Acesso liberado para '+em+'. Avise a pessoa para entrar pelo link por e-mail.');usuarios()}catch(x){erro(x)}};
 $$('[data-rm]').forEach(b=>b.onclick=async()=>{if(!confirm('Remover o acesso de '+b.dataset.em+'?'))return;
  try{await ok(sb.rpc('remover_admin',{p_user:b.dataset.rm}));toast('Acesso removido.');usuarios()}catch(x){erro(x)}});
}

/* ---------- mover avaliação para outra empresa ---------- */
async function moverAvaliacao(row){
 const es=(await ok(db.empresas())).filter(e=>e.id!==row.empresa_id);
 if(!es.length)return toast('Cadastre outra empresa antes de mover.');
 const dlg=document.createElement('dialog');dlg.style.cssText='border:1px solid var(--line);border-radius:14px;padding:22px;max-width:480px;width:92vw;background:var(--bg);color:var(--ink)';
 dlg.innerHTML=`<h2>Mover ${esc(row.nome)}</h2><p class="small mut">A avaliação, o relatório e o PDI passam para a empresa escolhida. Nada é apagado.</p>
  <form method="dialog" class="form" style="margin-top:12px"><label class="f">Empresa de destino<select id="mvE">${es.map(e=>`<option value="${e.id}">${esc(e.nome)}</option>`).join('')}</select></label>
  <label class="f">Cargo na nova empresa<select id="mvC"></select></label>
  <div class="acts"><button class="pri" value="ok">Mover</button><button value="cancel">Cancelar</button></div></form>`;
 document.body.append(dlg);
 const carga=async()=>{const cs=await ok(db.cargos(dlg.querySelector('#mvE').value));dlg.querySelector('#mvC').innerHTML='<option value="">Sem cargo</option>'+cs.map(c=>`<option value="${c.id}">${esc(c.nome)}</option>`).join('')};
 dlg.querySelector('#mvE').onchange=carga;await carga();dlg.showModal();
 dlg.onclose=async()=>{const okd=dlg.returnValue==='ok',eid=dlg.querySelector('#mvE').value,cid=dlg.querySelector('#mvC').value||null;dlg.remove();if(!okd)return;
  try{await ok(sb.from('respostas').update({empresa_id:eid,cargo_id:cid,convite_id:null}).eq('id',row.id));
   await ok(sb.from('pdis').update({cargo_id:cid}).eq('resposta_id',row.id));
   toast('Avaliação movida.');rota()}catch(x){erro(x)}};
}

/* ---------- painel do time ---------- */
function painelTime(rs,cargos){
 if(!rs.length)return '<p class="mut">O painel aparece quando houver respostas.</p>';
 const ds=rs.map(r=>[r,derive(r,cargos)]);
 const med={};F.forEach(f=>med[f]=ds.reduce((s,[,d])=>s+d.p[f],0)/ds.length);
 const por={E:0,I:0,P:0,A:0};ds.forEach(([,d])=>por[d.ord[0]]++);
 const maxM=Math.max(...F.map(f=>med[f]))*1.05,gr=decisao(med),falta=F.filter(f=>!por[f]).map(f=>FN[f]);
 const C=Object.fromEntries(cargos.map(c=>[c.id,c]));
 const comCargo=ds.filter(([r])=>C[r.cargo_id]).map(([r,d])=>[r,matchCargo(d,C[r.cargo_id])]);
 return `<div class="grid2">
  <div><h2>Média do time por fator</h2>${F.slice().sort((a,b)=>med[b]-med[a]).map(f=>rowBar(FN[f],med[f],maxM,`var(--${f})`,med[f].toFixed(1)+'%')).join('')}
   <p class="small mut" style="margin-top:10px">Um time todo do mesmo fator decide rápido e enxerga pouco; um time espalhado discute mais e erra menos.</p></div>
  <div><h2>Perfil predominante</h2>${F.slice().sort((a,b)=>por[b]-por[a]).map(f=>rowBar(FN[f],por[f],Math.max(1,...F.map(x=>por[x])),`var(--${f})`,por[f]+(por[f]===1?' pessoa':' pessoas'))).join('')}
   <p class="small mut" style="margin-top:10px">${falta.length?'Nenhum predominante em: '+falta.join(', ')+'. É aí que o grupo tende a ter ponto cego.':'Os quatro perfis aparecem como predominantes.'}</p></div>
 </div>
 <h2 style="margin-top:30px">Como o grupo decide</h2><p>Na média, este grupo decide de forma <b>${low(gr.nr)}</b> e em ritmo <b>${low(gr.nv)}</b>.</p>
 ${comCargo.length?`<h2 style="margin-top:30px">Match com o cargo avaliado</h2>${comCargo.sort((a,b)=>b[1].total-a[1].total).map(([r,m])=>rowBar(r.name+' · '+C[r.cargo_id].nome,m.total,100,'var(--A)',m.total+'%')).join('')}`:''}`;
}

/* ---------- mapa das palavras ---------- */
// profissões que mais combinam com o perfil natural (catálogo em profissoes.js)
function secProfissoes(r,d){
 const {todas,areas}=profissoes(d),pn=esc(String(r.name||'').split(' ')[0]);
 const nota=p=>[p.favor.length?'A favor: '+p.favor.slice(0,3).join(', ').toLowerCase():'',p.esforco.length?'Pede esforço: '+p.esforco.slice(0,2).join(', ').toLowerCase():''].filter(Boolean).join(' · ');
 const item=(p,i)=>`<li><div class="prof-h"><span class="prof-n">${i+1}</span><div class="prof-t"><b>${esc(p.nome)}</b> <span class="small mut">${esc(p.area)}</span></div><b class="num">${p.total}%</b></div>
  <div class="trk"><i style="width:${p.total}%;background:var(--${p.fator})"></i></div><p class="small mut">${nota(p)}</p></li>`;
 return `<section class="band sec prof"><div class="wrap">
  <h2>Profissões que mais combinam</h2>
  <p class="small mut" style="max-width:78ch;margin:0 0 18px">Afinidade entre o perfil natural de ${pn} e o perfil típico de cada profissão, somada às competências que ela mais pede (mesma conta do match com cargos: 40% perfil e 60% competências). Mostra onde tende a render com menos esforço. Não considera formação, experiência nem interesse: use como ponto de partida para a conversa.</p>
  <div class="grid2">
   <div><h3>As 10 profissões com mais afinidade</h3><div class="legend" style="margin-top:6px">${F.map(f=>`<span><b class="sq" style="background:var(--${f})"></b>${FN[f]}</span>`).join('')}<span>cor = perfil típico da profissão</span></div><ol class="prof-l">${todas.slice(0,10).map(item).join('')}</ol></div>
   <div><h3>Áreas com mais afinidade</h3>${areas.map(a=>rowBar(a.area,a.total,100,'var(--ink)',a.total+'%')).join('')}
    <p class="small mut" style="margin-top:8px">Média das três profissões mais próximas de cada área.</p>
    <h3 style="margin-top:22px">Menos afinidade</h3><p class="small" style="margin:0 0 4px">${todas.slice(-5).reverse().map(p=>esc(p.nome)+' ('+p.total+'%)').join(', ')}.</p>
    <p class="small mut">São as profissões em que o jeito natural mais se distancia do que o trabalho costuma pedir. Não é impedimento: indica onde o esforço de adaptação seria maior.</p></div>
  </div>
  <details class="prof-tudo"><summary>Ver as ${todas.length} profissões</summary><ol class="prof-l" start="11">${todas.slice(10).map((p,i)=>item(p,i+10)).join('')}</ol></details>
 </div></section>`}

function secPalavras(r,d){
 const mp=mapaPalavras(r),nome=esc(r.name.split(' ')[0]),lt=leiturasPalavras(mp,nome);
 const chip=x=>`<span class="pw ${x.cat}" style="--c:var(--${x.f})" title="${esc(x.w)}: ${CATS[x.cat].curto}">${esc(x.w)}</span>`;
 const col=f=>{const ws=mp.por[f];return `<div class="pw-col"><h3 style="--c:var(--${f})">${FN[f]}</h3><p class="pw-sub">Qualidades</p><div>${ws.filter(x=>!x.neg).map(chip).join('')}</div><p class="pw-sub">Pontos de melhoria</p><div>${ws.filter(x=>x.neg).map(chip).join('')}</div></div>`};
 const leg=['ambos','nat','ped','nada'].map(k=>`<span><span class="pw ${k}" style="--c:var(--mut)">${k==='nada'?'palavra':CATS[k].nome}</span> ${k==='nada'?'não marcada':mp.cont[k]}</span>`).join('');
 return `<section class="band sec"><div class="wrap">
  <h2>Mapa das palavras</h2>
  <p class="mut" style="max-width:78ch;margin:6px 0 12px">As 64 palavras do teste, cruzando as duas etapas: como ${nome} é (${mp.total.nat} palavras) e como sente que o trabalho pede que seja (${mp.total.adp}). É o material mais concreto para a devolutiva: são as escolhas da própria pessoa.</p>
  <div class="pw-leg">${leg}</div>
  <div class="pw-grid">${F.map(col).join('')}</div>
  ${lt.length?`<div class="cards pw-cards">${lt.map(l=>`<div class="card${l.alerta?' pw-alerta':''}"><h3>${l.tit} <span class="mut small">· ${l.itens.length}</span></h3><p class="small">${l.itens.map(x=>`<b>${esc(x.w)}</b>`).join(', ')}</p><p class="small">${l.txt}</p><p class="small mut"><i>Pergunta para a devolutiva:</i> ${l.perg}</p></div>`).join('')}</div>`:''}
 </div></section>`}

/* ---------- relatório ---------- */
async function relatorio(rid){
 const row=await ok(sb.from('respostas').select('*').eq('id',rid).single());
 const [e,cargos,pdis]=await Promise.all([ok(db.empresa(row.empresa_id)),ok(db.cargos(row.empresa_id)),ok(sb.from('pdis').select('id').eq('resposta_id',rid))]);
 const r=fromDB(row),d=derive(r,cargos),p=d.p,[f1,f2]=d.ord,lo=d.ord[3],t1=T[f1],t2=T[f2];
 const modo=ui.modo,pro=modo!=='pes',pes=modo!=='pro',hib=modo==='hib';
 const cAlvo=cargos.find(c=>c.id===(ui.cargoSel?.[rid]??row.cargo_id));
 const m=cAlvo?matchCargo(d,cAlvo):null;
 const al=alertas(r,d),graves=al.filter(x=>x.grave),mo=momento(d.ind),pe=pedidoAmbiente(d),ent=entrevista(r,d,m),dev=devolutiva(r,d);
 const chaAv=(row.cha||{})[cAlvo?.id]||{},cha=cAlvo&&itensCHA(cAlvo).length?avaliaCHA(cAlvo,chaAv,m):null;
 const ranking=cargos.map(c=>[c,matchCargo(d,c)]).sort((a,b)=>b[1].total-a[1].total);
 const maxF=Math.max(...F.map(f=>Math.max(p[f],d.q[f])))*1.05, maxC=Math.max(...d.comp.map(c=>c[1]));
 const limD=d.pp?Math.max(55,Math.max(...F.map(f=>Math.max(d.pp[f],d.np[f])))*1.2):100;
 const inds=pes&&!pro?IND.filter(i=>['ener','exig','aprov','moral','posit'].includes(i[0])):IND;
 const cart=ps=>`<div class="cards">${ps.map(([h,t])=>`<div class="card"><h3>${h}</h3><p class="small mut" style="margin:0">${t}</p></div>`).join('')}</div>`;
 const modos=`<div class="acts noprint" role="group" aria-label="Versão">${Object.entries(MODOS).map(([k,v])=>`<button data-modo="${k}" aria-pressed="${k===modo}">${v[0]}</button>`).join('')}</div>`;
 tela(`<section class="band"><div class="wrap hero">
  <p class="small mut noprint" style="margin:0"><a href="#/e/${e.id}/pessoas">${esc(e.nome)} · Pessoas</a></p>
  <div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-end;justify-content:space-between">
   <div><p class="mut small" style="margin-bottom:6px">${esc(r.name)}${r.role?', '+esc(r.role):''}, ${fmtD(r.date)}${r.email?` · <a href="mailto:${esc(r.email)}">${esc(r.email)}</a>`:''}</p><h1>${FN[f1]} com traço ${FN[f2]}</h1></div>${modos}</div>
  <p class="mut small" style="margin:0">${MODOS[modo][1]}</p>
  <div class="stack4" role="img" aria-label="Distribuição dos quatro fatores">${d.ord.map(f=>`<div style="flex-grow:${p[f]};background:var(--${f});color:${f==='I'?'#111214':'#fff'}"><b>${p[f].toFixed(1)}%</b><span>${FN[f]}</span></div>`).join('')}</div>
  <div class="tags"><span class="tag">Código ${d.code}</span><span class="tag">Decisão: ${d.dec.txt.toLowerCase()}</span>${d.soPct?'<span class="tag">Importado, só percentuais</span>':`<span class="tag">Tempo ${fmtT(r.secs)}</span><span class="tag">${graves.length?'Validade: verificar':'Teste consistente'}</span>`}${m?tagMatch(m.total):''}</div>
  ${graves.length?`<p class="small" style="margin:0"><b>Atenção na leitura:</b> ${graves.map(x=>x.txt).join(' ')}</p>`:''}
  <div class="grid2"><div><p>${modo==='pes'?t1.pes:t1.res}</p>${hib?`<p>${t1.pes}</p>`:''}</div>
   <div><p><b>${FN[f2]} como segundo traço.</b> ${t2.res.split('. ')[0]}.</p><p><b>Fator mais baixo: ${FN[lo]}.</b> ${T[lo].low}</p></div></div>
 </div></section>

 <section class="band sec"><div class="wrap">
  <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end;justify-content:space-between"><h2 style="margin:0">Match com o cargo</h2>
   <label class="f noprint" style="font-size:14px">Comparar com<select id="cSel" style="min-width:16em"><option value="">Escolha um cargo</option>${cargos.map(c=>`<option value="${c.id}" ${cAlvo&&c.id===cAlvo.id?'selected':''}>${esc(c.nome)}${c.id===row.cargo_id?' (avaliado)':''}</option>`).join('')}</select></label></div>
  ${m?`<div class="grid2" style="margin-top:18px"><div>
    <p class="big">${m.total}%</p><p class="mut" style="margin-top:6px">${faixaMatch(m.total)} para ${esc(cAlvo.nome)}</p>
    ${rowBar('Perfil comportamental',m.disc,100,'var(--A)',m.disc+'%')}
    ${m.comp!==null?rowBar('Competências',m.comp,100,'var(--A)',m.comp+'%'):'<p class="small mut">Este cargo ainda não tem competências marcadas, então o match usa só o perfil comportamental.</p>'}
    ${m.faltaEssencial?`<p class="small" style="margin-top:8px"><b>${m.faltaEssencial} ${m.faltaEssencial===1?'competência essencial abaixo':'competências essenciais abaixo'} do exigido.</b></p>`:''}
   </div><div>${m.itens.length?`<div class="legend"><span><b class="sq" style="background:var(--A)"></b>Pessoa</span><span><b class="sq" style="background:var(--ink);width:3px"></b>Exigido</span></div>
    ${m.itens.sort((a,b)=>(b.peso-a.peso)||(b.gap-a.gap)).map(x=>rowBar(x.nome+(x.peso===2?' *':''),x.v,100,x.ok?'var(--ok)':'var(--bad)',x.ok?'atende':'falta '+x.gap,x.alvo)).join('')}
    <p class="small mut">* essencial. A escala de competência compara a pessoa consigo mesma; trate a lacuna como pergunta para a entrevista.</p>`:''}</div></div>`:'<p class="mut" style="margin-top:12px">Escolha um cargo para ver o match.</p>'}
  ${cha?`<div class="cha-box"><h3 style="margin:0 0 4px">CHA do cargo: conhecimentos, habilidades e atitudes</h3>
   <p class="small mut" style="margin:0 0 12px">Atitudes vêm do teste (match acima). Conhecimentos e habilidades técnicas você avalia na entrevista; a escolha fica salva.</p>
   <div class="grid2"><div>${rowBar('Conhecimentos',cha.C??0,100,'var(--I)',cha.C===null?'não avaliado':cha.C+'%')}${rowBar('Habilidades técnicas',cha.H??0,100,'var(--P)',cha.H===null?'não avaliado':cha.H+'%')}${rowBar('Atitudes (teste)',cha.A,100,'var(--A)',cha.A+'%')}
    <p style="margin-top:10px"><b>CHA geral: ${cha.geral}%</b>${cha.pendentes?` <span class="small mut">· ${cha.pendentes} ${cha.pendentes===1?'item ainda não avaliado':'itens ainda não avaliados'}</span>`:''}</p></div>
   <div class="tw"><table class="t"><tbody>${cha.its.map(x=>`<tr><td><span class="tag">${x.tipo==='C'?'Conhecimento':'Habilidade'}</span></td><td><b>${esc(x.nome)}</b>${x.peso===2?' *':''}</td><td><select class="chaSel" data-k="${esc(x.k)}" aria-label="Avaliação de ${esc(x.nome)}">${Object.entries(AVAL).map(([v,t])=>`<option value="${v}" ${x.nv==v?'selected':''}>${t}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table><p class="small mut">* essencial</p></div></div></div>`:cAlvo?`<p class="small mut" style="margin-top:14px">Este cargo ainda não tem conhecimentos e habilidades técnicas cadastrados. <a href="#/e/${e.id}/cargo/${cAlvo.id}">Cadastrar no cargo</a> para ver o CHA completo.</p>`:''}
  ${ranking.length?`<h3 style="margin-top:24px">Todos os cargos da ${esc(e.nome)}</h3>${ranking.map(([c,x])=>rowBar(c.nome,x.total,100,'var(--A)',x.total+'%')).join('')}`:''}
  <div class="acts noprint" style="margin-top:18px"><a class="btn pri" href="#/pdi/${rid}">${pdis.length?'Abrir o PDI':'Montar PDI'}</a></div>
 </div></section>

 ${d.soPct?`<section class="band sec"><div class="wrap"><p class="note">Perfil importado só com os quatro percentuais. Natureza e ambiente, indicadores e forças e excessos aparecem apenas para quem responde o teste aqui.</p></div></section>`:`
 <section class="band sec"><div class="wrap grid2">
  <div><h2>Natureza e ambiente</h2><div class="legend"><span><b></b>Natural</span><span><b class="o"></b>Exigido pelo ambiente</span></div>${d.ord.map(f=>rowDumb(FN[f],p[f],d.q[f],f,maxF)).join('')}
   <p class="small mut" style="margin-top:10px">A distância entre os dois pontos é esforço de adaptação.</p></div>
  <div><h2>${pro?'Estilo de liderança':'Como você se apresenta'}</h2><div class="legend"><span><b></b>Natural</span><span><b class="o"></b>Exigido</span></div>${d.ord.map(f=>rowDumb(LID[f],p[f],d.q[f],f,maxF)).join('')}</div>
 </div></section>
 <section class="band sec"><div class="wrap grid2">
  <div><h2>${pro?'Indicadores':'Como você está agora'}</h2>${inds.map(([k,n])=>rowBul(n,d.ind[k])).join('')}<p class="small mut" style="margin-top:10px">A faixa mais escura no meio da barra é o intervalo normal.</p></div>
  <div class="forcas"><h2>Forças e excessos</h2><p class="small mut" style="margin:0 0 12px">De que perfil vêm as palavras que a pessoa marcou sobre si mesma: à direita as qualidades, à esquerda os pontos de melhoria.</p>${forcas(d,limD)}</div>
 </div></section>
 ${secPalavras(r,d)}`}

 <section class="band sec"><div class="wrap grid2">
  <div><h2>Pontos fortes</h2><ul class="l">${[...t1.f,...t2.f.slice(0,2)].map(x=>`<li>${x}</li>`).join('')}</ul></div>
  <div><h2>Pontos de atenção</h2><ul class="l">${[...t1.a,t2.a[0]].map(x=>`<li>${x}</li>`).join('')}</ul>${pes?`<h3 style="margin-top:16px">A sombra do ponto forte</h3><p class="small">${t1.sombra}</p>`:''}</div>
 </div></section>
 ${pro?`<section class="band sec"><div class="wrap"><h2>No trabalho</h2>${cart([['Gestão que funciona',t1.g],['Comunicação',t1.c],['Estilo de vendas',t1.v],['O que motiva',t1.m+' Também: '+low(t2.m)],['Ambiente e rotina ideais',t1.rot],['Sob pressão',t1.pr]])}
  <h2 style="margin-top:26px">Guia rápido para o gestor</h2>${cart([['Como dar feedback',t1.fb],['Diante de mudanças',t1.mu],['Medos mais comuns',t1.me],['O que afasta',t1.af+' '+t2.af],['Valoriza nos outros',t1.vo],['Como decide',`<b>${d.dec.txt}.</b> `+t1.dec]])}</div></section>`:''}
 ${pes?`<section class="band sec"><div class="wrap"><h2>Fora do trabalho</h2>${cart([['Relacionamentos',t1.rel],['Como você decide',`<b>${d.dec.txt}.</b> `+t1.dec],['O que te tira do eixo',t1.me+' '+t1.pr],['Diante de mudanças',t1.mu],['O que te dá energia',t1.m],['Rotina que te serve',t1.rot]])}
  <h3 style="margin-top:18px">Caminho de equilíbrio</h3><p style="max-width:70ch">${t1.eq}</p><p style="max-width:70ch">${t2.eq}</p></div></section>`:''}
 <section class="band sec"><div class="wrap grid2">
  <div><h2>Competências</h2><div class="legend">${F.map(f=>`<span><b class="sq" style="background:var(--${f})"></b>${FN[f]}</span>`).join('')}</div>${d.comp.map(([n,v,f])=>rowBar(n,v,maxC,`var(--${f})`,String(v))).join('')}</div>
  <div><h2>Áreas de talento</h2>${d.tal.map(([n,v])=>rowBar(n,v,100,'var(--ink)',v+'%')).join('')}<ul class="l small" style="margin-top:12px">${d.tal.slice(0,3).map(([n,v,ds])=>`<li><b>${n}, ${v}%.</b> ${ds}</li>`).join('')}</ul></div>
 </div></section>
 ${secProfissoes(r,d)}
 ${d.soPct?'':`<section class="band sec"><div class="wrap"><h2>Leitura do momento</h2>
  <div class="grid2"><div>
   ${mo?`<div class="card" style="display:block"><h3>${mo.tit}</h3><p class="small mut" style="margin:4px 0 8px">Energia ${mo.ener} (${mo.nivelE.toLowerCase()}) · Exigência do ambiente ${mo.exig} (${mo.nivelX.toLowerCase()})</p><p class="small" style="margin:0">${mo.txt}</p></div>`:''}
   <h3 style="margin-top:18px">O que o ambiente está pedindo</h3>
   ${pe.length?`<ul class="l small">${pe.map(x=>`<li><b>${x.nome}</b> (${x.forca}): ${x.txt}.</li>`).join('')}</ul>`:'<p class="small mut">O ambiente pede praticamente o mesmo jeito natural da pessoa.</p>'}
  </div><div>
   <h3>Intensidade de cada fator</h3>
   <div class="tw"><table class="t"><tbody>${intensidade(p).map(x=>`<tr><td><b class="sq" style="display:inline-block;width:10px;height:10px;border-radius:2px;background:var(--${x.f});margin-right:6px"></b><b>${x.nome}</b><div class="small mut">${x.v.toFixed(1)}% · ${x.nivel.toLowerCase()}</div></td><td class="small">${x.txt}</td></tr>`).join('')}</tbody></table></div>
  </div></div>
  <h3 style="margin-top:22px">Validação detalhada</h3>
  ${al.length?`<ul class="l small">${al.map(x=>`<li>${x.grave?'<b>Verificar:</b> ':''}${x.txt}</li>`).join('')}</ul>`:'<p class="small">Teste feito de forma consistente: nenhum sinal de manipulação ou de resposta apressada.</p>'}
 </div></section>`}
 ${pro?`<section class="band sec"><div class="wrap grid2">
  <div><h2>Guia de entrevista</h2>${ent.map(b=>`<h3 style="margin-top:14px">${b.tit}</h3><p class="small mut" style="margin:2px 0 6px">${b.nota}</p><ul class="l small">${b.pergs.map(q=>`<li>${esc(q)}</li>`).join('')}</ul>`).join('')}</div>
  <div><h2>Roteiro de devolutiva</h2><ol class="roteiro">${dev.map(x=>`<li><b>${x.tit}.</b> ${x.txt}</li>`).join('')}</ol></div>
 </div></section>`:''}
 <section class="band sec noprint"><div class="wrap"><h2>PDF e ações</h2>${modos}
  <div class="acts" style="margin-top:14px"><button class="pri" id="bLaudo">Gerar laudo completo</button><button id="bPdf">PDF resumido ${MODOS[modo][0].toLowerCase()}</button><button id="bCopy">Copiar resumo</button><button id="bMov">Mover para outra empresa</button><button class="danger" id="bDel">Excluir relatório</button></div>
 </div></section>
 <section class="band sec"><div class="wrap"><p class="note">Instrumento de apoio baseado nos quatro fatores do modelo DISC. Serve para orientar conversa, desenvolvimento e escolha de função, nunca como critério único de decisão e nunca como diagnóstico de qualquer natureza.</p></div></section>`);

 $$('[data-modo]').forEach(b=>b.onclick=()=>{ui.modo=b.dataset.modo;relatorio(rid)});
 $('#cSel').onchange=ev=>{ui.cargoSel={...(ui.cargoSel||{}),[rid]:ev.target.value||null};relatorio(rid)};
 $('#bLaudo').onclick=()=>{try{(()=>{const cl=cargos.find(c=>c.id===row.cargo_id)||cAlvo||null;entregaPDF(montaLaudo(r,d,e.nome,cargos,cl,cl?(row.cha||{})[cl.id]:null),'Laudo comportamental '+limpaNome(r.name)+'.pdf')})()}catch(x){erro(x)}};
 $('#bPdf').onclick=()=>{try{entregaPDF(montaPDF(r,d,modo,e.nome),'Evolua '+limpaNome(r.name)+' '+MODOS[modo][0]+'.pdf')}catch(x){erro(x)}};
 $('#bCopy').onclick=()=>navigator.clipboard.writeText(`${r.name}: ${FN[f1]} com traço ${FN[f2]} (${d.code})\n`+F.map(f=>`${FN[f]} ${p[f].toFixed(1)}%`).join(', ')+(m?`\nMatch com ${cAlvo.nome}: ${m.total}%`:'')+`\nPontos fortes: ${t1.f.join('; ')}\nAtenção: ${t1.a.join('; ')}`).then(()=>toast('Resumo copiado.'));
 $('#bMov').onclick=()=>moverAvaliacao(row);
 $$('.chaSel').forEach(sel=>sel.onchange=async()=>{const novo={...(row.cha||{})};novo[cAlvo.id]={...(novo[cAlvo.id]||{}),[sel.dataset.k]:+sel.value};
  try{await ok(sb.from('respostas').update({cha:novo}).eq('id',rid));toast('Avaliação salva.');relatorio(rid)}catch(x){erro(x)}});
 $('#bDel').onclick=async()=>{if(!confirm(`Excluir o relatório de ${r.name}? O PDI ligado a ele também será apagado. Não tem volta.`))return;
  try{await ok(sb.from('respostas').delete().eq('id',rid));toast('Relatório excluído.');location.hash='#/e/'+e.id+'/pessoas'}catch(x){erro(x)}};
}

/* ---------- PDI ---------- */
async function pdi(rid){
 const row=await ok(sb.from('respostas').select('*').eq('id',rid).single());
 const [e,cargos,lista]=await Promise.all([ok(db.empresa(row.empresa_id)),ok(db.cargos(row.empresa_id)),ok(sb.from('pdis').select('*').eq('resposta_id',rid).order('criado_em',{ascending:false}).limit(1))]);
 const r=fromDB(row),d=derive(r,cargos);
 let P=lista[0]||null;
 if(!P){
  const cargo=cargos.find(c=>c.id===(ui.pdiCargo?.[rid]??row.cargo_id));
  tela(`<section class="band"><div class="wrap" style="max-width:760px"><p class="small mut" style="margin:0 0 6px"><a href="#/r/${rid}">Relatório de ${esc(r.name)}</a></p><h1>Montar PDI</h1>
   <p style="margin:12px 0">O Plano de Desenvolvimento Individual é montado a partir das lacunas entre ${esc(r.name.split(' ')[0])} e o cargo escolhido, mais o principal ponto de atenção e a principal força do perfil. Depois você edita tudo.</p>
   <label class="f" style="max-width:26em">Cargo de referência<select id="pc"><option value="">Sem cargo, só o perfil</option>${cargos.map(c=>`<option value="${c.id}" ${cargo&&c.id===cargo.id?'selected':''}>${esc(c.nome)}</option>`).join('')}</select></label>
   <div class="acts" style="margin-top:16px"><button class="pri" id="ger">Gerar PDI</button></div></div></section>`);
  $('#ger').onclick=async()=>{const c=cargos.find(x=>x.id===$('#pc').value)||null;const g=gerarPDI(r,d,c,c?(row.cha||{})[c.id]:null);
   try{await ok(sb.from('pdis').insert({resposta_id:rid,cargo_id:c?.id||null,...g}));pdi(rid)}catch(x){erro(x)}};
  return}
 const cargo=cargos.find(c=>c.id===P.cargo_id);
 const item=(it,i)=>`<div class="pdi-item" data-i="${i}">
  <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><span class="tag">${esc(it.tipo||'Item')}</span><button type="button" class="danger" data-rm="${i}">Remover</button></div>
  <label class="f">Tema<input data-f="tema" value="${esc(it.tema)}"></label>
  <label class="f">Situação atual<textarea data-f="situacao" rows="2">${esc(it.situacao)}</textarea></label>
  <label class="f">Meta<input data-f="meta" value="${esc(it.meta)}"></label>
  <label class="f">Ações (uma por linha)<textarea data-f="acoes" rows="3">${esc((it.acoes||[]).join('\n'))}</textarea></label>
  <div class="g3"><label class="f">Prazo<input type="date" data-f="prazo" value="${esc(it.prazo||'')}"></label><label class="f">Responsável<input data-f="responsavel" value="${esc(it.responsavel||'')}"></label><label class="f">Status<select data-f="status">${STATUS.map(s=>`<option ${s===it.status?'selected':''}>${s}</option>`).join('')}</select></label></div>
  <label class="f">Como medir<input data-f="indicador" value="${esc(it.indicador||'')}" placeholder="Ex.: feedback do gestor, indicador da área, entrega concluída"></label></div>`;
 const feitos=P.itens.filter(x=>x.status==='Concluído').length;
 tela(`<section class="band"><div class="wrap" style="max-width:900px"><p class="small mut" style="margin:0 0 6px"><a href="#/r/${rid}">Relatório de ${esc(r.name)}</a></p>
  <h1>PDI de ${esc(r.name)}</h1><p class="mut" style="margin-top:8px">${esc(e.nome)}${cargo?' · referência: '+esc(cargo.nome):''} · ${feitos} de ${P.itens.length} concluídos · atualizado em ${fmtD(P.atualizado_em)}</p>
  <form id="fp" style="display:grid;gap:16px;margin-top:20px">
   <label class="f">Objetivo geral<input id="obj" value="${esc(P.objetivo)}"></label>
   <div id="itens" style="display:grid;gap:14px">${P.itens.map(item).join('')}</div>
   <div class="acts"><button type="button" id="add">Adicionar item</button></div>
   <label class="f">Observações e combinados<textarea id="obs" rows="3">${esc(P.observacoes)}</textarea></label>
   <div class="bar" style="margin:0 calc(-1*max(5vw,16px))"><span class="small mut">Lembre de salvar antes do PDF.</span><div class="acts"><button class="pri" type="submit">Salvar</button><button type="button" id="pdf">Gerar PDF</button><button type="button" id="refaz">Gerar de novo</button><button type="button" class="danger" id="delp">Excluir PDI</button></div></div>
  </form></div></section>`);
 const ler=()=>({objetivo:$('#obj').value.trim(),observacoes:$('#obs').value.trim(),
  itens:$$('.pdi-item').map(el=>{const o={tipo:P.itens[+el.dataset.i]?.tipo||'Item'};el.querySelectorAll('[data-f]').forEach(x=>o[x.dataset.f]=x.dataset.f==='acoes'?x.value.split('\n').map(s=>s.trim()).filter(Boolean):x.value);return o})});
 const salvar=async()=>{const v=ler();await ok(sb.from('pdis').update({...v,atualizado_em:new Date().toISOString()}).eq('id',P.id));P={...P,...v};};
 $('#fp').onsubmit=async ev=>{ev.preventDefault();try{await salvar();toast('PDI salvo.');pdi(rid)}catch(x){erro(x)}};
 $('#add').onclick=()=>{P.itens=ler().itens.concat([{tipo:'Item livre',tema:'',situacao:'',meta:'',acoes:[],prazo:'',responsavel:'',indicador:'',status:'Não iniciado'}]);const box=$('#itens');box.insertAdjacentHTML('beforeend',item(P.itens.at(-1),P.itens.length-1));liga()};
 const liga=()=>$$('[data-rm]').forEach(b=>b.onclick=()=>{b.closest('.pdi-item').remove()});liga();
 $('#pdf').onclick=()=>{try{const v=ler();entregaPDF(montaPDFdoPDI({...P,...v},r,d,e.nome,cargo),'PDI '+limpaNome(r.name)+'.pdf')}catch(x){erro(x)}};
 $('#refaz').onclick=async()=>{if(!confirm('Gerar o PDI de novo a partir dos dados? As edições atuais serão substituídas.'))return;
  const g=gerarPDI(r,d,cargo||null,cargo?(row.cha||{})[cargo.id]:null);try{await ok(sb.from('pdis').update({...g,atualizado_em:new Date().toISOString()}).eq('id',P.id));pdi(rid)}catch(x){erro(x)}};
 $('#delp').onclick=async()=>{if(!confirm('Excluir este PDI?'))return;try{await ok(sb.from('pdis').delete().eq('id',P.id));toast('PDI excluído.');location.hash='#/r/'+rid}catch(x){erro(x)}};
}

/* ---------- teste (quem responde pelo link) ---------- */
// abertura do convite: maior escala de texto que cabe na tela sem rolagem (só celular)
function ajustaAbertura(){
 const b=document.body,g=document.querySelector('.garantias'),c=document.querySelector('.cta-fixo');
 if(!g||!c||!b.classList.contains('rsp-abre'))return;
 if(innerWidth>=760){b.style.removeProperty('--k');return}
 const cabe=()=>g.getBoundingClientRect().bottom+window.scrollY<=c.getBoundingClientRect().top+window.scrollY-6;
 let k=1;b.style.setProperty('--k',k);if(!cabe())return;
 for(let t=1.02;t<=1.4;t+=.02){b.style.setProperty('--k',t.toFixed(2));if(!cabe())break;k=t}
 b.style.setProperty('--k',k.toFixed(2))}
addEventListener('resize',()=>requestAnimationFrame(ajustaAbertura));
document.fonts?.addEventListener?.('loadingdone',()=>requestAnimationFrame(ajustaAbertura));
async function teste(token){
 nav.innerHTML='';
 const {data,error}=await sb.rpc('convite_info',{p_token:token});
 const info=data&&data[0];
 if(error||!info)return tela(`<section class="band"><div class="wrap"><h1>Link indisponível</h1><p class="mut" style="margin-top:12px">Este link não existe, foi desativado ou já foi respondido. Se precisar responder de novo, peça um novo link a quem te convidou.</p></div></section>`);
 const st={step:-1,name:info.nome||'',role:info.cargo||'',email:info.email||'',t0:0,nat:new Set(),adp:new Set()};
 document.body.classList.add('rsp');
 const marca='';
 const logoBranca=logoSVG({cores:{E:'#ff6a52',I:'#ffc53d',P:'#3cc182',A:'#6a93ff',txt:'#fff'}});
 const ico={
  alvo:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg>',
  cadeado:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  relogio:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'};
 const hero=(etapa,titulo,texto,compacto)=>`<header class="rsp-hero${compacto?' compacto':''}"><div class="wrap">
  <div class="rsp-top"><span class="rsp-marca">${logoBranca}</span>${marca}</div>
  ${etapa?`<div class="rsp-prog" aria-label="Etapa ${etapa} de 3">${[1,2,3].map(i=>`<span class="${i<=etapa?'on':''}"></span>`).join('')}</div><span class="small" style="color:#c7d2fe">Etapa ${etapa} de 3</span>`:`<span class="rsp-eyebrow">Convite · ${esc(info.empresa)}</span>`}
  <h1>${titulo}</h1>${texto?`<p>${texto}</p>`:''}</div></header>`;
 const draw=()=>{
  if(st.step===-1){
   tela(hero(0,'Mapeamento de perfil comportamental',`${st.name?esc(st.name.trim())+', você':'Você'} foi convidado(a) para responder um mapeamento rápido do seu estilo de trabalho.`)
   .replace('</p></div></header>',`</p><div class="rsp-meta"><span>⏱ 3 a 5 min</span>${info.cargo?`<span>💼 ${esc(info.cargo)}</span>`:''}</div></div></header>`).replace('class="rsp-hero"','class="rsp-hero abertura"')+
   `<section class="rsp-body abertura"><div class="wrap">
    <h2>Como funciona</h2>
    <ol class="passos">
     <li><b class="n">1</b><div><h3>Seus dados</h3><p>Nome, cargo e e-mail, para identificar a resposta.</p></div></li>
     <li><b class="n">2</b><div><h3>Como você é</h3><p>Palavras que descrevem seu jeito natural.</p></div></li>
     <li><b class="n">3</b><div><h3>Como o trabalho pede que você seja</h3><p>Palavras que o ambiente espera de você.</p></div></li>
    </ol>
    <div class="garantias">
     <div class="garantia">${ico.alvo}<div><h3>Não existe resposta certa</h3><p>O resultado descreve estilo de trabalho, não capacidade. Marque o que é verdade hoje.</p></div></div>
     <div class="garantia">${ico.cadeado}<div><h3>Resposta confidencial</h3><p>Os dados são salvos na plataforma. A resposta é usada para conversa e desenvolvimento, nunca como critério único de avaliação.</p></div></div>
    </div></div></section>
    <div class="cta-fixo"><div class="wrap"><button class="pri" id="go">Começar o teste</button></div></div>`);
   document.body.classList.add('rsp-abre');ajustaAbertura();document.fonts?.ready.then(ajustaAbertura);[300,900,2000].forEach(t=>setTimeout(ajustaAbertura,t));$('#go').onclick=()=>{document.body.classList.remove('rsp-abre');st.step=0;draw()};return}
  if(st.step===0){
   tela(hero(1,'Seus dados','Preencha os três campos para começar.',true)+
   `<section class="rsp-body"><div class="wrap"><form class="form" id="fm">
    <label class="f">Nome completo<input id="iName" autocomplete="name" required minlength="3" placeholder="Nome e sobrenome" value="${esc(st.name)}"></label>
    <label class="f">Cargo<input id="iRole" autocomplete="organization-title" required placeholder="Cargo atual ou vaga pretendida" value="${esc(st.role)}"></label>
    <label class="f">E-mail<input id="iMail" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" required placeholder="seu@email.com" value="${esc(st.email)}"></label>
    <div class="cta-fixo"><div class="wrap"><button type="button" class="sec2" id="bk0">Voltar</button><button class="pri">Continuar</button></div></div></form></div></section>`);
   $('#bk0').onclick=()=>{st.step=-1;draw()};
   $('#fm').onsubmit=ev=>{ev.preventDefault();st.name=$('#iName').value.trim();st.role=$('#iRole').value.trim();st.email=$('#iMail').value.trim().toLowerCase();if(!st.name||!st.role||!st.email)return;st.step=1;st.t0=st.t0||Date.now();draw()};return}
  if(st.step===3){
   tela(hero(0,'Respostas enviadas','',true).replace(/<span class="rsp-eyebrow">.*?<\/span>/,'')+
   `<section class="rsp-body"><div class="wrap"><div class="ok-circ" aria-hidden="true">✓</div>
    <h2 style="font-size:24px">Obrigado, ${esc(st.name.split(' ')[0])}!</h2>
    <p style="font-size:17px;max-width:52ch">Sua resposta foi salva na plataforma. Em breve você terá acesso ao resultado através de quem te convidou.</p>
    <p class="mut">Pode fechar esta página.</p></div></section>`);return}
  const set=st.step===1?st.nat:st.adp;
  tela(hero(st.step+1,st.step===1?'Como eu sou':'Como o trabalho pede que eu seja',
   st.step===1?'Toque em todas as palavras que descrevem você de verdade, no seu jeito natural, inclusive os defeitos.':'Agora toque nas palavras que descrevem como você sente que precisa ser no trabalho.',true)+
   `<section class="rsp-body"><div class="wrap"><div class="chips">${ORDER.map(i=>`<button class="chip" data-w="${esc(W[i].w)}" aria-pressed="${set.has(W[i].w)}">${esc(W[i].w)}</button>`).join('')}</div></div></section>
   <div class="cta-fixo"><div class="wrap"><button class="sec2" id="bk">Voltar</button><span class="contador" id="cnt"></span><button class="pri" id="nx"></button></div></div>`);
  const upd=()=>{const n=set.size;$('#cnt').innerHTML=`<b>${n}</b> ${n<6?'de 6 mín.':'marcadas'}`;$('#nx').disabled=n<6;$('#nx').textContent=st.step===1?'Próxima etapa':'Enviar'};
  $$('.chip').forEach(b=>b.onclick=()=>{const w=b.dataset.w;set.has(w)?set.delete(w):set.add(w);b.setAttribute('aria-pressed',set.has(w));upd()});
  $('#bk').onclick=()=>{st.step--;draw()};
  $('#nx').onclick=async()=>{if(st.step===1){st.step=2;return draw()}
   const b=$('#nx');b.disabled=true;b.textContent='Enviando.';
   for(let i=0;i<3;i++){const {error}=await sb.rpc('enviar_resposta',{p_token:token,p_nome:st.name,p_cargo:st.role,p_email:st.email,p_secs:Math.round((Date.now()-st.t0)/1000),p_nat:[...st.nat],p_adp:[...st.adp]});
    if(!error){st.step=3;return draw()}await new Promise(f=>setTimeout(f,1500))}
   b.disabled=false;b.textContent='Tentar enviar de novo';toast('Não consegui enviar. Confira a internet e tente de novo.')};
  upd()};
 draw();
}

/* ---------- início ---------- */
async function checaAdmin(){admin=false;if(!sessao)return;const {data}=await sb.rpc('is_admin');admin=!!data}
// o callback não pode esperar outras chamadas do Supabase, senão trava: adia com setTimeout
sb.auth.onAuthStateChange((ev,s)=>{const antes=sessao?.user?.id;sessao=s;if(s?.user?.id!==antes)setTimeout(async()=>{await checaAdmin();rota()},0)});
(async()=>{const {data}=await sb.auth.getSession();sessao=data.session;await checaAdmin();rota()})();
