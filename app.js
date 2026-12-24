{
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const pd=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const addD=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ymd(d)};
const TODAY=ymd(new Date());
const mesOf=s=>s.slice(0,7);
const addM=(m,n)=>{const d=pd(m+'-01');d.setMonth(d.getMonth()+n);return mesOf(ymd(d))};
const brl=v=>'R$ '+Math.round(v).toLocaleString('pt-BR');
const DIAS=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
const MESES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const MESN=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const fmtD=s=>{const d=pd(s);return `${DIAS[d.getDay()]}, ${d.getDate()} ${MESES[d.getMonth()]}`};
const fmtM=m=>MESN[+m.slice(5)-1]+' '+m.slice(0,4);
const FUND=['Saque','Voleio','Smash','Defesa','Posicionamento'];
const KEY='bt-aulas-v1';
const logoSrc=()=>'logo.webp';
const ini=n=>n.split(' ').map(w=>w[0]).slice(0,2).join('');
const first=n=>n.split(' ')[0];

let S,ses=null,view='hoje',day=TODAY,mes=mesOf(TODAY),aview='aulas';
const A=id=>S.alunos.find(a=>a.id===id);
const T=id=>S.turmas.find(t=>t.id===id);
const tName=t=>`${t.dias.map(d=>DIAS[d]).join('/')} ${t.hora}`;
const CATS=[['D','D · iniciante'],['C','C'],['B','B'],['A','A · avançado']];
const catBadge=c=>c?`<span class="cat cat-${c}" title="Nível ${c}">${c}</span>`:'';
const RANKC={A:4,B:3,C:2,D:1};
const catAluno=a=>{let best='';(a.turmas||[]).forEach(id=>{const t=T(id);if(t&&t.categoria&&(RANKC[t.categoria]||0)>(RANKC[best]||0))best=t.categoria});return best};
const turmasDia=d=>{const wd=pd(d).getDay();return S.turmas.filter(t=>t.tipo==='extra'?t.data_unica===d:t.dias.includes(wd)&&t.tipo!=='livre').sort((a,b)=>a.hora.localeCompare(b.hora))};
function repostas(){const s=new Set();for(const uk in S.rep){s.add(S.rep[uk]+'|'+uk.split('|')[2])}return s}
function stats(sid,pref=''){let p=0,f=0,last=null;const rp=repostas();for(const k in S.att){if(pref&&!k.startsWith(pref))continue;if(S.sess[k]!=='ok')continue;const v=S.att[k][sid];if(v===1){p++;const d=k.slice(0,10);if(!last||d>last)last=d}else if((v===0||v===2||v===4)&&!rp.has(k+'|'+sid))f++}return{p,f,last,freq:p+f?Math.round(100*p/(p+f)):0}}
function cobr(a,m){
  const ps=S.pays.filter(p=>p.sid===a.id&&p.mes===m),pago=ps.filter(p=>p.status!=='analise').reduce((s,p)=>s+p.valor,0),anal=ps.filter(p=>p.status==='analise').length;
  if(a.tipo==='pacote')return{due:0,pago,falta:0,anal,st:anal?'analise':a.creditos<=1?'renovar':'ok'};
  const due=a.tipo==='mensal'?valorEm(a,m):stats(a.id,m).p*valorEm(a,m);
  let st;if(!due)st='ok';else if(pago>=due)st='pago';else if(anal)st='analise';else st=(m<mesOf(TODAY)||(a.tipo==='mensal'&&TODAY>`${m}-${pad(a.venc)}`&&(!a.desde||a.desde<=`${m}-${pad(a.venc)}`)))?'atrasado':'pendente';
  return{due,pago,falta:Math.max(0,due-pago),st,anal};
}
const CH={pago:'<span class="chip ok">Pago</span>',pendente:'<span class="chip mid">Pendente</span>',atrasado:'<span class="chip bad">Atrasado</span>',renovar:'<span class="chip mid">Renovar pacote</span>',ok:'<span class="chip">Em dia</span>',analise:'<span class="chip mid">Comprovante em análise</span>'};
function valorEm(a,m){const ps=(a.precos||[]).filter(x=>x.desde<=m).sort((x,y)=>x.desde.localeCompare(y.desde));const b=ps.length?ps[ps.length-1].valor:a.valor;return Math.round(b*(1-(a.desc||0)/100))}
const idade=a=>{if(!a.nasc)return 99;const d=pd(a.nasc),t=pd(TODAY);let n=t.getFullYear()-d.getFullYear();if(t.getMonth()<d.getMonth()||(t.getMonth()===d.getMonth()&&t.getDate()<d.getDate()))n--;return n};
const menor=a=>idade(a)<18;
function pendRep(sid,ate=TODAY){const usados=repostas(),out=[],a=A(sid);
  for(const k in S.att){const d=k.slice(0,10);const v=S.att[k][sid];if(!(v===2||(v===4&&ocupada(k,sid)))||S.sess[k]==='cancelada')continue;if(d<addD(ate,-30))continue;if(usados.has(k+'|'+sid))continue;out.push(k)}
  for(const k in S.sess){if(S.sess[k]!=='cancelada'||out.includes(k)||!a)continue;const inf=(S.sessInfo||{})[k]||{};if(inf.repoe===false)continue;const d=k.slice(0,10);if(membroK(a,k)&&d>=addD(ate,-30)&&!usados.has(k+'|'+sid))out.push(k)}
  return out.sort()}
const motivoOf=k=>((S.sessInfo||{})[k]||{}).motivo||'';
const repMarcadas=sid=>Object.keys(S.att).filter(k=>S.att[k][sid]===3&&k.slice(0,10)>=TODAY).sort();
const membroDia=(a,tid,d)=>a.turmas.includes(tid)&&(!(a.dias_fixos||[]).length||a.dias_fixos.includes(pd(d).getDay()));
const membroK=(a,k)=>membroDia(a,k.slice(11),k.slice(0,10));
const diasFixosTxt=a=>(a.dias_fixos||[]).length?a.dias_fixos.slice().sort((x,y)=>((x+6)%7)-((y+6)%7)).map(d=>DIAS[d].toLowerCase()).join(' e '):'';
const plano=a=>{const v=valorEm(a,mesOf(TODAY)),ds=a.desc?` (−${a.desc}%)`:'';return a.tipo==='mensal'?`Mensal ${brl(v)}${ds}${diasFixosTxt(a)?` · ${a.dias_fixos.length}x por semana (${diasFixosTxt(a)})`:''} · vence dia ${a.venc}`:a.tipo==='pacote'?`Pacote ${a.aulasPacote} aulas ${brl(v)}${ds} · ${a.creditos} créditos`:`Avulsa ${brl(v)}/aula${ds}`};
const telOf=a=>{const t=(a.tel||(S.profs[a.conta_id]||{}).tel||'').replace(/\D/g,'');return t.length<=11?'55'+t:t};
const wa=(a,msg)=>`https://wa.me/${telOf(a)}?text=${encodeURIComponent(msg)}`;

const ICO={
  hoje:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6 9 17l-5-5"/></svg>',
  alunos:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M17 11a3 3 0 1 0 0-6M22 21c0-3-2-5-4-5.5"/></svg>',
  pag:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/></svg>',
  agenda:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/></svg>',
  painel:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  inicio:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 11 12 3l9 8v10H3z"/></svg>',
  evol:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m3 17 6-6 4 4 8-8M15 7h6v6"/></svg>',
  perfil:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>',
  medal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="15" r="6"/><path d="M8 3l2 6M16 3l-2 6"/></svg>'};
const ball=s=>`<img src="${logoSrc()}" width="${s+12}" height="${s+12}" alt="Logo" style="flex:none;border-radius:50%">`;

function shell(title,sub,content,tabs,cur){
  return `<header><div class="in">${ball(40)}<div><h1>${esc(title)}</h1><p>${esc(sub)}</p></div><span class="sp"></span><button class="ic" data-a="menu" aria-label="Menu">⋯</button></div></header>
  <main>${content}</main>
  <nav class="tabs">${tabs.map(([v,l,i])=>`<button data-a="nav" data-v="${v}" class="${cur===v?'on':''}">${ICO[i]}${l}</button>`).join('')}</nav>`;
}

/* ---------- PROFESSOR: HOJE ---------- */
function vHoje(){
  const ts=turmasDia(day);
  const cards=ts.map(t=>{
    const k=day+'|'+t.id,rec=S.att[k]||{},canc=S.sess[k]==='cancelada';
    const ids=[...new Set([...S.alunos.filter(a=>a.ativo&&membroK(a,k)).map(a=>a.id),...Object.keys(rec)])];
    const pres=ids.filter(i=>rec[i]===1).length;
    const outros=S.alunos.filter(a=>a.ativo&&!ids.includes(a.id)).sort((a,b)=>a.nome.localeCompare(b.nome));
    const comRep=outros.map(a=>({a,r:pendRep(a.id,day)})).filter(x=>x.r.length),semRep=outros.filter(a=>!comRep.some(x=>x.a===a));
    return `<section class="card turma"><div class="row"><div><h2>${t.hora} · ${esc(t.nivel)}${catBadge(t.categoria)}</h2><div class="mut">${esc(t.quadra)} · ${ids.length}/${t.vagas} alunos</div></div><span class="sp"></span>${canc?`<span class="chip bad">Cancelada${motivoOf(k)?' · '+esc(motivoOf(k)):''}</span>`:`<span class="big" style="font-size:32px">${pres}<span class="mut" style="font-size:18px"> presentes</span></span>`}</div>
    ${canc?'':`<div class="ppl">${ids.map(i=>{const a=A(i),v=rec[i];return `<button class="p s${v??'x'}" data-a="mark" data-k="${k}" data-s="${i}">${esc(a.nome)}<small>${S.rep[k+'|'+i]?`Repondo ${fmtD(S.rep[k+'|'+i].slice(0,10))}`:v===3?'Reposição marcada':v===1?'Presente':v===0?'Faltou':v===2?'Avisou no prazo':v===4?(ocupada(k,i)?'Liberou a vaga · ocupada':'Liberou a vaga'):a.turmas.includes(t.id)?'Toque para marcar':'Aula extra'}</small></button>`}).join('')}</div>
    <div class="row" style="margin-top:10px"><button class="btn sm pri" data-a="allpres" data-k="${k}">Todos presentes</button><span class="mut">Depois toque só em quem faltou.</span></div>`}
    <div class="row" style="margin-top:12px">${canc?'':`<select data-a="addsess" data-k="${k}" aria-label="Adicionar aluno nesta aula" style="flex:1;min-width:180px"><option value="">+ Colocar aluno de reposição ou extra…</option>${comRep.length?`<optgroup label="Com reposição pendente">${comRep.map(({a,r})=>`<option value="${a.id}">${esc(a.nome)} — repõe ${fmtD(r[0].slice(0,10))}</option>`).join('')}</optgroup>`:''}<optgroup label="Outros alunos (aula extra)">${semRep.map(a=>`<option value="${a.id}">${esc(a.nome)}</option>`).join('')}</optgroup></select>`}
    <button class="btn sm ${canc?'':'warn'}" data-a="${canc?'descancel':'cancel'}" data-k="${k}">${canc?'Desfazer cancelamento':'Cancelar aula'}</button></div></section>`;
  }).join('');
  return `<div class="daynav"><button class="btn" data-a="day" data-n="-1" aria-label="Dia anterior">‹</button><h2>${day===TODAY?'Hoje · ':''}${fmtD(day)}</h2><button class="btn" data-a="day" data-n="1" aria-label="Próximo dia">›</button></div>
  ${day!==TODAY?'<p style="text-align:center;margin-top:-6px"><button class="btn sm" data-a="day" data-n="0">Voltar para hoje</button></p>':''}
  ${cards||`<div class="card" style="text-align:center"><h2 style="font-size:26px">Sem aulas neste dia</h2><p class="mut">Use as setas para ir a outro dia.</p></div>`}
  <p class="mut">Toque no nome: presente → faltou → limpar.</p>`;
}

/* ---------- RELATOS DE TORNEIO ---------- */
const FUND2=['Saque','Smash','Voleio','Defesa','Curta','Posicionamento','Pontos decisivos'];
const NV={bem:['Foi bem','ok'],normal:['Normal','mid'],melhorar:['Precisa melhorar','bad']};
function relatoCard(r,prof){const a=A(r.sid),grp=k=>FUND2.filter(f=>r.notas[f]===k);
  return `<div class="card rel" style="margin-top:10px"><div class="row" style="gap:4px 10px"><b>${prof&&a?esc(a.nome)+' · ':''}${esc(r.camp||'Torneio')}</b><span class="sp"></span><span class="mut">${fmtD(r.data)}${r.conf?` · confiança ${r.conf}/5`:''}</span></div>
  ${grp('bem').length?`<div class="row" style="gap:6px;margin-top:8px"><span class="mut">Foi bem:</span>${grp('bem').map(f=>`<span class="chip ok">${f}</span>`).join('')}</div>`:''}
  ${grp('melhorar').length?`<div class="row" style="gap:6px;margin-top:6px"><span class="mut">Precisa melhorar:</span>${grp('melhorar').map(f=>`<span class="chip bad">${f}</span>`).join('')}</div>`:''}
  ${r.funcionou?`<p style="margin:8px 0 0"><b>Funcionou:</b> ${esc(r.funcionou)}</p>`:''}
  ${r.travou?`<p style="margin:6px 0 0"><b>Travou:</b> ${esc(r.travou)}</p>`:''}
  ${r.resposta?`<div class="plano"><b>Plano do professor</b><p style="margin:4px 0 0">${esc(r.resposta)}</p></div>`:''}
  ${prof?`<form class="fresp" data-id="${r.id}"><label for="rs${r.id}">${r.resposta?'Atualizar o plano':'Responder com um plano'}</label><textarea id="rs${r.id}" rows="2" placeholder="Ex.: esta semana, 20 smashes em ponto decisivo no fim do treino">${esc(r.resposta||'')}</textarea><button class="btn sm pri" style="margin-top:8px">${r.resposta?'Atualizar plano':'Enviar plano'}</button></form>`:r.resposta?'':'<p class="mut" style="margin:8px 0 0">Aguardando o plano do professor.</p>'}</div>`}
function sentiChart(sid,aval){const rs=(S.relatos||[]).filter(r=>r.sid===sid).sort((x,y)=>x.data.localeCompare(y.data)).slice(-8);if(!rs.length)return '';
  const col={bem:'var(--ok)',normal:'#d8c07a',melhorar:'var(--coral)'};
  return `<div class="card"><h3 style="font-size:22px">Como você se sentiu nos torneios</h3><p class="mut" style="margin:2px 0 10px">Cada bolinha é um torneio, do mais antigo ao mais recente. Verde: foi bem · amarelo: normal · laranja: precisa melhorar · vazia: não marcou.</p>
  ${FUND2.map(f=>`<div class="row" style="padding:6px 0;border-bottom:1px solid var(--line);flex-wrap:nowrap"><span style="width:8.5em;flex:none">${f}</span><span class="sp" style="display:flex;gap:6px">${rs.map(r=>`<i title="${esc(r.camp||'')}" style="width:18px;height:18px;border-radius:50%;flex:none;${col[r.notas[f]]?'background:'+col[r.notas[f]]:'border:2px solid var(--line)'}"></i>`).join('')}</span>${aval&&aval.notas&&aval.notas[f]?`<span class="mut" style="flex:none">prof.: ${aval.notas[f]}/5</span>`:''}</div>`).join('')}</div>`}
function fRelato(a,c){
  return `<div class="row"><h2>Como foi o seu jogo?</h2><span class="sp"></span><button class="btn sm" data-a="close">Fechar</button></div>
  <p class="mut">${c?esc(c.camp)+' · '+fmtD(c.data)+' · ':''}leva uns 30 segundos</p>
  <form id="frelato" data-id="${a.id}" data-c="${c?c.id:''}">
  ${FUND2.map((f,i)=>`<div class="fr"><span>${f}</span><div class="tri">${['bem','normal','melhorar'].map(k=>`<label class="t-${k}"><input type="radio" name="f${i}" value="${k}">${NV[k][0]}</label>`).join('')}</div></div>`).join('')}
  <label for="rf">O que funcionou? <span class="mut">(opcional)</span></label><textarea id="rf" rows="2" placeholder="Ex.: meu saque entrou bem, estava confiante no smash"></textarea>
  <label for="rt">O que travou? <span class="mut">(opcional)</span></label><textarea id="rt" rows="2" placeholder="Ex.: fiquei com medo de arriscar a curta no ponto decisivo"></textarea>
  <p class="mut" style="margin:4px 0 0">Dica: toque no microfone do teclado e fale, em vez de digitar.</p>
  <label>Sua confiança no torneio</label><div class="tri">${[1,2,3,4,5].map(n=>`<label><input type="radio" name="cf" value="${n}">${n}</label>`).join('')}</div>
  <div class="err" id="rerr"></div>
  <button class="btn pri" style="width:100%;margin-top:16px">Enviar relato</button></form>`;
}

/* ---------- PROFESSOR: ALUNOS ---------- */
let busca='',filtro='ativos';
const idadeTxt=a=>a.nasc?`${idade(a)} anos`:'';
function vAlunos(){
  if(alView==='grade')return vGrade();
  const q=busca.toLowerCase(),pend=S.alunos.filter(a=>a.status==='pendente');
  const list=S.alunos.filter(a=>a.status!=='pendente'&&(filtro==='ativos'?a.ativo:!a.ativo)&&a.nome.toLowerCase().includes(q)).sort((a,b)=>a.nome.localeCompare(b.nome));
  return `${pend.length?`<div class="card" style="border:2px solid var(--coral)"><h3 style="font-size:22px">Novos cadastros: ${pend.length}</h3><p class="mut" style="margin:2px 0 6px">Defina turma, plano e valor para liberar o aluno.</p><div class="list">${pend.map(a=>`<button class="it" data-a="aluno" data-id="${a.id}"><span class="av">${esc(ini(a.nome))}</span><span class="sp"><b>${esc(a.nome)}</b><span class="mut">${esc([idadeTxt(a),a.nivel,a.horarios].filter(Boolean).join(' · '))}</span></span><span class="chip mid">Aprovar</span></button>`).join('')}</div></div>`:''}
  <div class="row" style="margin-bottom:10px"><button class="btn sm pri" data-a="alv" data-v="lista">Lista de alunos</button><button class="btn sm" data-a="alv" data-v="grade">Grade do mês</button></div>
  <div class="row" style="margin-bottom:12px"><input id="busca" placeholder="Buscar aluno" value="${esc(busca)}" style="flex:1;min-width:160px"><select id="filtro" style="width:auto"><option value="ativos" ${filtro==='ativos'?'selected':''}>Ativos (${S.alunos.filter(a=>a.ativo).length})</option><option value="inativos" ${filtro!=='ativos'?'selected':''}>Inativos (${S.alunos.filter(a=>a.status==='inativo').length})</option></select><button class="btn pri" data-a="newaluno">+ Novo aluno</button></div>
  <div class="card list">${list.map(a=>{const s=stats(a.id);return `<button class="it" data-a="aluno" data-id="${a.id}"><span class="av">${esc(ini(a.nome))}</span><span class="sp"><b>${esc(a.nome)}</b><span class="mut">${a.turmas.map(t=>T(t)?tName(T(t)):'').filter(Boolean).join(' + ')||'Sem turma'} · ${esc(plano(a))}</span></span><span class="chip ${s.freq>=80?'ok':s.freq<60?'bad':''}">${s.freq}%</span></button>`}).join('')||'<p class="mut">Nenhum aluno aqui ainda. Mande o link do app para seus alunos se cadastrarem.</p>'}</div>`;
}
function infoCadastro(a){
  const c=S.profs[a.conta_id]||{},it=[['Idade',idadeTxt(a)],['Instagram',a.instagram],['Raquete',a.raquete],['Tempo de jogo',a.tempo_jogo],['Objetivo',a.objetivo],['Pode treinar',prefTxt(a)],['Horários que prefere (texto)',a.horarios],['Camiseta',a.camiseta],['Contato de emergência',a.emergencia],['Saúde',a.saude],['Como conheceu',a.como_conheceu]].filter(x=>x[1]);
  return `<div class="card" style="margin-top:12px">${a.foto?`<img data-sb="fotos" data-sp="${esc(a.foto)}" alt="Foto de ${esc(a.nome)}" style="width:84px;height:84px;border-radius:50%;object-fit:cover;float:right;margin-left:10px">`:''}
  <b>Conta de acesso</b><div class="mut">${c.id===me.id?'Cadastrado por você':`${esc(c.nome||'')} · ${esc(c.email||'')} · ${esc(c.tel||'')}`}</div>
  <div class="mut">Regulamento: ${c.aceite_regras?'aceito em '+fmtD(c.aceite_regras.slice(0,10)):'—'} · Uso de imagem: <b>${c.aceite_imagem?'autorizado':'não autorizado'}</b></div>
  ${it.map(([k,v])=>`<div style="margin-top:6px"><span class="mut">${k}:</span> ${esc(v)}</div>`).join('')}</div>`;
}
function fAluno(a){
  const n=!a;a=a||{id:'',nome:'',tel:'',nivel:'Iniciante',turmas:[],tipo:'mensal',valor:250,venc:10,aulasPacote:8,creditos:0,ativo:true,status:'ativo',conta_id:me.id,precos:[]};
  const pend=a.status==='pendente',s=n?null:stats(a.id),ev=n?[]:(S.evals[a.id]||[]),last=ev[ev.length-1];
  const contas=Object.values(S.profs).sort((x,y)=>(x.nome||'').localeCompare(y.nome||''));
  return `<div class="row"><h2>${n?'Novo aluno':esc(a.nome)}</h2><span class="sp"></span><button class="btn sm" data-a="close">Fechar</button></div>
  ${n?'':`${pend?'<p class="chip mid" style="margin-top:8px">Cadastro novo: defina turma, plano e valor e toque em Salvar e aprovar.</p>':`<div class="kpis" style="margin-top:12px"><div class="card"><div class="big">${s.p}</div><div class="mut">aulas presentes</div></div><div class="card"><div class="big">${s.freq}%</div><div class="mut">frequência</div></div><div class="card"><div class="big" style="font-size:26px">${s.last?fmtD(s.last):'—'}</div><div class="mut">última aula</div></div></div>`}
  <div class="row"><a class="btn sm" href="${wa(a,`Oi ${first(a.nome)}, tudo bem?`)}" target="_blank" rel="noopener">WhatsApp</a></div>${infoCadastro(a)}`}
  <form id="faluno" data-id="${a.id}" data-t="${a.tipo}">
  <label for="fn">Nome completo</label><input id="fn" required value="${esc(a.nome)}">
  <label for="ft">WhatsApp do aluno (DDD + número)</label><input id="ft" inputmode="tel" value="${esc(a.tel||'')}" placeholder="Se for criança, fica o do responsável">
  <label for="fnasc">Data de nascimento</label><input id="fnasc" type="date" value="${a.nasc||''}">
  <label for="fnv">Nível</label><select id="fnv">${['Iniciante','Intermediário','Avançado'].map(x=>`<option ${a.nivel===x?'selected':''}>${x}</option>`).join('')}</select>
  <label>Turmas</label><div class="chk">${S.turmas.filter(t=>t.tipo==='turma'||a.turmas.includes(t.id)).map(t=>`<label><input type="checkbox" name="tu" value="${t.id}" ${a.turmas.includes(t.id)?'checked':''}>${tName(t)} · ${esc(t.nivel)}${t.categoria?' · nível '+t.categoria:''}</label>`).join('')||'<span class="mut">Crie as turmas na aba Agenda.</span>'}</div>
  <label>Dias fixos <span class="mut">(mensalidade)</span></label><div class="chk">${[1,2,3,4,5,6,0].map(d=>`<label><input type="checkbox" name="dfx" value="${d}" ${(a.dias_fixos||[]).includes(d)?'checked':''}>${DIAS[d]}</label>`).join('')}</div>
  <p class="mut" style="margin:4px 0 0">Deixe tudo desmarcado se o aluno faz todos os dias da turma. Marque só os dias que ele faz quando a mensalidade tem menos aulas que a turma. Exemplo: só segunda, numa turma de segunda e quarta.</p>
  <label for="ftp">Forma de cobrança</label><select id="ftp"><option value="mensal" ${a.tipo==='mensal'?'selected':''}>Mensalidade</option><option value="pacote" ${a.tipo==='pacote'?'selected':''}>Pacote de aulas</option><option value="avulsa" ${a.tipo==='avulsa'?'selected':''}>Aula avulsa</option></select>
  <label for="fv">Valor deste aluno (R$) <span class="mut">— por mês, por pacote ou por aula, sem desconto</span></label><input id="fv" type="number" inputmode="decimal" min="0" value="${(()=>{const ps=(a.precos||[]).filter(x=>x.desde<=mesOf(TODAY)).sort((x,y)=>x.desde.localeCompare(y.desde));return ps.length?ps[ps.length-1].valor:a.valor})()}">
  <label for="fvd">Novo valor vale a partir de</label><input id="fvd" type="month" value="${mesOf(TODAY)}">
  ${n||!(a.precos||[]).length?'':`<p class="mut" style="margin:4px 0 0">Histórico: ${a.precos.slice().sort((x,y)=>y.desde.localeCompare(x.desde)).map(x=>`${brl(x.valor)} ${x.desde==='2000-01'?'(inicial)':'desde '+fmtM(x.desde).toLowerCase()}`).join(' · ')}</p>`}
  <label for="fds">Desconto família ou irmãos (%)</label><input id="fds" type="number" min="0" max="100" value="${a.desc||0}">
  <label for="fve">Dia de vencimento <span class="mut">(mensalidade)</span></label><input id="fve" type="number" min="1" max="28" value="${a.venc}">
  <label for="fap">Aulas no pacote <span class="mut">(pacote)</span></label><input id="fap" type="number" min="1" value="${a.aulasPacote||8}">
  <label for="fcr">Créditos de aula restantes <span class="mut">(pacote)</span></label><input id="fcr" type="number" value="${a.creditos||0}">
  <label for="fco">Conta de acesso no app</label><select id="fco">${contas.map(c=>`<option value="${c.id}" ${c.id===a.conta_id?'selected':''}>${c.id===me.id?'Minha conta (aluno sem app)':esc((c.nome||'Sem nome')+' · '+(c.email||''))}</option>`).join('')}</select>
  <p class="mut" style="margin:4px 0 0">Cadastrou um aluno por aqui? Quando a família criar a conta no app, escolha a conta dela acima para ela ver as aulas e pagamentos.</p>
  <div class="err" id="aerr"></div>
  <div class="row" style="margin-top:16px"><button class="btn pri">${pend?'Salvar e aprovar':'Salvar'}</button>${pend?`<button type="button" class="btn warn" data-a="recusar" data-id="${a.id}">Recusar cadastro</button>`:''}${n||pend?'':`<button type="button" class="btn warn" data-a="ativo" data-id="${a.id}">${a.ativo?'Inativar aluno':'Reativar aluno'}</button>`}</div></form>
  ${n||pend?'':`<h2 style="font-size:24px;margin-top:22px">Avaliação técnica</h2>
  <form id="feval" data-id="${a.id}">${FUND.map((f,i)=>{const v=last?last.notas[f]:3;return `<div class="score"><span>${f}</span><input type="range" min="1" max="5" value="${v}" id="ev${i}" aria-label="${f}"><b id="evo${i}">${v}</b></div>`}).join('')}
  <label for="evc">Comentário para o aluno</label><textarea id="evc" rows="2" placeholder="Ex.: melhorar a base no smash"></textarea>
  <button class="btn pri" style="margin-top:10px">Salvar avaliação</button></form>
  ${ev.slice().reverse().map(e=>`<div class="card" style="margin-top:10px"><b>${fmtD(e.data)}</b><div class="mut">${FUND.map(f=>`${f} ${e.notas[f]}`).join(' · ')}</div>${e.com?`<p style="margin:6px 0 0">${esc(e.com)}</p>`:''}</div>`).join('')}
  ${(()=>{const rs=(S.relatos||[]).filter(r=>r.sid===a.id);return rs.length?`<h2 style="font-size:24px;margin-top:22px">Relatos de torneio</h2>${sentiChart(a.id,last)}${rs.map(r=>relatoCard(r,true)).join('')}`:''})()}`}`;
}

/* ---------- PROFESSOR: PAGAMENTOS ---------- */
function vPag(){
  const rows=S.alunos.filter(a=>a.ativo).map(a=>({a,c:cobr(a,mes)}));
  const prev=rows.reduce((s,r)=>s+r.c.due,0),rec=S.pays.filter(p=>p.mes===mes&&p.status!=='analise').reduce((s,p)=>s+p.valor,0),ab=rows.reduce((s,r)=>s+r.c.falta,0);
  const ord={analise:0,atrasado:1,pendente:2,renovar:3,pago:4,ok:5};
  rows.sort((x,y)=>ord[x.c.st]-ord[y.c.st]||x.a.nome.localeCompare(y.a.nome));
  return `<div class="daynav"><button class="btn" data-a="mes" data-n="-1" aria-label="Mês anterior">‹</button><h2>${fmtM(mes)}</h2><button class="btn" data-a="mes" data-n="1" aria-label="Próximo mês">›</button></div>
  <div class="kpis"><div class="card"><div class="big" style="color:var(--ok)">${brl(rec)}</div><div class="mut">recebido no mês</div></div><div class="card"><div class="big" style="color:var(--coral)">${brl(ab)}</div><div class="mut">em aberto</div></div><div class="card"><div class="big">${brl(prev)}</div><div class="mut">previsto (mensal + avulsas)</div></div></div>
  <div class="card list">${rows.map(({a,c})=>`<div class="it"><span class="av">${esc(ini(a.nome))}</span><span class="sp"><b>${esc(a.nome)}</b><span class="mut">${esc(plano(a))}${a.tipo==='avulsa'?` · ${stats(a.id,mes).p} aulas no mês`:''}${c.pago?` · pago ${brl(c.pago)}`:''}</span><span style="display:block;margin-top:4px">${CH[c.st]}${c.falta?` <b>${brl(c.falta)}</b>`:''}</span></span>
  <span class="row" style="justify-content:flex-end">${c.st==='atrasado'||c.st==='pendente'?`<a class="btn sm" target="_blank" rel="noopener" href="${wa(a,`Oi ${first(a.nome)}! Passando para lembrar do pagamento das aulas de beach tennis de ${fmtM(mes).toLowerCase()}: ${brl(c.falta)}. Pix: ${S.cfg.pix}. Obrigado!`)}">Cobrar</a><button class="btn sm pri" data-a="pay" data-id="${a.id}">Recebi</button>`:''}${a.tipo==='pacote'?`<button class="btn sm ${c.st==='renovar'?'pri':''}" data-a="renovar" data-id="${a.id}">+ Pacote</button>`:''}${c.anal?`<button class="btn sm pri" data-a="pays" data-id="${a.id}">Conferir</button>`:c.pago?`<button class="btn sm" data-a="pays" data-id="${a.id}">Detalhes${S.pays.some(p=>p.sid===a.id&&p.mes===mes&&p.comp)?' · com comprovante':''}</button>`:''}</span></div>`).join('')}</div>
  <p class="mut">Toque em "Recebi" para registrar o pagamento com o comprovante. Em "Detalhes" você vê, anexa ou exclui comprovantes.</p>`;
}

/* ---------- PROFESSOR: AGENDA ---------- */
function vAgenda(){
  return `<div class="row" style="margin-bottom:12px"><h2 style="font-size:28px">Turmas e horários</h2><span class="sp"></span><button class="btn pri" data-a="newturma">+ Nova turma</button></div>
  <div class="card" style="border:2px dashed var(--sea)"><div class="row"><div class="sp"><b>Agenda pública</b><div class="mut">Horários com vaga que você liberou aparecem para quem tiver o link, sem precisar de conta.</div></div><button class="btn sm pri" data-a="link" data-u="agenda">Copiar link</button><a class="btn sm" href="./?agenda" target="_blank" rel="noopener">Ver</a></div>${pendenciasHtml()}</div>
  ${postCard()}
  ${extrasCard()}
  ${[1,2,3,4,5,6,0].map(d=>{const ts=S.turmas.filter(t=>t.dias.includes(d)&&t.tipo!=='extra').sort((a,b)=>a.hora.localeCompare(b.hora));if(!ts.length)return'';return `<div class="card"><h3 style="font-size:22px">${['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'][d]}</h3><div class="list">${ts.map(t=>{const n=S.alunos.filter(a=>a.ativo&&a.turmas.includes(t.id)).length,lv=t.tipo==='livre';return `<button class="it" data-a="turma" data-id="${t.id}" ${lv?'style="border:2px dashed var(--line);border-radius:14px;padding:12px"':''}><span class="av" style="border-radius:12px;${lv?'background:var(--bg);color:var(--sea);border:2px dashed var(--sea)':''}">${t.hora.slice(0,2)}h</span><span class="sp"><b>${t.hora} · ${esc(t.nivel)}${catBadge(t.categoria)}</b><span class="mut">${lv?'Horário livre':esc(t.quadra||'')}${t.publico_alvo?' · '+esc(t.publico_alvo):''}${t.publico?' · na agenda pública':''}</span>${t.publico&&!lv?`<span style="display:block;margin-top:4px"><span class="chip ok">Vaga aberta${t.vaga_cat?' · nível '+t.vaga_cat:''}${t.vaga_genero?' · '+esc(t.vaga_genero):''}${t.vaga_qtd?' · '+t.vaga_qtd:''}</span></span>`:''}${lv?'':`<span class="bar" style="display:block;margin-top:6px"><i style="width:${Math.min(100,100*n/t.vagas)}%;${n>=t.vagas?'background:var(--coral)':''}"></i></span>`}</span>${lv?'<span class="chip mid">Livre</span>':`<span class="chip ${n>=t.vagas?'bad':''}">${n}/${t.vagas}</span>`}</button>`}).join('')}</div></div>`}).join('')}`;
}
function fTurma(t){
  const n=!t;t=t||{id:'',dias:[],hora:'18:00',nivel:'',quadra:'Quadra 1',vagas:6,categoria:'',tipo:'turma',publico:false};
  const al=n?[]:S.alunos.filter(a=>a.ativo&&a.turmas.includes(t.id));
  return `<div class="row"><h2>${n?'Nova turma':tName(t)}</h2><span class="sp"></span><button class="btn sm" data-a="close">Fechar</button></div>
  <form id="fturma" data-id="${t.id}"><label>Tipo</label><div class="tri"><label class="t-cat"><input type="radio" name="tt" value="turma" ${t.tipo!=='livre'?'checked':''}>Turma</label><label class="t-cat"><input type="radio" name="tt" value="livre" ${t.tipo==='livre'?'checked':''}>Horário livre</label></div>
  <p class="mut" style="margin:4px 0 0">Horário livre é um horário seu sem alunos, aberto para novos alunos ou aula experimental. Ele não aparece na Presença.</p>
  <label>Dias</label><div class="chk">${[1,2,3,4,5,6,0].map(d=>`<label><input type="checkbox" name="dd" value="${d}" ${t.dias.includes(d)?'checked':''}>${DIAS[d]}</label>`).join('')}</div>
  <label for="th">Horário</label><input id="th" type="time" value="${t.hora}">
  <label for="tn">Nome da turma</label><input id="tn" value="${esc(t.nivel)}" placeholder="Ex.: Turma da noite, Kids, Feminino">
  <label>Nível da turma</label><div class="tri">${CATS.map(([c,l])=>`<label class="t-cat"><input type="radio" name="tc" value="${c}" ${t.categoria===c?'checked':''}>${l}</label>`).join('')}</div>
  <p class="mut" style="margin:4px 0 0">D é o mais iniciante e A o mais avançado.</p>
  <label for="tpa">Público da turma</label><select id="tpa">${[['','Escolha'],['Misto','Misto (homens e mulheres)'],['Feminino','Feminino'],['Masculino','Masculino'],['Kids','Kids'],['Adolescentes','Adolescentes']].map(([v,l])=>`<option value="${v}" ${(t.publico_alvo||'')===v?'selected':''}>${l}</option>`).join('')}</select>
  <label for="tdu">Duração da aula (minutos)</label><input id="tdu" type="number" min="15" max="240" step="5" value="${t.duracao||''}" placeholder="Ex.: 60">
  <label for="tq">Quadra</label><input id="tq" value="${esc(t.quadra)}">
  <label style="display:flex;gap:10px;align-items:flex-start;font-weight:500;margin:14px 0 0"><input type="checkbox" id="tdiv" ${t.divulgar?'checked':''} style="width:22px;min-height:22px;flex:none;margin-top:2px"><span><b>Abrir turma: divulgar no post de horários</b> <span class="mut">(entra na arte de Stories gerada em Agenda)</span></span></label>
  <div class="card" style="margin-top:14px;background:var(--bg)">
  <label style="display:flex;gap:10px;align-items:flex-start;font-weight:500;margin:0"><input type="checkbox" id="tpub" ${t.publico?'checked':''} style="width:22px;min-height:22px;flex:none;margin-top:2px"><span><b id="tpubl">${t.tipo==='livre'?'Mostrar na agenda pública':'Tenho vaga disponível nesta turma'}</b> <span class="mut">(aparece na agenda pública para quem tem o link chamar você no WhatsApp)</span></span></label>
  <div id="vagabox" style="${t.publico?'':'display:none'}">
  <label for="vq">Quantas vagas anunciar</label><input id="vq" type="number" min="1" value="${t.vaga_qtd||''}" placeholder="Automático: vagas que sobram na turma">
  <label>Nível da vaga</label><div class="tri"><label class="t-cat"><input type="radio" name="vc" value="" ${!t.vaga_cat?'checked':''}>Igual à turma</label>${['D','C','B','A'].map(c=>`<label class="t-cat"><input type="radio" name="vc" value="${c}" ${t.vaga_cat===c?'checked':''}>${c}</label>`).join('')}</div>
  <label for="vg">Para quem é a vaga</label><select id="vg">${[['','Qualquer pessoa'],['Feminino','Feminino'],['Masculino','Masculino'],['Misto','Misto'],['Kids','Kids'],['Adolescentes','Adolescentes']].map(([v,l])=>`<option value="${v}" ${(t.vaga_genero||'')===v?'selected':''}>${l}</option>`).join('')}</select>
  </div></div>
  <label for="tv">Vagas</label><input id="tv" type="number" min="1" value="${t.vagas}">
  <div class="row" style="margin-top:16px"><button class="btn pri">Salvar</button>${n?'':`<button type="button" class="btn warn" data-a="delturma" data-id="${t.id}">Excluir turma</button>`}</div></form>
  ${n?'':`<h3 style="font-size:22px;margin-top:20px">Alunos (${al.length}/${t.vagas})</h3><div class="list">${al.map(a=>`<button class="it" data-a="aluno" data-id="${a.id}"><span class="av">${esc(ini(a.nome))}</span><b>${esc(a.nome)}</b></button>`).join('')||'<p class="mut">Nenhum aluno ainda. Inclua pela ficha do aluno.</p>'}</div>`}`;
}

/* ---------- PROFESSOR: PAINEL ---------- */
function vPainel(){
  const m=mesOf(TODAY),at=S.alunos.filter(a=>a.ativo);
  const aulas=Object.keys(S.sess).filter(k=>k.startsWith(m)&&k.slice(0,10)<=TODAY&&S.sess[k]==='ok'&&Object.values(S.att[k]||{}).includes(1)).length;
  const canc=Object.keys(S.sess).filter(k=>k.startsWith(m)&&S.sess[k]==='cancelada').length;
  const rec=S.pays.filter(p=>p.mes===m&&p.status!=='analise').reduce((s,p)=>s+p.valor,0);
  const ab=at.reduce((s,a)=>s+cobr(a,m).falta,0);
  const st=at.map(a=>({a,s:stats(a.id)}));
  const freq=Math.round(st.reduce((x,y)=>x+y.s.freq,0)/(st.length||1));
  const lim=addD(TODAY,-14);
  const sum=st.filter(x=>!x.s.last||x.s.last<lim);
  const pac=at.filter(a=>a.tipo==='pacote'&&a.creditos<=2);
  const tipos=[['mensal','Mensalidade'],['pacote','Pacote'],['avulsa','Avulsa']].map(([k,l])=>[l,at.filter(a=>a.tipo===k).length]);
  const tf=S.turmas.filter(t=>t.tipo==='turma').map(t=>{let p=0,f=0;for(const k in S.att){if(!k.endsWith('|'+t.id)||!k.startsWith(m)||S.sess[k]!=='ok')continue;for(const v of Object.values(S.att[k]))v===1?p++:f++}return[tName(t)+' · '+t.nivel,p+f?Math.round(100*p/(p+f)):0]});
  const bars=(arr,max,suf='')=>arr.map(([l,v])=>`<div style="margin:8px 0"><div class="row"><span>${esc(l)}</span><span class="sp"></span><b>${v}${suf}</b></div><div class="bar"><i style="width:${max?100*v/max:0}%"></i></div></div>`).join('');
  return `${painelTopo(m,at)}
  ${(()=>{const cnt={A:0,B:0,C:0,D:0,'':0};at.forEach(a=>cnt[catAluno(a)]++);const tot=at.length;if(!tot||!S.turmas.some(t=>t.categoria))return '';
    const rows=['D','C','B','A'].map(c=>`<div style="margin:8px 0"><div class="row"><span>${catBadge(c)} <span style="margin-left:4px">Nível ${c}${c==='D'?' · iniciante':c==='A'?' · avançado':''}</span></span><span class="sp"></span><b>${cnt[c]} aluno${cnt[c]===1?'':'s'} · ${Math.round(100*cnt[c]/tot)}%</b></div><div class="bar"><i class="bc-${c}" style="width:${100*cnt[c]/tot}%"></i></div></div>`).join('');
    const pts=at.reduce((x,a)=>x+(RANKC[catAluno(a)]||0),0),nCat=tot-cnt[''],media=nCat?pts/nCat:0,ml=media?['D','D','C','B','A'][Math.round(media)]:'—';
    return `<div class="card"><h3 style="font-size:22px">Nível geral dos alunos</h3><p class="mut" style="margin:2px 0 6px">Pelo nível da turma de cada aluno (se estiver em mais de uma, conta a mais avançada). Média da turma: <b>nível ${ml}</b>.</p>${rows}${cnt['']?`<p class="mut" style="margin:6px 0 0">${cnt['']} aluno(s) em turma sem nível definido.</p>`:''}</div>`})()}
  ${(()=>{const rs=(S.relatos||[]).filter(r=>r.data>=addD(TODAY,-120));if(!rs.length)return '';const mel=FUND2.map(f=>[f,rs.filter(r=>r.notas[f]==='melhorar').length]).filter(x=>x[1]).sort((x,y)=>y[1]-x[1]),bem=FUND2.map(f=>[f,rs.filter(r=>r.notas[f]==='bem').length]).filter(x=>x[1]).sort((x,y)=>y[1]-x[1]);
    return `<div class="card"><h3 style="font-size:22px">O que a turma sente nos torneios</h3><p class="mut" style="margin:2px 0 6px">${rs.length} relato${rs.length>1?'s':''} nos últimos 4 meses. Use para escolher o tema dos treinos.</p>${mel.length?`<b>Precisa melhorar</b>${bars(mel,Math.max(...mel.map(x=>x[1])),' aluno(s)')}`:''}${bem.length?`<b style="display:block;margin-top:12px">Está indo bem</b>${bars(bem,Math.max(...bem.map(x=>x[1])),' aluno(s)')}`:''}</div>`})()}
  <div class="card"><h3 style="font-size:22px">Frequência por turma no mês</h3>${bars(tf,100,'%')}</div>
  <div class="card"><h3 style="font-size:22px">Alunos por forma de cobrança</h3>${bars(tipos,at.length)}</div>
  ${(()=>{const mm=TODAY.slice(5,7),an=at.filter(a=>a.nasc&&a.nasc.slice(5,7)===mm).sort((x,y)=>x.nasc.slice(8).localeCompare(y.nasc.slice(8)));return `<div class="card"><h3 style="font-size:22px">Aniversariantes do mês</h3>${an.map(a=>`<div class="row" style="padding:6px 0"><b style="width:3em">${a.nasc.slice(8)}/${mm}</b><span class="sp">${esc(a.nome)} <span class="mut">${idade(a)+(a.nasc.slice(5)>TODAY.slice(5)?1:0)} anos</span></span><a class="btn sm" target="_blank" rel="noopener" href="${wa(a,`Parabéns, ${first(a.nome)}! Muita saúde, alegria e muitos pontos na quadra. Feliz aniversário! 🎾🎉`)}">Parabéns</a></div>`).join('')||'<p class="mut">Ninguém faz aniversário este mês.</p>'}</div>`})()}
  ${(()=>{const c={};at.forEach(a=>{if(a.raquete)c[a.raquete]=(c[a.raquete]||0)+1});const arr=Object.entries(c).sort((x,y)=>y[1]-x[1]),tot=arr.reduce((x,y)=>x+y[1],0);return `<div class="card"><h3 style="font-size:22px">Raquetes dos alunos</h3><p class="mut" style="margin:2px 0 6px">${tot} de ${at.length} alunos informaram. Use para conversar com marcas e patrocinadores.</p>${arr.length?bars(arr.map(([k,v])=>[k,Math.round(100*v/tot)]),100,'%'):'<p class="mut">Ainda sem respostas.</p>'}</div>`})()}`;
}

/* ---------- ALUNO ---------- */
function gam(a){
  const s=stats(a.id);
  let cedo=0;for(const k in S.att){if(S.sess[k]==='ok'&&S.att[k][a.id]===1){const t=T(k.slice(11));if(t&&t.hora<'07:00')cedo++}}
  const prevM=addM(mesOf(TODAY),-1),pm=stats(a.id,prevM);
  let streak=0;for(let w=0;w<20;w++){const end=addD(TODAY,-7*w),ini2=addD(end,-6);let ok=false;for(const k in S.att){const d=k.slice(0,10);if(d>=ini2&&d<=end&&S.att[k][a.id]===1){ok=true;break}}if(ok)streak++;else if(w>0)break}
  const cq=S.conq.filter(c=>c.sid===a.id&&c.status!=='pendente');
  const nRel=(S.relatos||[]).filter(r=>r.sid===a.id).length;
  const M=[['Primeira aula',s.p>=1],['10 aulas',s.p>=10],['25 aulas',s.p>=25],['Mês perfeito',pm.p>=4&&pm.f===0],['Madrugador',cedo>=5],['Em chamas',streak>=4],['Competidor',cq.length>0],['Pódio',cq.some(c=>rank(c.col)<=3)],['Autoavaliação',nRel>=3]];
  const xp=s.p*10+M.filter(m=>m[1]).length*50+cq.reduce((x,c)=>x+(XPC[c.col]||30),0)+nRel*40;
  const lv=xp<200?['Bronze',200]:xp<400?['Prata',400]:xp<700?['Ouro',700]:['Diamante',xp];
  return{s,M,xp,lv,streak};
}

/* ---------- CONQUISTAS: ARTES ---------- */
const COLS=['Campeão','Campeã','Vice-campeão','Vice-campeã','3º lugar','Semifinal','Quartas de final','Oitavas de final','Fase de grupos','Participação'];
const XPC={'Campeão':150,'Campeã':150,'Vice-campeão':100,'Vice-campeã':100,'3º lugar':75,'Semifinal':50,'Quartas de final':40,'Oitavas de final':35,'Fase de grupos':30,'Participação':30};
function rank(c){return c.startsWith('Camp')?1:c.startsWith('Vice')?2:c==='3º lugar'?3:c==='Semifinal'?4:c==='Quartas de final'?5:c==='Oitavas de final'?6:c==='Fase de grupos'?7:9}
const BADGE=c=>['','1º','2º','3º','SF','QF'][rank(c)]||'';
const MODELS=['Destaque','Revista','Placar','Diagonal'];
const autoModel=c=>({1:4,2:1,3:3}[rank(c.col)]||2);
const modelOf=c=>c.modelo||autoModel(c);
const fmtLong=s=>{const d=pd(s);return `${d.getDate()} de ${MESN[d.getMonth()].toLowerCase()} de ${d.getFullYear()}`};
const imgCache={};
function loadImg(src){return imgCache[src]||(imgCache[src]=new Promise((res,rej)=>{const i=new Image();if(/^https?:/.test(src))i.crossOrigin='anonymous';i.onload=()=>res(i);i.onerror=rej;i.src=src}))}
let fontsOk=null;
const fontsReady=()=>fontsOk||(fontsOk=Promise.all(['800 80px "Barlow Condensed"','700 40px "Barlow Condensed"','600 40px Barlow'].map(f=>document.fonts?.load(f).catch(()=>0))).catch(()=>0));
function placeholder(){
  const c=document.createElement('canvas');c.width=900;c.height=1100;const x=c.getContext('2d');
  let g=x.createLinearGradient(0,0,0,1100);g.addColorStop(0,'#5bb4e5');g.addColorStop(.6,'#0a5a8a');x.fillStyle=g;x.fillRect(0,0,900,1100);
  x.fillStyle='#e9d3a6';x.fillRect(0,760,900,340);x.strokeStyle='#ffffffaa';x.lineWidth=6;x.beginPath();x.moveTo(0,640);x.lineTo(900,640);x.stroke();
  for(let i=0;i<900;i+=30){x.beginPath();x.moveTo(i,560);x.lineTo(i,640);x.lineWidth=2;x.stroke()}
  x.fillStyle='#073a5a';x.beginPath();x.arc(450,330,85,0,7);x.fill();
  x.beginPath();x.moveTo(330,1100);x.quadraticCurveTo(320,470,450,450);x.quadraticCurveTo(580,470,570,1100);x.fill();
  x.save();x.translate(640,330);x.rotate(.5);x.beginPath();x.ellipse(0,0,70,95,0,0,7);x.fill();x.fillRect(-12,90,24,140);x.restore();
  x.fillStyle='#e4f53a';x.beginPath();x.arc(700,170,34,0,7);x.fill();
  x.fillStyle='#ffffffcc';x.font='600 30px Barlow,sans-serif';x.textAlign='center';x.fillText('Foto do aluno',450,1040);
  return c;
}
let PH=null;
async function photoOf(c){if(c.foto){try{return await loadImg(/^data:/.test(c.foto)?c.foto:await signed('fotos',c.foto))}catch(e){}}return PH||(PH=placeholder())}
function cover(x,img,X,Y,W,H){const iw=img.width,ih=img.height,s=Math.max(W/iw,H/ih),sw=W/s,sh=H/s;x.drawImage(img,(iw-sw)/2,(ih-sh)*.3,sw,sh,X,Y,W,H)}
function fit(x,t,maxW,size,w=800,fam='"Barlow Condensed"'){let s=size;for(;s>14;s-=2){x.font=`${w} ${s}px ${fam},sans-serif`;if(x.measureText(t).width<=maxW)break}return s}
function rr(x,X,Y,W,H,r){x.beginPath();x.roundRect?x.roundRect(X,Y,W,H,r):x.rect(X,Y,W,H)}
async function drawLogo(x,X,Y,h,align,pill){
  let w,img=null;try{img=await loadImg(logoSrc())}catch(e){}
  if(img&&img.width===img.height){const d=h*2.2,L=align==='right'?X-d:align==='center'?X-d/2:X;x.save();x.shadowColor='#0006';x.shadowBlur=18;x.drawImage(img,L,Y-h*.25,d,d);x.restore();return}
  const nm='PROF. '+first(S.cfg.prof).toUpperCase();
  if(img){w=Math.min(img.width*h/img.height,h*3.2)}else{x.font=`800 ${h*.42}px "Barlow Condensed",sans-serif`;w=h+16+Math.max(x.measureText(nm).width,x.measureText('BEACH TENNIS').width*.85)}
  const p=pill?h*.22:0,L=align==='right'?X-w-2*p:align==='center'?X-w/2-p:X;
  if(pill){x.fillStyle='#fff';rr(x,L,Y-p,w+2*p,h+2*p,(h+2*p)/2);x.fill()}
  const lx=L+p;
  if(img){const ih=w*img.height/img.width;x.drawImage(img,lx,Y+(h-ih)/2,w,ih)}
  else{x.fillStyle='#e4f53a';x.beginPath();x.arc(lx+h/2,Y+h/2,h/2,0,7);x.fill();x.strokeStyle='#fff';x.lineWidth=h*.06;x.beginPath();x.arc(lx+h*.05,Y+h/2,h*.42,-1,1);x.stroke();x.beginPath();x.arc(lx+h*.95,Y+h/2,h*.42,2.14,4.14);x.stroke();
    x.fillStyle=pill?'#073a5a':'#fff';x.textAlign='left';x.textBaseline='alphabetic';x.font=`800 ${h*.42}px "Barlow Condensed",sans-serif`;x.fillText(nm,lx+h+16,Y+h*.48);x.font=`700 ${h*.3}px "Barlow Condensed",sans-serif`;x.globalAlpha=.75;x.fillText('BEACH TENNIS',lx+h+16,Y+h*.86);x.globalAlpha=1}
}
async function art(c,fmt,m){
  await fontsReady();
  const W=1080,H=fmt==='story'?1920:1350,st=fmt==='story';
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');
  const img=await photoOf(c),a={nome:c.nome};
  const T=c.col.toUpperCase(),N=a?a.nome:'Aluno',C=c.camp.toUpperCase(),SUB=[c.cat,fmtLong(c.data)].filter(Boolean).join(' · '),D=c.dupla?'Dupla com '+c.dupla:'';
  const Y='#ffd23f',DEEP='#16365f',SEA='#0f8a9b',COR='#f5891f',SAND='#f7eedc';
  const txt=(t,X,Yb,size,col,w=800,al='left',fam='"Barlow Condensed"',maxW=W-120)=>{x.textAlign=al;x.textBaseline='alphabetic';fit(x,t,maxW,size,w,fam);x.fillStyle=col;x.fillText(t,X,Yb)};
  if(m===1){
    cover(x,img,0,0,W,H);
    const g=x.createLinearGradient(0,H*.4,0,H);g.addColorStop(0,'#04141f00');g.addColorStop(.55,'#04141fcc');g.addColorStop(1,'#04141ff2');x.fillStyle=g;x.fillRect(0,0,W,H);
    await drawLogo(x,60,st?150:60,90,'left',true);
    const b=H-(st?300:100);
    txt(SUB+(D?'  ·  '+D:''),60,b,34,'#ffffffcc',600,'left','Barlow');
    txt(C,60,b-62,54,Y,700);
    txt(N.toUpperCase(),60,b-140,78,'#fff');
    txt(T,60,b-235,190,Y);
  }else if(m===2){
    x.fillStyle=SAND;x.fillRect(0,0,W,H);
    const ph=H*(st?.58:.56),py=st?190:70;
    x.fillStyle=DEEP;x.fillRect(94,py+24,916,ph);x.save();rr(x,70,py,916,ph,0);x.clip();cover(x,img,70,py,916,ph);x.restore();
    const bd=BADGE(c.col);if(bd){x.fillStyle=COR;x.beginPath();x.arc(940,py+40,110,0,7);x.fill();x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';fit(x,bd,170,110);x.fillText(bd,940,py+48);x.textBaseline='alphabetic'}
    x.fillStyle=COR;x.fillRect(70,py+ph+60,120,12);
    let yy=py+ph+200;txt(T,70,yy,160,DEEP);
    yy+=80;txt(N.toUpperCase(),70,yy,66,SEA);
    yy+=62;txt(C,70,yy,48,DEEP,700);
    yy+=50;txt(SUB,70,yy,32,'#5a6870',600,'left','Barlow',W-420);
    if(D){yy+=44;txt(D,70,yy,32,'#5a6870',600,'left','Barlow',W-420)}
    await drawLogo(x,100,py+30,80,'left',true);
  }else if(m===3){
    x.fillStyle=DEEP;x.fillRect(0,0,W,H);
    x.strokeStyle='#ffffff14';x.lineWidth=6;x.strokeRect(60,60,W-120,H-120);x.beginPath();x.moveTo(60,H/2);x.lineTo(W-60,H/2);x.stroke();x.strokeRect(220,60,W-440,H-120);
    await drawLogo(x,W/2,st?160:110,84,'center',true);
    const cy=st?760:610,r=st?330:270;
    x.fillStyle=Y;x.beginPath();x.arc(W/2,cy,r+22,0,7);x.fill();
    x.save();x.beginPath();x.arc(W/2,cy,r,0,7);x.clip();cover(x,img,W/2-r,cy-r,2*r,2*r);x.restore();
    const bd=BADGE(c.col);
    if(bd){x.fillStyle=COR;rr(x,W/2-110,cy+r-40,220,130,24);x.fill();x.fillStyle='#fff';x.textAlign='center';fit(x,bd,190,120);x.fillText(bd,W/2,cy+r+70)}
    let yy=cy+r+(st?270:230);
    txt(T,W/2,yy,140,'#fff',800,'center');
    yy+=78;txt(N.toUpperCase(),W/2,yy,66,Y,800,'center');
    yy+=64;txt(C,W/2,yy,46,'#fff',700,'center');
    yy+=50;txt(SUB+(D?' · '+D:''),W/2,yy,30,'#ffffffb0',600,'center','Barlow');
  }else{
    cover(x,img,0,0,W,H);
    const b=st?.56:.6,k=H*.08;
    x.fillStyle=Y;x.beginPath();x.moveTo(0,H*b);x.lineTo(W,H*b-k);x.lineTo(W,H*(b+.2)-k);x.lineTo(0,H*(b+.2));x.fill();
    x.fillStyle=DEEP;x.beginPath();x.moveTo(0,H*(b+.2));x.lineTo(W,H*(b+.2)-k);x.lineTo(W,H);x.lineTo(0,H);x.fill();
    x.fillStyle=COR;x.beginPath();x.moveTo(0,H*(b+.2));x.lineTo(W,H*(b+.2)-k);x.lineTo(W,H*(b+.2)-k+14);x.lineTo(0,H*(b+.2)+14);x.fill();
    x.save();x.translate(60,H*b);x.rotate(Math.atan2(-k,W));
    txt(T,0,H*(st?.105:.115),st?170:150,'#10222f',800,'left','"Barlow Condensed"',W-140);
    txt(N.toUpperCase(),0,H*(st?.16:.175),st?66:60,DEEP,800,'left','"Barlow Condensed"',W-140);x.restore();
    const yy=H*(b+.2)+(st?120:115);
    txt(C,60,yy,50,'#fff',700);
    txt(SUB+(D?' · '+D:''),60,yy+52,30,'#ffffffb0',600,'left','Barlow');
    await drawLogo(x,W-60,st?150:60,86,'right',true);
  }
  return cv;
}
const thumbs={};
async function thumb(c,fmt,m){const k=[c.id,fmt,m,c.foto?c.foto.length:0,S.cfg.logo?S.cfg.logo.length:0,c.col,c.camp,c.cat,c.data,c.dupla,c.sid,S.cfg.prof].join('|');if(thumbs[k])return thumbs[k];
  const cv=await art(c,fmt,m),s=document.createElement('canvas');s.width=360;s.height=Math.round(360*cv.height/cv.width);s.getContext('2d').drawImage(cv,0,0,s.width,s.height);return thumbs[k]=s.toDataURL('image/jpeg',.8)}
function fillThumbs(root=document){root.querySelectorAll('img[data-thumb]').forEach(async im=>{if(im.dataset.done)return;im.dataset.done=1;const c=S.conq.find(q=>q.id===im.dataset.thumb);if(!c)return;try{im.src=await thumb(c,im.dataset.f||'post',+im.dataset.m||modelOf(c))}catch(e){}})}
const cqCard=c=>{const a={nome:c.nome};return `<button class="cq" data-a="verarte" data-id="${c.id}"><img data-thumb="${c.id}" data-f="post" alt="Arte da conquista de ${esc(a?a.nome:'')}"><b>${esc(c.col)} · ${esc(a?a.nome:'')}</b><span class="mut">${esc(c.camp)} · ${fmtD(c.data)}</span></button>`};

/* ---------- PROFESSOR: EVENTOS ---------- */
let evTab='conq';
function campList(prof){
  const fut=S.camps.filter(k=>k.data>=TODAY).sort((a,b)=>a.data.localeCompare(b.data)),pas=S.camps.filter(k=>k.data<TODAY).sort((a,b)=>b.data.localeCompare(a.data));
  const one=k=>{const d=pd(k.data),msg=`🎾 Próximo campeonato: ${k.nome}\n📅 ${fmtLong(k.data)}${k.local?`\n📍 ${k.local}`:''}${k.cupom?`\n🎟️ Cupom para alunos: ${k.cupom}${k.desconto?` (${k.desconto})`:''}`:''}${/^https:\/\//.test(k.link)?`\nInscrições: ${k.link}`:''}`;
    return `<div class="camp" style="padding:12px 0;border-bottom:1px solid var(--line)"><div class="dt">${MESES[d.getMonth()]}<span>${d.getDate()}</span></div><div class="sp"><b style="font-size:18px">${esc(k.nome)}</b><div class="mut">${DIAS[d.getDay()]}${k.local?' · '+esc(k.local):''}</div>${k.obs?`<div class="mut">${esc(k.obs)}</div>`:''}
    ${k.cupom?`<div class="row" style="margin-top:8px"><span class="cupom">${esc(k.cupom)}</span>${k.desconto?`<span class="mut">${esc(k.desconto)}</span>`:''}<button class="btn sm" data-a="copy" data-t="${esc(k.cupom)}">Copiar cupom</button></div>`:''}
    <div class="row" style="margin-top:8px">${/^https:\/\//.test(k.link)?`<a class="btn sm" href="${esc(k.link)}" target="_blank" rel="noopener">Inscrições</a>`:''}${prof?`<a class="btn sm" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">Avisar no grupo</a><button class="btn sm" data-a="editcamp" data-id="${k.id}">Editar</button>`:''}</div></div></div>`};
  return (fut.map(one).join('')||'<p class="mut">Nenhum campeonato marcado por enquanto.</p>')+(prof&&pas.length?`<details style="margin-top:10px"><summary class="mut">Já aconteceram (${pas.length})</summary>${pas.map(one).join('')}</details>`:'');
}
function vEventos(){
  const semResp=(S.relatos||[]).filter(r=>!r.resposta).length;
  const seg=`<div class="seg"><button data-a="evtab" data-v="conq" class="${evTab==='conq'?'on':''}">Conquistas</button><button data-a="evtab" data-v="rel" class="${evTab==='rel'?'on':''}">Relatos${semResp?` (${semResp})`:''}</button><button data-a="evtab" data-v="camps" class="${evTab==='camps'?'on':''}">Campeonatos</button></div>`;
  if(evTab==='rel'){const rs=(S.relatos||[]).slice().sort((x,y)=>(!!x.resposta-!!y.resposta)||y.data.localeCompare(x.data));return seg+`<h2 style="font-size:28px;margin-bottom:6px">Relatos de torneio</h2><p class="mut" style="margin:0 0 12px">O que os alunos sentiram em cada campeonato. Responda com um plano curto: eles veem na hora.</p>${rs.map(r=>relatoCard(r,true)).join('')||'<p class="mut">Nenhum relato ainda. Os alunos são convidados a contar como foi assim que registram um campeonato.</p>'}`}
  if(evTab==='camps')return seg+`<div class="row" style="margin-bottom:12px"><h2 style="font-size:28px">Campeonatos e cupons</h2><span class="sp"></span><button class="btn pri" data-a="newcamp">+ Campeonato</button></div><div class="card">${campList(true)}</div><p class="mut">Os alunos veem os campeonatos futuros e os cupons na tela inicial deles.</p>`;
  const pend=S.conq.filter(c=>c.status==='pendente'),l=S.conq.filter(c=>c.status!=='pendente').sort((a,b)=>b.data.localeCompare(a.data));
  return seg+`${pend.length?`<div class="card" style="border:2px solid var(--coral)"><h3 style="font-size:22px">Resultados enviados pelos alunos: ${pend.length}</h3><div class="list">${pend.map(c=>`<div class="it" style="display:flex;flex-wrap:wrap;gap:8px"><span class="sp" style="flex:1 1 100%"><b>${esc(c.nome)} · ${esc(c.col)}</b><span class="mut">${esc(c.camp)} · ${fmtD(c.data)}${c.cat?' · '+esc(c.cat):''}${c.dupla?' · com '+esc(c.dupla):''}</span></span><button class="btn sm pri" data-a="confconq" data-id="${c.id}">Confirmar</button><button class="btn sm" data-a="editconq" data-id="${c.id}">Editar</button><button class="btn sm warn" data-a="delconq" data-id="${c.id}">Recusar</button></div>`).join('')}</div></div>`:''}<div class="row" style="margin-bottom:12px"><h2 style="font-size:28px">Conquistas dos alunos</h2><span class="sp"></span><button class="btn pri" data-a="newconq">+ Registrar conquista</button></div>
  <div class="cqs">${l.map(c=>{const a=A(c.sid);return `<div class="cq"><img data-thumb="${c.id}" data-f="post" alt="Arte"><b>${esc(c.col)} · ${esc(c.nome)}</b><span class="mut">${esc(c.camp)} · ${fmtD(c.data)}</span><div class="row" style="margin-top:8px;gap:6px"><button class="btn sm pri" data-a="studio" data-id="${c.id}">Criar arte</button><button class="btn sm" data-a="editconq" data-id="${c.id}">Editar</button></div></div>`}).join('')||'<p class="mut">Nenhuma conquista ainda.</p>'}</div>`;
}
let pendFoto;
function fConq(c){
  const n=!c;c=c||{id:'',sid:'',col:'Campeão',camp:'',cat:'',data:TODAY,dupla:'',foto:null};pendFoto=undefined;
  return `<div class="row"><h2>${n?'Registrar conquista':'Editar conquista'}</h2><span class="sp"></span><button class="btn sm" data-a="close">Fechar</button></div>
  <form id="fconq" data-id="${c.id}"><label for="qa">Aluno</label><select id="qa" required>${S.alunos.filter(a=>a.ativo||a.id===c.sid).sort((a,b)=>a.nome.localeCompare(b.nome)).map(a=>`<option value="${a.id}" ${a.id===c.sid?'selected':''}>${esc(a.nome)}</option>`).join('')}</select>
  <label for="qc">Resultado</label><select id="qc">${COLS.map(x=>`<option ${x===c.col?'selected':''}>${x}</option>`).join('')}</select>
  <label for="qn">Campeonato</label><input id="qn" required list="qnl" value="${esc(c.camp)}" placeholder="Ex.: Confra Beach Jockey Club"><datalist id="qnl">${S.camps.map(k=>`<option value="${esc(k.nome)}">`).join('')}</datalist>
  <label for="qk">Categoria</label><input id="qk" value="${esc(c.cat)}" placeholder="Ex.: Categoria C feminina">
  <label for="qd">Data</label><input id="qd" type="date" value="${c.data}">
  <label for="qp">Parceiro(a) de dupla</label><input id="qp" value="${esc(c.dupla)}">
  <label for="qf">Foto do aluno</label><input id="qf" type="file" accept="image/*"><img id="qfp" alt="" style="max-width:160px;border-radius:10px;margin-top:8px;${c.foto?'':'display:none'}" ${c.foto?`data-sb="fotos" data-sp="${esc(c.foto)}"`:''}>
  <label class="chk" style="margin-top:12px"><span style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="qok" ${c.foto?'checked':''} style="width:auto;min-height:0"> Tenho autorização do aluno (ou dos pais, se for menor) para usar a foto</span></label>
  <div class="err" id="qerr"></div>
  <div class="row" style="margin-top:16px"><button class="btn pri">${n?'Salvar e criar arte':'Salvar'}</button>${n?'':`<button type="button" class="btn warn" data-a="delconq" data-id="${c.id}">Excluir</button>`}</div></form>`;
}
function fCamp(k){
  const n=!k;k=k||{id:'',nome:'',data:addD(TODAY,30),local:'',link:'',cupom:'',desconto:'',obs:''};
  return `<div class="row"><h2>${n?'Novo campeonato':'Editar campeonato'}</h2><span class="sp"></span><button class="btn sm" data-a="close">Fechar</button></div>
  <form id="fcamp" data-id="${k.id}"><label for="kn">Nome</label><input id="kn" required value="${esc(k.nome)}">
  <label for="kd">Data</label><input id="kd" type="date" value="${k.data}">
  <label for="kl">Local</label><input id="kl" value="${esc(k.local)}">
  <label for="kli">Link de inscrição (opcional)</label><input id="kli" type="url" placeholder="https://" value="${esc(k.link)}">
  <label for="kc">Cupom de desconto para seus alunos</label><input id="kc" value="${esc(k.cupom)}" placeholder="Ex.: PROFBRUNO10" style="text-transform:uppercase">
  <label for="kds">Desconto</label><input id="kds" value="${esc(k.desconto)}" placeholder="Ex.: 10% na inscrição">
  <label for="ko">Observações</label><textarea id="ko" rows="2">${esc(k.obs)}</textarea>
  <div class="row" style="margin-top:16px"><button class="btn pri">Salvar</button>${n?'':`<button type="button" class="btn warn" data-a="delcamp" data-id="${k.id}">Excluir</button>`}</div></form>`;
}

/* ---------- PAGAMENTOS: COMPROVANTES ---------- */
const FORMAS=['Pix','Dinheiro','Cartão','Transferência'];
let pendComp;
function fPay(a,m,al){
  const c=cobr(a,m);pendComp=undefined;
  return `<div class="row"><h2>${al?'Enviar comprovante':'Registrar pagamento'}</h2><span class="sp"></span><button class="btn sm" data-a="close">Fechar</button></div>
  <p class="mut">${al?'':esc(a.nome)+' · '}${fmtM(m)}${al?' · o professor confere e confirma':''}</p>
  <form id="fpay" data-id="${a.id}" data-m="${m}" data-al="${al?1:''}">
  <label for="pv">Valor pago (R$)</label><input id="pv" type="number" inputmode="decimal" min="0" value="${c.falta||valorEm(a,m)}">
  <label for="pdt">Data do pagamento</label><input id="pdt" type="date" value="${m===mesOf(TODAY)?TODAY:m+'-28'}">
  <label for="pf">Forma de pagamento</label><select id="pf">${FORMAS.map(f=>`<option>${f}</option>`).join('')}</select>
  <label>Comprovante ${al?'':'<span class="mut">(opcional)</span>'}</label><label for="pc" class="btn" style="display:inline-flex;align-items:center;margin:0;font-weight:600">Escolher foto ou print</label><input id="pc" type="file" accept="image/*" style="position:absolute;opacity:0;width:1px;height:1px"><img id="pcp" alt="Prévia do comprovante" style="display:none;max-width:200px;border-radius:10px;margin-top:8px">
  <p class="mut" style="margin:4px 0 0">Foto ou print da tela do comprovante.</p>
  <div class="err" id="perr"></div>
  <button class="btn pri" style="width:100%;margin-top:14px">${al?'Enviar para o professor':'Salvar pagamento'}</button></form>`;
}
function fPays(a,m){
  const ps=S.pays.filter(p=>p.sid===a.id&&p.mes===m).sort((x,y)=>x.data.localeCompare(y.data)),c=cobr(a,m);
  return `<div class="row"><h2>${esc(a.nome)}</h2><span class="sp"></span><button class="btn sm" data-a="close">Fechar</button></div>
  <p class="mut">${fmtM(m)} · ${esc(plano(a))}</p><p>${CH[c.st]} ${c.falta?`Em aberto <b>${brl(c.falta)}</b>`:''}</p>
  ${ps.map(p=>`<div class="card"><div class="row"><b style="font-size:20px">${brl(p.valor)}</b><span class="mut">${fmtD(p.data)} · ${esc(p.forma||'Pix')} · ${esc(p.ref)}</span><span class="sp"></span>${p.status==='analise'?'<span class="chip mid">Enviado pelo aluno</span>':'<span class="chip ok">Confirmado</span>'}</div>
  ${p.comp?`<button data-a="vercomp" data-p="${p.id}" style="border:0;padding:0;background:none;margin-top:10px;display:block"><img data-sb="comprovantes" data-sp="${esc(p.comp)}" alt="Comprovante" style="max-height:220px;max-width:100%;border-radius:10px;display:block"></button>`:`<label for="att${p.id}" style="margin-top:10px">Anexar comprovante</label><input id="att${p.id}" type="file" accept="image/*" data-pid="${p.id}">`}
  <div class="row" style="margin-top:10px">${p.status==='analise'?`<button class="btn sm pri" data-a="confpay" data-p="${p.id}">Confirmar pagamento</button><button class="btn sm warn" data-a="delpay" data-p="${p.id}" data-r="1">Recusar</button>`:`<button class="btn sm warn" data-a="delpay" data-p="${p.id}">Excluir pagamento</button>`}</div></div>`).join('')||'<p class="mut">Nenhum pagamento neste mês.</p>'}
  ${a.tipo!=='pacote'?`<button class="btn" data-a="pay" data-id="${a.id}">+ Registrar outro pagamento</button>`:''}`;
}

/* ---------- ESTÚDIO DE ARTES ---------- */
let st=null,lastCv=null,aiMsg='';
function legLocal(c){
  const nm=first(c.nome||''),r=rank(c.col),d=c.dupla?` ao lado de ${c.dupla}`:'',cat=c.cat?` (${c.cat})`:'';
  const top=r===1?`${c.col.toUpperCase()}!`:r<=3?`${c.col} no ${c.camp}!`:`${c.col} no ${c.camp}.`;
  return [
    {tom:'Vibrante',texto:`🏆 ${top} ${nm} mandou muito no ${c.camp}${cat}${d}. Muito orgulho desse resultado, é o treino aparecendo em quadra! Bora pra próxima 💪🎾\n\n#beachtennis #uberaba #aulasdebeachtennis`},
    {tom:'Emocionante',texto:`Tem resultado que vale cada treino às 6 da manhã. ${nm} conquistou ${c.col.toLowerCase()} no ${c.camp}${cat}${d}. Ver a evolução de vocês é a melhor parte de ser professor. Parabéns! 🎾\n\n#beachtennis #uberaba`},
    {tom:'Curta',texto:`${c.col} no ${c.camp}! Parabéns, ${nm}${c.dupla?' e '+first(c.dupla):''}! 🏆\n\n#beachtennis #uberaba`}];
}
function openStudio(id,prof){st={id,fmt:'post',prof};drawStudio()}
function drawStudio(){
  const c=S.conq.find(q=>q.id===st.id);if(!c)return close();const a={nome:c.nome},m=modelOf(c);
  const leg=c.legenda||legLocal(c)[0].texto;
  modal(`<div class="row"><h2>${st.prof?'Arte da conquista':esc(c.col)}</h2><span class="sp"></span><button class="btn sm" data-a="close">Fechar</button></div>
  <p class="mut" style="margin:4px 0 10px">${esc(a?a.nome:'')} · ${esc(c.camp)}</p>
  <div class="seg"><button data-a="fmt" data-v="post" class="${st.fmt==='post'?'on':''}">Post do feed</button><button data-a="fmt" data-v="story" class="${st.fmt==='story'?'on':''}">Story</button></div>
  <img id="stbig" class="artbig" alt="Arte gerada" style="aspect-ratio:${st.fmt==='story'?'9/16':'4/5'};${st.fmt==='story'?'max-width:300px':''}">
  <div class="row" style="justify-content:center"><button class="btn pri" data-a="share">Compartilhar</button><button class="btn" data-a="dl">Baixar imagem</button></div>
  <p class="mut" id="dlmsg" style="text-align:center">No celular, você também pode tocar e segurar a imagem para salvar.</p>
  ${st.prof?`<h3 style="font-size:22px;margin:16px 0 8px">Modelos</h3><div class="thumbs">${[1,2,3,4].map(i=>`<button data-a="model" data-m="${i}" class="${m===i?'on':''}"><img data-thumb="${c.id}" data-f="post" data-m="${i}" alt="Modelo ${MODELS[i-1]}">${MODELS[i-1]}</button>`).join('')}</div>
  <button class="btn pri" data-a="ai" style="width:100%;margin-top:14px">Sugerir legendas</button>
  ${(c.legs||[]).length?`<div class="row">${c.legs.map((l,i)=>`<button class="btn sm" data-a="pickleg" data-i="${i}">${esc(l.tom)}</button>`).join('')}</div>`:''}
  <label for="leg">Legenda</label><textarea id="leg" rows="6">${esc(leg)}</textarea>
  <div class="row" style="margin-top:10px"><button class="btn" data-a="copyleg">Copiar legenda</button><a class="btn" id="walink" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(leg)}">Mandar legenda no WhatsApp</a></div>
  <p class="mut">Para o grupo: baixe a imagem, mande no WhatsApp e cole a legenda.</p>`:''}`);
  fillThumbs($('#sheet'));
  const big=$('#stbig'),want=st.fmt+m;lastCv=null;
  art(c,st.fmt,m).then(cv=>{if(!st||st.fmt+modelOf(c)!==want)return;lastCv=cv;big.src=cv.toDataURL('image/jpeg',.9)}).catch(()=>{});
}
/* =====================================================================
   APP DO ALUNO · 4 abas: Aulas, Evolução, Pagamentos, Perfil
   Cada aula do aluno tem UM estado, calculado do banco:
     feita · falta · confirmada · aguardando (já passou, professor não fez a chamada)
     remarcada (trocou por outra aula) · credito (aula guardada para repor)
     liberada (liberou a vaga fora do prazo, esperando alguém ocupar) · cancelada
   ===================================================================== */
const PRAZO_H=3,CRED_DIAS=30;
const PERIODOS=[['manha','Manhã'],['tarde','Tarde'],['noite','Após 18h']];
const periodoOf=h=>h<'12:00'?'manha':h<'18:00'?'tarde':'noite';
const inicioDt=(d,t)=>{const[h,m]=t.hora.split(':').map(Number),x=pd(d);x.setHours(h,m,0,0);return x};
const prazoDt=(d,t)=>new Date(inicioDt(d,t).getTime()-PRAZO_H*36e5);
const hm=x=>pad(x.getHours())+':'+pad(x.getMinutes());
const DLONGO=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
const fmtLongo=s=>{const d=pd(s);return `${DLONGO[d.getDay()]}, ${d.getDate()} ${MESES[d.getMonth()]}`};
const diaRel=s=>s===TODAY?'hoje':s===addD(TODAY,1)?'amanhã':DLONGO[pd(s).getDay()].toLowerCase();
let calMes=mesOf(TODAY),alView='lista';

/* vaga liberada (status 4) foi ocupada por outro aluno? */
function ocupada(k,sid){
  if(S.lib&&S.lib[k+'|'+sid]!==undefined)return S.lib[k+'|'+sid];
  const r=S.att[k]||{},at=S.attAt[k]||{},t=T(k.slice(11));if(!t||r[sid]!==4)return false;
  const rel=Object.keys(r).filter(i=>r[i]===4).sort((x,y)=>(at[x]||'').localeCompare(at[y]||''));
  const t0=at[rel[0]]||'';
  const fill=Object.keys(r).filter(i=>{const x=A(i);return(r[i]===3||r[i]===1)&&x&&!membroK(x,k)&&(at[i]||'')>t0}).length;
  return rel.indexOf(sid)<fill;
}
/* aula k do aluno sid: estado final */
function estado(k,sid,orig){
  const t=T(k.slice(11)),d=k.slice(0,10),v=(S.att[k]||{})[sid];
  const passou=t?new Date()>=inicioDt(d,t):d<TODAY;
  if(S.sess[k]==='cancelada')return orig?{st:'cancelada'}:{st:'cancelada'};
  if(v===1)return{st:'feita'};
  if(v===0)return{st:'falta',txt:'Falta sem aviso'};
  if(orig&&(v===2||(v===4&&ocupada(k,sid)))){
    const nk=Object.keys(S.rep).find(uk=>S.rep[uk]===k&&uk.endsWith('|'+sid));
    if(nk){const k2=nk.slice(0,nk.lastIndexOf('|'));return{st:'remarcada',para:k2,fim:estado(k2,sid,false)}}
    if(addD(d,CRED_DIAS)<TODAY)return{st:'falta',txt:'Crédito venceu sem uso'};
    return{st:'credito',ate:addD(d,CRED_DIAS),liberou:v===4};
  }
  if(v===4)return passou?{st:'falta',txt:'Liberou a vaga, ninguém ocupou'}:{st:'liberada'};
  return passou?{st:'aguardando'}:{st:'confirmada'};
}
/* todas as aulas do aluno num mês: as da turma (orig) e as reposições/extras */
function aulasMes(a,m){
  const out=[],[y,mo]=m.split('-').map(Number),n=new Date(y,mo,0).getDate();
  for(let i=1;i<=n;i++){const d=`${m}-${pad(i)}`;if(a.desde&&d<a.desde)continue;const wd=pd(d).getDay();
    S.turmas.filter(t=>t.tipo!=='livre'&&t.dias.includes(wd)&&membroDia(a,t.id,d)).forEach(t=>{const k=d+'|'+t.id;out.push({k,d,t,orig:true,e:estado(k,a.id,true)})})}
  for(const k in S.att){if(!k.startsWith(m))continue;const v=S.att[k][a.id],t=T(k.slice(11));if(v===undefined||!t||out.some(x=>x.k===k))continue;
    if(v===3||v===1)out.push({k,d:k.slice(0,10),t,orig:false,rep:S.rep[k+'|'+a.id]||'',e:estado(k,a.id,false)})}
  return out.sort((x,y)=>(x.d+x.t.hora).localeCompare(y.d+y.t.hora));
}
/* estado usado nas cores do mês (segue a troca até a aula nova) */
const finalSt=e=>e.st==='remarcada'?(e.fim.st==='feita'?'feita':e.fim.st==='falta'?'falta':'confirmada'):e.st;
function resumoMes(a,m){
  const L=aulasMes(a,m).filter(x=>x.orig),c={feita:0,falta:0,confirmada:0,credito:0,cancelada:0,aguardando:0,liberada:0};
  L.forEach(x=>{const s=finalSt(x.e);c[s]=(c[s]||0)+1});
  const total=L.length-c.cancelada,cumprido=total>0&&c.feita+c.falta===total;
  return{L,c,total,cumprido};
}
const ST_TXT=(x,a)=>{const e=x.e;switch(e.st){
  case'feita':return['Feita','ok'];case'falta':return[e.txt||'Falta','bad'];case'confirmada':return['Confirmada','okl'];
  case'aguardando':return['Aguardando chamada','mut'];case'cancelada':return['Cancelada pelo professor','mut'];
  case'liberada':return['Vaga liberada · esperando alguém ocupar','mid'];
  case'credito':return[`Crédito para repor até ${fmtD(e.ate)}`,'mid'];
  case'remarcada':{const f=e.fim.st,t2=T(e.para.slice(11));return[`Trocada por ${fmtD(e.para.slice(0,10))}${t2?', '+t2.hora:''} · ${f==='feita'?'feita':f==='falta'?'falta':'confirmada'}`,f==='feita'?'ok':f==='falta'?'bad':'okl']}}};

/* ---------- calendário ---------- */
const CAL_CLS={feita:'cf',confirmada:'cc',falta:'cx',remarcada:'cr',credito:'cr',liberada:'cr',cancelada:'cn',aguardando:'ca'};
function calHtml(a,m){
  const[y,mo]=m.split('-').map(Number),f=new Date(y,mo-1,1).getDay(),n=new Date(y,mo,0).getDate(),L=aulasMes(a,m),by={};
  L.forEach(x=>(by[x.d]=by[x.d]||[]).push(x));
  let cells='';for(let i=0;i<f;i++)cells+='<span></span>';
  for(let i=1;i<=n;i++){const d=`${m}-${pad(i)}`,xs=by[d],hoje=d===TODAY;
    if(!xs){cells+=`<span class="cd${hoje?' ch':''}">${i}${hoje?'<small>hoje</small>':''}</span>`;continue}
    const x=xs.find(z=>!['remarcada','credito','liberada','cancelada'].includes(z.e.st))||xs[0],s=x.e.st;
    const ic=s==='feita'?'✓':s==='falta'?'✕':s==='confirmada'?x.t.hora.replace(':00','h').replace(':','h'):s==='cancelada'?'canc.':s==='aguardando'?'…':'→';
    cells+=`<button class="cd ${CAL_CLS[s]}${hoje?' ch':''}" data-a="dia" data-d="${d}" aria-label="${fmtLongo(d)}: ${ST_TXT(x,a)[0]}">${i}<small>${hoje&&s==='confirmada'?'hoje':ic}</small></button>`}
  return `<div class="card cal"><div class="calh"><button class="btn ic2" data-a="calm" data-n="-1" aria-label="Mês anterior">‹</button><h3>${fmtM(m)}</h3><button class="btn ic2" data-a="calm" data-n="1" aria-label="Próximo mês">›</button></div>
  <div class="calg">${['dom','seg','ter','qua','qui','sex','sáb'].map(x=>`<span class="cw">${x}</span>`).join('')}${cells}</div>
  <div class="leg"><span><i class="cf"></i>Feita</span><span><i class="cc"></i>Confirmada</span><span><i class="cx"></i>Falta</span><span><i class="cr"></i>Remarcada ou crédito</span></div>
  <p class="mut" style="margin:6px 0 0;font-size:14px">Toque num dia de aula para ver os detalhes ou reagendar.</p></div>`;
}
function barraMes(a,m){
  if(a.tipo==='pacote')return '';
  const r=resumoMes(a,m);if(!r.L.length)return '';
  const seg=r.L.map(x=>`<i class="sg ${CAL_CLS[finalSt(x.e)]}"></i>`).join('');
  const parts=[[r.c.feita,'feita','feitas'],[r.c.falta,'falta','faltas'],[r.c.confirmada,'confirmada','confirmadas'],[r.c.credito,'crédito para repor','créditos para repor'],[r.c.aguardando,'aguardando chamada','aguardando chamada'],[r.c.liberada,'vaga liberada','vagas liberadas'],[r.c.cancelada,'cancelada','canceladas']].filter(p=>p[0]).map(p=>`${p[0]} ${p[0]>1?p[2]:p[1]}`).join(' · ');
  return `<div class="card"><div class="row"><h3 style="font-size:22px">${r.total} aula${r.total>1?'s':''} ${a.tipo==='mensal'?'na mensalidade':'marcadas'} de ${MESN[+m.slice(5)-1].toLowerCase()}</h3><span class="sp"></span>${r.cumprido?'<span class="chip ok">Mês cumprido</span>':''}</div><div class="segs">${seg}</div><p class="mut" style="margin:8px 0 0">${parts}</p></div>`;
}
/* próxima aula confirmada */
function proxAula(a){
  for(const m of [mesOf(TODAY),mesOf(addD(TODAY,32))]){const x=aulasMes(a,m).find(z=>z.d>=TODAY&&(z.e.st==='confirmada')&&new Date()<inicioDt(z.d,z.t));if(x)return x}
  return null;
}
function proxCard(a){
  const x=proxAula(a);if(!x)return `<div class="card"><p class="mut" style="margin:0">Nenhuma aula marcada nas próximas semanas.</p></div>`;
  const pz=prazoDt(x.d,x.t),late=new Date()>=pz,orig=x.orig;
  const sub=orig?`${esc(x.t.nivel)}${x.t.quadra?' · '+esc(x.t.quadra):''}`:`Reposição da aula de ${fmtD(x.rep.slice(0,10))}${x.t.quadra?' · '+esc(x.t.quadra):''}`;
  return `<div class="card hero prox"><div class="mut" style="color:#ffffffcc">Próxima aula</div><h2>${fmtLongo(x.d)} · ${x.t.hora}</h2><p style="margin:2px 0 12px">${sub}</p>
  ${orig?`<button class="btn big branco" data-a="reag" data-k="${x.k}">${late?'Não vou conseguir ir':'Reagendar'}</button><p class="pz">${late?`O prazo para trocar terminou às ${hm(pz)}`:`Até ${diaRel(hm(pz)>=hm(inicioDt(x.d,x.t))?addD(x.d,-1):x.d)}, ${hm(pz)}, sem perder a aula`}</p>`
  :`<button class="btn big branco" data-a="desmarcarep" data-k="${x.k}">Desmarcar reposição</button><p class="pz">A aula volta a ser crédito para você marcar outro dia.</p>`}</div>`;
}
function creditosCard(a,vazio){
  const r=pendRep(a.id);
  if(!r.length)return vazio?`<div class="card"><h3 style="font-size:22px">Créditos de aula</h3><p class="mut" style="margin:4px 0 0">Você não tem aulas para repor.</p></div>`:'';
  return `<div class="card"><h3 style="font-size:22px">Aulas para repor: ${r.length}</h3>${r.map(k=>{const v=(S.att[k]||{})[a.id];return `<div class="row" style="padding:8px 0;border-top:1px solid var(--line)"><span class="sp">Aula de ${fmtD(k.slice(0,10))}<br><span class="mut">${S.sess[k]==='cancelada'?'Cancelada pelo professor':v===4?'Você liberou a vaga e outro aluno ocupou':'Guardada como crédito'} · repor até ${fmtD(addD(k.slice(0,10),CRED_DIAS))}</span></span><button class="btn sm pri" data-a="marcarep" data-k="${k}">Marcar horário</button></div>`}).join('')}</div>`;
}

/* ---------- reagendar ---------- */
function reagHead(x,extra){return `<div class="row"><h2>Reagendar aula</h2><span class="sp"></span><button class="btn sm" data-a="close">Fechar</button></div>
  <div class="card" style="margin:10px 0"><div class="mut">Aula que você vai trocar</div><h3 style="font-size:26px">${fmtLongo(x.d)} · ${x.t.hora}</h3>${extra||''}</div>`}
async function abrirReag(k){
  const a=A(ses.id),t=T(k.slice(11)),d=k.slice(0,10),x={k,d,t},agora=new Date(),pz=prazoDt(d,t),ini=inicioDt(d,t);
  if(agora>=ini){toast('Essa aula já começou.');return}
  if(agora>=pz){modal(`<div class="row"><h2>Reagendar aula</h2><span class="sp"></span><button class="btn sm" data-a="close">Fechar</button></div>
    <div class="card late"><b>O prazo para trocar terminou às ${hm(pz)}</b><h3 style="font-size:26px;margin-top:4px">${d===TODAY?'Hoje, '+pd(d).getDate()+' '+MESES[pd(d).getMonth()]:fmtLongo(d)} · ${t.hora}</h3><p class="mut" style="margin:2px 0 0">${esc(t.nivel)}${t.quadra?' · '+esc(t.quadra):''}</p></div>
    <button class="btn big okb" data-a="close">Vou à aula</button>
    <button class="btn big warnb" data-a="liberar" data-k="${k}">Não vou, liberar minha vaga</button>
    <div class="card" style="margin-top:12px"><h3 style="font-size:22px">Se você liberar a vaga</h3>
    <div class="regra"><b>Outros alunos podem ocupar</b><span>A vaga aparece para quem tem aula para repor.</span></div>
    <div class="regra"><b>Se alguém ocupar, você recupera a aula</b><span>Ela vira crédito para repor em até ${CRED_DIAS} dias.</span></div>
    <div class="regra"><b>Se ninguém ocupar, conta como falta</b><span>A mensalidade não muda e não há reposição.</span></div></div>`);return}
  modal(reagHead(x,`<p class="okt" style="margin:4px 0 0">No prazo: você pode trocar até ${diaRel(pz.getDate()===ini.getDate()?d:addD(d,-1))}, ${hm(pz)}</p>`)+'<div id="reagbox"><p class="mut">Buscando horários com vaga…</p></div>');
  await opcoesReag(a,k,'trocar');
}
async function opcoesReag(a,k,modo){
  const{data:vs,error}=await sb.rpc('aulas_com_vaga',{p_aluno:a.id});const box=$('#reagbox');if(!box)return;
  if(error){box.innerHTML='<p class="err">Não consegui buscar os horários agora. Tente de novo.</p>';return}
  const cat=catAluno(a),pdias=a.pref_dias||[],pper=a.pref_periodos||[],lim=addD(k.slice(0,10),CRED_DIAS);
  const ok=(vs||[]).filter(v=>v.vagas_livres>0&&v.data+'|'+v.turma_id!==k&&v.data<=lim).map(v=>{const dw=pd(v.data).getDay(),md=pdias.includes(dw),mp=pper.includes(periodoOf(v.hora));return{...v,dw,md,mp,mesmo:!cat||!v.categoria||v.categoria===cat}});
  ok.sort((x,y)=>(y.mesmo-x.mesmo)||((y.md+y.mp)-(x.md+x.mp))||(x.data+x.hora).localeCompare(y.data+y.hora));
  const nk=v=>v.data+'|'+v.turma_id,lin=v=>`${fmtLongo(v.data)} · ${esc(v.hora)}`,det=v=>[v.extra?'Horário extra':'',v.categoria?'Nível '+esc(v.categoria):'Nível livre'+(v.niveis?' (já marcaram: '+esc(v.niveis)+')':' (a turma se forma com quem marcar)'),v.quadra?esc(v.quadra):'',`${v.vagas_livres} vaga${v.vagas_livres>1?'s':''}`].filter(Boolean).join(' · ');
  const fixos=ok.filter(v=>!v.extra),extras=ok.filter(v=>v.extra).sort((x,y)=>(x.data+x.hora).localeCompare(y.data+y.hora)),best=fixos.find(v=>v.mesmo),outros=fixos.filter(v=>v.mesmo&&v!==best).slice(0,4),niveis=fixos.filter(v=>!v.mesmo).slice(0,6);
  const semPref=!pdias.length&&!pper.length;
  const porque=best&&(best.md||best.mp)?`Combina com suas preferências: ${[best.md?DLONGO[best.dw].toLowerCase():'',best.mp?PERIODOS.find(p=>p[0]===periodoOf(best.hora))[1].toLowerCase():''].filter(Boolean).join(', ')}`:'';
  const btnOpc=v=>`<button class="btn sm pri" data-a="reagok" data-m="${modo}" data-k="${k}" data-n="${nk(v)}">Escolher</button>`;
  box.innerHTML=(best?`<div class="card sug"><div class="okt">Melhor horário para você</div><h3 style="font-size:28px">${lin(best)}</h3><p style="margin:2px 0">${det(best)}</p>${porque?`<p style="margin:2px 0 0">${porque}</p>`:''}
    <button class="btn big okb" data-a="reagok" data-m="${modo}" data-k="${k}" data-n="${nk(best)}" style="margin-top:12px">Confirmar ${fmtD(best.data).toLowerCase()}</button></div>`
    :(extras.length?'':`<div class="card"><p style="margin:0">Nenhum horário do seu nível com vaga até ${fmtD(lim)}.</p></div>`))
  +(extras.length?`<div class="card" style="border:2px solid var(--ball)"><h3 style="font-size:22px">Horários extras de reposição</h3><p class="mut" style="margin:2px 0 4px">O professor abriu esses horários só nessa data.</p>${extras.map(v=>`<div class="row" style="padding:8px 0;border-top:1px solid var(--line)"><span class="sp"><b>${lin(v)}</b><br><span class="mut">${det(v).replace('Horário extra · ','')}</span></span>${btnOpc(v)}</div>`).join('')}</div>`:'')
  +(outros.length?`<div class="card"><h3 style="font-size:22px">Outros horários do seu nível</h3>${outros.map(v=>`<div class="row" style="padding:8px 0;border-top:1px solid var(--line)"><span class="sp"><b>${lin(v)}</b><br><span class="mut">${det(v)}</span></span>${btnOpc(v)}</div>`).join('')}</div>`:'')
  +(niveis.length?`<details class="card"><summary><b>Horários de outros níveis (${niveis.length})</b></summary><p class="mut" style="margin:6px 0">Prefira o seu nível${cat?' ('+cat+')':''}. Em outro nível, confirme antes com o professor.</p>${niveis.map(v=>`<div class="row" style="padding:8px 0;border-top:1px solid var(--line)"><span class="sp"><b>${lin(v)}</b><br><span class="mut">${det(v)}</span></span>${btnOpc(v)}</div>`).join('')}</details>`:'')
  +(semPref?`<p class="mut">Dica: marque no Perfil os dias e horários em que você pode treinar. Assim a sugestão fica melhor.</p>`:'')
  +(modo==='trocar'?`<div class="card"><h3 style="font-size:22px">Nenhum serve agora?</h3><p class="mut" style="margin:2px 0 10px">Guarde a aula como crédito e marque depois, até ${fmtD(lim)}.</p><button class="btn big" data-a="guardar" data-k="${k}">Guardar como crédito</button></div>`:'');
}
/* detalhes de um dia do calendário */
function sheetDia(d){
  const a=A(ses.id),xs=aulasMes(a,mesOf(d)).filter(x=>x.d===d);
  modal(`<div class="row"><h2>${fmtLongo(d)}</h2><span class="sp"></span><button class="btn sm" data-a="close">Fechar</button></div>${xs.map(x=>{const[tx,cl]=ST_TXT(x,a),e=x.e,fut=new Date()<inicioDt(x.d,x.t),v=(S.att[x.k]||{})[a.id];
    let acts='';
    if(x.orig&&e.st==='confirmada')acts=`<button class="btn big pri" data-a="reag" data-k="${x.k}">Reagendar</button>`;
    else if(!x.orig&&e.st==='confirmada')acts=`<button class="btn big" data-a="desmarcarep" data-k="${x.k}">Desmarcar reposição</button>`;
    else if(e.st==='credito')acts=`<button class="btn big pri" data-a="marcarep" data-k="${x.k}">Marcar horário para repor</button>${fut&&v===2?`<button class="btn big" data-a="desfaz" data-k="${x.k}" style="margin-top:8px">Desfazer: vou à aula</button>`:''}`;
    else if(e.st==='liberada'&&fut)acts=`<button class="btn big" data-a="desfaz" data-k="${x.k}">Desfazer: vou à aula</button>`;
    return `<div class="card"><h3 style="font-size:24px">${x.t.hora} · ${esc(x.t.nivel)}</h3><p class="mut" style="margin:2px 0 6px">${x.t.quadra?esc(x.t.quadra):''}${x.orig?'':` · reposição da aula de ${fmtD(x.rep.slice(0,10))}`}</p><span class="chip ${cl==='ok'?'ok':cl==='bad'?'bad':cl==='mid'?'mid':''}">${esc(tx)}</span>${e.st==='cancelada'&&motivoOf(x.k)?`<p class="mut">${esc(motivoOf(x.k))}</p>`:''}<div style="margin-top:12px">${acts}</div></div>`}).join('')}`);
}

/* ---------- abas ---------- */
function abaAulas(a){
  const semPref=!(a.pref_dias||[]).length&&!(a.pref_periodos||[]).length;
  return calHtml(a,calMes)+barraMes(a,calMes)+proxCard(a)+creditosCard(a,false)
  +(semPref?`<div class="card"><b>Quando você pode treinar?</b><p class="mut" style="margin:4px 0 10px">Marque seus dias e horários. Quando você precisar trocar uma aula, o app já sugere o melhor horário.</p><button class="btn sm pri" data-a="nav" data-v="perfil">Marcar no Perfil</button></div>`:'')
  +`<div class="card"><h3 style="font-size:22px;margin-bottom:8px">Próximos campeonatos</h3>${campList(false)}</div>`;
}
function abaPag(a){
  const m=mesOf(TODAY),c=cobr(a,m),pays=S.pays.filter(p=>p.sid===a.id).sort((x,y)=>y.data.localeCompare(x.data));
  const pgM=pays.find(p=>p.mes===m&&p.status!=='analise'),r=resumoMes(a,m);
  const chip=c.st==='pago'?`<span class="chip ok">Pago${pgM?' em '+fmtD(pgM.data).split(', ')[1]:''}</span>`:c.st==='atrasado'?'<span class="chip bad">Atrasado</span>':c.st==='analise'?'<span class="chip mid">Comprovante em análise</span>':a.tipo==='mensal'?`<span class="chip mid">Vence ${a.venc} ${MESES[+m.slice(5)-1]}</span>`:CH[c.st];
  let top;
  if(a.tipo==='pacote')top=`<div class="card"><div class="row"><h3 style="font-size:26px">Pacote de aulas</h3><span class="sp"></span>${chip}</div><div class="big">${a.creditos} <span class="mut" style="font-size:18px">aula${a.creditos===1?'':'s'} restante${a.creditos===1?'':'s'}</span></div><p class="mut">${esc(plano(a))}</p>${a.creditos<=1?`<div class="row" style="margin-top:6px"><span>Pix: <b>${esc(S.cfg.pix)}</b></span></div><button class="btn big pri" data-a="copypix" style="margin-top:8px">Copiar chave Pix</button><button class="btn big" data-a="sendcomp" style="margin-top:8px">Enviar comprovante</button>`:''}</div>`;
  else top=`<div class="card"><div class="row"><h3 style="font-size:26px">${fmtM(m)}</h3><span class="sp"></span>${chip}</div>
    <div class="big">${brl(c.falta||c.due)}</div><p class="mut" style="margin:2px 0 10px">${a.tipo==='mensal'?`${r.total} aula${r.total>1?'s':''}: ${r.L.filter(x=>x.e.st!=='cancelada').map(x=>pd(x.d).getDate()).join(', ')} de ${MESES[+m.slice(5)-1]}`:`${stats(a.id,m).p} aula(s) feita(s) no mês`}</p>
    ${c.falta&&!c.anal?`<button class="btn big pri" data-a="copypix">Copiar chave Pix</button><button class="btn big" data-a="sendcomp" style="margin-top:8px">Enviar comprovante</button><p class="mut" style="margin:6px 0 0">Pix: ${esc(S.cfg.pix)}</p>`:''}
    ${c.anal?'<p class="mut" style="margin:0">Seu comprovante foi enviado. O professor vai conferir e confirmar.</p>':''}</div>`;
  const cobre=a.tipo==='pacote'?'':`<div class="card"><div class="row"><h3 style="font-size:22px">O que ${a.tipo==='mensal'?'esta mensalidade':'este mês'} cobre</h3><span class="sp"></span>${r.cumprido?'<span class="chip ok">Mês cumprido</span>':`<span class="chip">${r.c.feita+r.c.falta} de ${r.total}</span>`}</div>
    ${r.L.map(x=>{const[tx,cl]=ST_TXT(x,a);return `<div class="row" style="padding:8px 0;border-top:1px solid var(--line)"><span>${fmtD(x.d)}</span><span class="sp"></span><b class="t-${cl}" style="text-align:right">${esc(tx)}</b></div>`}).join('')||'<p class="mut">Nenhuma aula neste mês.</p>'}
    <p class="mut" style="margin:8px 0 0">Mês cumprido e mês pago são coisas separadas: o pagamento só aparece como pago quando o professor confirma.</p></div>`;
  const meses=[];for(let i=1;i<=6;i++){const mm=mesOf(addD(m+'-01',-28*i+5));if(meses.includes(mm)||(a.desde&&mm<a.desde.slice(0,7)))continue;meses.push(mm)}
  const ant=meses.length?`<div class="card"><h3 style="font-size:22px">Meses anteriores</h3>${meses.map(mm=>{const cc=cobr(a,mm),rr=resumoMes(a,mm);return `<div class="row" style="padding:8px 0;border-top:1px solid var(--line)"><span>${fmtM(mm)}<br><span class="mut">${a.tipo==='pacote'?'':rr.total?`${rr.c.feita} feita${rr.c.feita===1?'':'s'} · ${rr.c.falta} falta${rr.c.falta===1?'':'s'}`:''}</span></span><span class="sp"></span>${a.tipo==='pacote'?'':cc.st==='pago'||cc.st==='ok'?'<b class="t-ok">Pago</b>':cc.st==='analise'?'<b class="t-mid">Em análise</b>':`<b class="t-bad">Em aberto ${brl(cc.falta)}</b>`}</div>`}).join('')}</div>`:'';
  const comp=pays.length?`<details class="card"><summary><b>Comprovantes e pagamentos (${pays.length})</b></summary>${pays.map(p=>`<div class="row" style="padding:6px 0"><span>${fmtD(p.data)} · ${esc(p.ref)}${p.status==='analise'?' <span class="chip mid">Em análise</span>':''}</span><span class="sp"></span><b>${brl(p.valor)}</b>${p.comp?`<button class="btn sm" data-a="vercomp" data-p="${p.id}">Ver</button>`:''}</div>`).join('')}</details>`:'';
  return top+cobre+creditosCard(a,true)+ant+comp;
}
function abaEvol(a){
  const g=gam(a),nxt=g.lv[1],pct=Math.min(100,Math.round(100*g.xp/nxt)),m=mesOf(TODAY),r=resumoMes(a,m),s=stats(a.id);
  const ev=S.evals[a.id]||[],l=ev[ev.length-1],pr=ev[ev.length-2];
  const viz=(S.rank[a.id]||[]).map(x=>({o:{id:x.aluno_id,nome:x.nome},p:x.presentes,n:x.total,fr:x.total>=2?Math.round(100*x.presentes/x.total):-1})).sort((x,y)=>y.fr-x.fr||y.p-x.p),pos=viz.findIndex(x=>x.o.id===a.id)+1;
  const cor=['#c98b4b','#c98b4b','#9aa6ad','#e2b33c','#3f9fd6','#d9481f','#1b7a45','#e2b33c','#13a6b8'];
  const meus=S.conq.filter(c=>c.sid===a.id).sort((x,y)=>y.data.localeCompare(x.data)),ok=meus.filter(c=>c.status!=='pendente');
  const nT=ok.filter(c=>rank(c.col)===1).length,nV=ok.filter(c=>rank(c.col)===2).length,nP=ok.filter(c=>rank(c.col)===3).length;
  const mural=S.conq.filter(c=>c.status!=='pendente').sort((x,y)=>y.data.localeCompare(x.data)).slice(0,8);
  const relPend=S.conq.filter(c=>c.sid===a.id&&c.data>=addD(TODAY,-30)&&!(S.relatos||[]).some(x=>x.conq===c.id));
  return relPend.map(c=>`<div class="card" style="border:2px solid var(--sea)"><h3 style="font-size:22px">Como foi o ${esc(c.camp)}?</h3><p style="margin:6px 0 10px">Conte em 30 segundos o que funcionou e o que travou. O professor responde com um plano de treino. Vale 40 pontos.</p><button class="btn pri" data-a="relato" data-c="${c.id}">Contar como foi</button></div>`).join('')
  +`<div class="card hero"><div class="row"><div><div class="mut" style="color:#ffffffcc">Conquista atual</div><h2 style="font-size:34px">${g.lv[0]}</h2></div><span class="sp"></span><div class="big" style="font-size:34px">${g.xp} XP</div></div><div class="bar" style="margin-top:8px;background:#ffffff33"><i style="width:${pct}%;background:#fff"></i></div><div style="margin-top:6px;color:#ffffffdd">${g.lv[0]==='Diamante'?'Nível máximo':`Faltam ${nxt-g.xp} XP para o próximo nível`} · 10 XP por aula, 50 por medalha</div></div>
  <div class="card"><h3 style="font-size:22px">Frequência</h3><div class="kp3"><div><b>${r.c.feita} de ${r.c.feita+r.c.falta+r.c.confirmada+r.c.aguardando}</b><span>aulas em ${MESN[+m.slice(5)-1].toLowerCase()}</span></div><div><b>${s.freq}%</b><span>de presença</span></div><div><b>${s.p}</b><span>aulas no total</span></div></div></div>
  ${l?`<div class="card"><div class="row"><h3 style="font-size:22px">Avaliação do professor</h3><span class="sp"></span><span class="mut">${fmtD(l.data)}</span></div>${FUND.map(f=>{const dd=pr?l.notas[f]-pr.notas[f]:0;return `<div class="av5"><span>${f}</span><div class="bar"><i style="width:${(l.notas[f]||0)*20}%"></i></div><b>${l.notas[f]||0}/5</b>${dd>0?`<span class="chip ok">+${dd}</span>`:''}</div>`}).join('')}${l.com?`<p style="margin:10px 0 0">${esc(l.com)}</p>`:''}
    ${ev.length>1?`<details style="margin-top:8px"><summary class="mut">Avaliações anteriores</summary>${ev.slice(0,-1).reverse().map(e=>`<p style="margin:6px 0"><b>${fmtD(e.data)}</b> · ${FUND.map(f=>`${f} ${e.notas[f]}`).join(' · ')}${e.com?'<br>'+esc(e.com):''}</p>`).join('')}</details>`:''}</div>`:'<div class="card"><h3 style="font-size:22px">Avaliação do professor</h3><p class="mut" style="margin:4px 0 0">O professor ainda não registrou uma avaliação.</p></div>'}
  ${sentiChart(a.id,l)}
  <div class="card"><h3 style="font-size:22px">Campeonatos</h3><div class="kp4"><div><b>${ok.length}</b><span>disputado${ok.length===1?'':'s'}</span></div><div><b>${nT}</b><span>títulos</span></div><div><b>${nV}</b><span>vices</span></div><div><b>${nP}</b><span>3º lugar</span></div></div>
    ${meus.length?`<details style="margin-top:8px"><summary class="mut">Ver meus campeonatos e relatos</summary><div class="list">${meus.map(c=>`<div class="it" style="display:flex;flex-wrap:wrap;gap:6px 8px"><span class="sp" style="flex:1 1 100%"><b>${esc(c.camp)}</b><span class="mut">${fmtD(c.data)}${c.cat?' · '+esc(c.cat):''}${c.dupla?' · com '+esc(c.dupla):''}</span></span><span class="chip ${rank(c.col)<=3?'ok':''}">${esc(c.col)}</span>${c.status==='pendente'?'<span class="chip mid">Aguardando professor</span>':`<button class="btn sm" data-a="verarte" data-id="${c.id}">Arte</button>`}${(S.relatos||[]).some(x=>x.conq===c.id)?'<span class="chip ok">Relato enviado</span>':`<button class="btn sm pri" data-a="relato" data-c="${c.id}">Contar como foi</button>`}</div>`).join('')}</div>${(S.relatos||[]).filter(x=>x.sid===a.id).map(x=>relatoCard(x,false)).join('')}</details>`:''}
    <button class="btn big" data-a="novapart" style="margin-top:12px">Registrar campeonato</button><p class="mut" style="margin:6px 0 0">Os pontos valem depois que o professor confirmar.</p></div>
  <details class="card"><summary><b>Medalhas, ranking e mural da turma</b></summary>
    <div class="medals" style="margin-top:10px">${g.M.map(([n,ok2],i)=>`<div class="medal ${ok2?'':'off'}"><svg viewBox="0 0 48 48"><path d="M16 2h6l4 12h-6zM32 2h-6l-4 12h6z" fill="var(--sea)"/><circle cx="24" cy="30" r="14" fill="${cor[i]}"/><circle cx="24" cy="30" r="9" fill="none" stroke="#fff8" stroke-width="2"/></svg>${n}</div>`).join('')}</div>
    <h3 style="font-size:20px;margin-top:14px">Ranking ${menor(a)?'kids ':''}da turma no mês</h3><p class="mut" style="margin:2px 0 8px">Pela porcentagem de presença nas aulas marcadas. ${pos?`Você está em ${pos}º.`:''}</p>${viz.slice(0,8).map((x,i)=>`<div class="row" style="padding:6px 0;${x.o.id===a.id?'font-weight:700;color:var(--sea)':''}"><span style="width:2em">${i+1}º</span><span class="sp">${esc(first(x.o.nome))} ${esc(x.o.nome.split(' ').slice(-1)[0][0])}.</span><b>${x.fr<0?'—':x.fr+'%'}</b></div>`).join('')}
    <h3 style="font-size:20px;margin:14px 0 8px">Mural de conquistas</h3><div class="cqs">${mural.map(cqCard).join('')}</div></details>`;
}
function abaPerfil(a){
  const meus=S.alunos.filter(x=>x.status!=='inativo');
  const av=a.foto?`<img data-sb="fotos" data-sp="${esc(a.foto)}" alt="Foto de ${esc(a.nome)}" class="pfoto">`:`<span class="pfoto pini">${esc(ini(a.nome))}</span>`;
  const ck=(name,val,lab,on)=>`<label class="ckc"><input type="checkbox" name="${name}" value="${val}" ${on?'checked':''}><span>${lab}</span></label>`;
  return `<div class="card"><div class="row" style="flex-wrap:nowrap;align-items:center">${av}<div class="sp"><h2 style="font-size:30px">${esc(a.nome)}</h2><div class="mut">${catAluno(a)?'Nível '+catAluno(a):esc(a.nivel||'')}${a.desde?' · aluno desde '+MESES[pd(a.desde).getMonth()]+'/'+a.desde.slice(0,4):''}</div></div></div><button class="btn big" data-a="editperfil" style="margin-top:12px">Editar dados</button></div>
  <div class="card"><h3 style="font-size:22px">Quando você pode treinar</h3><p class="mut" style="margin:2px 0 10px">Usamos isso para sugerir um novo horário quando você reagenda.</p>
    <div class="cks" id="prefd">${[1,2,3,4,5,6,0].map(d=>ck('ppd',d,DIAS[d],(a.pref_dias||[]).includes(d))).join('')}</div>
    <div class="cks" id="prefp" style="margin-top:8px">${PERIODOS.map(([v,l])=>ck('ppp',v,l,(a.pref_periodos||[]).includes(v))).join('')}</div></div>
  <div class="card"><h3 style="font-size:22px">Alunos desta conta</h3>${meus.map(x=>`<div class="row" style="padding:8px 0;border-top:1px solid var(--line)"><span class="sp">${esc(x.nome)}${x.status==='pendente'?' <span class="mut">(aguardando professor)</span>':''}</span>${x.id===a.id?'<b class="t-ok">Selecionado</b>':`<button class="btn sm" data-a="pick" data-id="${x.id}">Ver</button>`}</div>`).join('')}<button class="btn big" data-a="addcad" style="margin-top:10px">Cadastrar outro aluno</button></div>
  <div class="card list menu2"><button class="it" data-a="menu"><span class="sp">Minha conta e autorização de imagem</span>›</button><button class="it" data-a="regras"><span class="sp">Regulamento</span>›</button><button class="it" data-a="logout"><span class="sp">Sair da conta</span>›</button></div>`;
}
function vAluno(){
  const a=A(ses.id),T4={aulas:['Minhas aulas',abaAulas],evol:['Evolução',abaEvol],pag:['Pagamentos',abaPag],perfil:['Perfil',abaPerfil]};
  if(!T4[aview])aview='aulas';
  const sub=aview==='pag'?esc(plano(a)):`${a.nome}${catAluno(a)?' · nível '+catAluno(a):''}`;
  return shell(T4[aview][0],sub,T4[aview][1](a),[['aulas','Aulas','agenda'],['evol','Evolução','evol'],['pag','Pagamentos','pag'],['perfil','Perfil','perfil']],aview);
}

/* ---------- PROFESSOR: grade do mês (alunos × dias) ---------- */
const GSYM={feita:['✓','cf'],falta:['F','cx'],confirmada:['·','cc'],aguardando:['?','ca'],cancelada:['C','cn'],credito:['Cr','cr'],remarcada:['→','cr'],liberada:['L','cr']};
function gradeDados(m){
  const al=S.alunos.filter(a=>a.ativo).sort((x,y)=>x.nome.localeCompare(y.nome)),dias=new Set(),rows=al.map(a=>{const L=aulasMes(a,m),c={};L.forEach(x=>{dias.add(x.d);(c[x.d]=c[x.d]||[]).push(x)});return{a,L,c,r:resumoMes(a,m),cb:cobr(a,m)}});
  return{rows,dias:[...dias].sort()};
}
function vGrade(){
  const{rows,dias}=gradeDados(mes);
  const cell=xs=>{if(!xs)return '<td></td>';const x=xs[0],[s,c]=GSYM[x.e.st],rep=!x.orig;return `<td class="${c}" title="${esc(ST_TXT(x)[0])}">${rep?'R':s}${xs.length>1?'+':''}</td>`};
  return `<div class="daynav"><button class="btn" data-a="mes" data-n="-1" aria-label="Mês anterior">‹</button><h2>${fmtM(mes)}</h2><button class="btn" data-a="mes" data-n="1" aria-label="Próximo mês">›</button></div>
  <div class="row" style="margin-bottom:10px"><button class="btn sm" data-a="alv" data-v="lista">Lista de alunos</button><button class="btn sm pri" data-a="alv" data-v="grade">Grade do mês</button><span class="sp"></span><button class="btn sm" data-a="csv">Baixar planilha</button></div>
  <div class="card gwrap"><table class="grade"><thead><tr><th class="gn">Aluno</th>${dias.map(d=>`<th>${DIAS[pd(d).getDay()].slice(0,1)}<br>${+d.slice(8)}</th>`).join('')}<th>Feitas</th><th>Faltas</th><th>Repor</th><th>Mês</th><th>Pag.</th></tr></thead>
  <tbody>${rows.map(({a,c,r,cb})=>`<tr><th class="gn"><button class="lnk" data-a="aluno" data-id="${a.id}">${esc(a.nome)}</button></th>${dias.map(d=>cell(c[d])).join('')}<td><b>${r.c.feita}</b></td><td>${r.c.falta}</td><td>${pendRep(a.id).length||''}</td><td>${a.tipo==='pacote'?a.creditos+' cr':r.cumprido?'<b class="t-ok">ok</b>':`${r.c.feita+r.c.falta}/${r.total}`}</td><td>${a.tipo==='pacote'?'—':cb.st==='pago'||cb.st==='ok'?'<b class="t-ok">pago</b>':cb.st==='analise'?'<b class="t-mid">análise</b>':cb.st==='atrasado'?'<b class="t-bad">atrasado</b>':'aberto'}</td></tr>`).join('')}</tbody></table></div>
  <p class="mut">✓ feita · F falta · · confirmada · ? sem chamada · → trocou de dia · R reposição · Cr crédito para repor · L liberou a vaga · C cancelada. Toque no nome para abrir o aluno.</p>`;
}
function baixarCsv(){
  const{rows,dias}=gradeDados(mes),q=s=>`"${String(s).replace(/"/g,'""')}"`;
  const head=['Aluno','Plano',...dias.map(d=>`${DIAS[pd(d).getDay()]} ${d.slice(8)}/${d.slice(5,7)}`),'Feitas','Faltas','Créditos para repor','Mês cumprido','Pagamento'];
  const lines=[head.map(q).join(';'),...rows.map(({a,c,r,cb})=>[a.nome,a.tipo,...dias.map(d=>c[d]?c[d].map(x=>ST_TXT(x)[0]).join(' / '):''),r.c.feita,r.c.falta,pendRep(a.id).length,r.cumprido?'sim':`${r.c.feita+r.c.falta}/${r.total}`,cb.st].map(q).join(';'))];
  const blob=new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'}),u=URL.createObjectURL(blob),l=document.createElement('a');
  l.href=u;l.download=`grade-aulas-${mes}.csv`;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);
}

const prefTxt=a=>[(a.pref_dias||[]).slice().sort((x,y)=>((x+6)%7)-((y+6)%7)).map(d=>DIAS[d]).join(', '),(a.pref_periodos||[]).map(v=>(PERIODOS.find(p=>p[0]===v)||[,''])[1]).join(', ')].filter(Boolean).join(' · ');

/* ---------- PROFESSOR: PAINEL (gráficos de gestão) ---------- */
const mesesAte=(m,n)=>{const o=[];for(let i=n-1;i>=0;i--)o.push(addM(m,-i));return o};
const MCURTO=m=>MESES[+m.slice(5)-1];
/* gráfico de barras em SVG: grupos por mês, uma barra por série; valores escritos no topo */
function svgBarras(labels,series,fmt){
  const W=340,H=180,pl=6,pr=6,pt=22,pb=26,n=labels.length,k=series.length,gw=(W-pl-pr)/n,bw=Math.min(26,(gw-10)/k);
  const max=Math.max(1,...series.flatMap(s=>s.vals));
  let g='';labels.forEach((l,i)=>{const x0=pl+gw*i+(gw-bw*k-(k-1)*3)/2;
    series.forEach((s,j)=>{const v=s.vals[i],h=(H-pt-pb)*v/max,x=x0+j*(bw+3),y=H-pb-h;
      g+=`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(h,v?1.5:0).toFixed(1)}" rx="3" fill="${s.cor}"><title>${s.nome} · ${l}: ${fmt(v)}</title></rect>`;
      if(v)g+=`<text x="${(x+bw/2).toFixed(1)}" y="${(y-5).toFixed(1)}" text-anchor="middle" font-size="${k>1?9:11}" fill="currentColor" font-weight="700">${fmt(v)}</text>`});
    g+=`<text x="${(pl+gw*i+gw/2).toFixed(1)}" y="${H-8}" text-anchor="middle" font-size="12" fill="var(--mut)">${l}</text>`});
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(series.map(s=>s.nome).join(' e '))} por mês" style="display:block;color:var(--ink);max-height:260px;margin:0 auto"><line x1="${pl}" x2="${W-pr}" y1="${H-pb}" y2="${H-pb}" stroke="var(--line)"/>${g}</svg>
  ${k>1?`<div class="leg">${series.map(s=>`<span><i style="background:${s.cor};border-color:${s.cor}"></i>${s.nome}</span>`).join('')}</div>`:''}`;
}
const kbrl=v=>v>=1000?'R$'+(v/1000).toFixed(v>=10000?0:1).replace('.',',')+'k':'R$'+Math.round(v);
function painelTopo(m,at){
  const ms=mesesAte(m,6),hoje=new Date();
  /* financeiro */
  const fin=ms.map(mm=>{let dev=0,rec=0;at.forEach(a=>{if(a.desde&&a.desde.slice(0,7)>mm)return;const c=cobr(a,mm);dev+=c.due;rec+=Math.min(c.pago,c.due||c.pago)});rec=S.pays.filter(p=>p.mes===mm&&p.status!=='analise').reduce((s,p)=>s+p.valor,0);return{dev,rec}});
  const rec=fin[5].rec,ab=at.reduce((s,a)=>s+cobr(a,m).falta,0);
  const atras=at.map(a=>({a,c:cobr(a,m)})).filter(x=>x.c.st==='atrasado');
  const analise=S.pays.filter(p=>p.status==='analise').length;
  const prox=addM(m,1),prev=at.filter(a=>a.tipo==='mensal').reduce((s,a)=>s+valorEm(a,prox),0);
  /* presença e reagendamentos (pelos estados de cada aula) */
  const pres=ms.map(mm=>{let f=0,x=0;at.forEach(a=>{const r=resumoMes(a,mm);f+=r.c.feita;x+=r.c.falta});return{f,x,p:f+x?Math.round(100*f/(f+x)):0}});
  const rg={prazo:0,cred:0,ocup:0,semocup:0,sem:0};
  at.forEach(a=>aulasMes(a,m).filter(z=>z.orig).forEach(z=>{const v=(S.att[z.k]||{})[a.id],e=z.e;
    if(v===2)e.st==='remarcada'?rg.prazo++:rg.cred++;else if(v===4)ocupada(z.k,a.id)?rg.ocup++:(e.st==='falta'?rg.semocup++:0);else if(v===0)rg.sem++}));
  const rgT=rg.prazo+rg.cred+rg.ocup+rg.semocup+rg.sem;
  /* ocupação das turmas */
  const oc=S.turmas.filter(t=>t.tipo==='turma').map(t=>{const n=Math.max(0,...t.dias.map(dw=>S.alunos.filter(a=>a.ativo&&a.turmas.includes(t.id)&&(!(a.dias_fixos||[]).length||a.dias_fixos.includes(dw))).length));return{t,n,v:t.vagas||0}}).sort((x,y)=>(y.n/(y.v||1))-(x.n/(x.v||1)));
  const livres=oc.reduce((s,o)=>s+Math.max(0,o.v-o.n),0),lot=oc.filter(o=>o.v&&o.n>=o.v).length;
  /* créditos */
  const cr=at.map(a=>({a,r:pendRep(a.id)})).filter(x=>x.r.length),crTot=cr.reduce((s,x)=>s+x.r.length,0);
  const vence=cr.flatMap(({a,r})=>r.map(k=>({a,k,ate:addD(k.slice(0,10),CRED_DIAS)}))).filter(x=>x.ate>=TODAY&&x.ate<=addD(TODAY,7)).sort((x,y)=>x.ate.localeCompare(y.ate));
  /* risco de sair */
  const risco=[];at.forEach(a=>{if(a.desde&&a.desde>addD(TODAY,-21))return;const s=stats(a.id),L=[...aulasMes(a,addM(m,-1)),...aulasMes(a,m)].filter(z=>z.orig&&z.d<=TODAY&&['feita','falta'].includes(finalSt(z.e)));
    const ult=L.slice(-2),seg=ult.length===2&&ult.every(z=>finalSt(z.e)==='falta'),rec30=L.filter(z=>z.d>=addD(TODAY,-30)),p30=rec30.filter(z=>finalSt(z.e)==='feita').length;
    const motivo=!s.last||s.last<addD(TODAY,-14)?`Sem vir desde ${s.last?fmtD(s.last):'o início'}`:seg?'Faltou as 2 últimas aulas':rec30.length>=3&&p30/rec30.length<.6?`Veio a ${p30} de ${rec30.length} aulas em 30 dias`:'';
    if(motivo)risco.push({a,motivo})});
  const pac=at.filter(a=>a.tipo==='pacote'&&a.creditos<=2);
  const pior=atras.length?`${atras.length} aluno${atras.length>1?'s':''} com mensalidade atrasada`:risco.length?`${risco.length} aluno${risco.length>1?'s':''} em risco de sair`:'nada urgente';
  const linha=(av,t,s,btn)=>`<div style="display:flex;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--line)"><span class="av">${esc(ini(av.nome))}</span><span class="sp"><b style="display:block">${esc(av.nome)}</b><span class="mut" style="display:block">${s}</span></span>${btn}</div>`;
  return `<h2 style="font-size:30px;margin-bottom:4px">${fmtM(m)}</h2><p style="margin:0 0 12px">Presença de <b>${pres[5].p}%</b>, <b>${brl(rec)}</b> recebidos e ${pior}.</p>
  <div class="kpis"><div class="card"><div class="big">${at.length}</div><div class="mut">alunos ativos</div></div><div class="card"><div class="big">${pres[5].p}%</div><div class="mut">presença no mês</div></div><div class="card"><div class="big" style="color:var(--ok)">${brl(rec)}</div><div class="mut">recebido no mês</div></div><div class="card"><div class="big" style="color:${ab?'var(--coral)':'inherit'}">${brl(ab)}</div><div class="mut">em aberto${analise?` · ${analise} comprovante(s) para conferir`:''}</div></div></div>

  <div class="card"><div class="row"><h3 style="font-size:22px">Financeiro</h3><span class="sp"></span><span class="mut">últimos 6 meses</span></div>
  ${svgBarras(ms.map(MCURTO),[{nome:'Devido',vals:fin.map(x=>x.dev),cor:'var(--line)'},{nome:'Recebido',vals:fin.map(x=>x.rec),cor:'var(--ok)'}],kbrl)}
  <p style="margin:10px 0 0">Previsão de ${MESN[+prox.slice(5)-1].toLowerCase()}: <b>${brl(prev)}</b> em mensalidades${at.some(a=>a.tipo!=='mensal')?' (sem contar pacotes e avulsas)':''}.</p>
  ${atras.length?`<h4 style="margin:12px 0 0">Atrasados</h4>${atras.map(({a,c})=>linha(a,'',`Em aberto ${brl(c.falta)} · venceu dia ${a.venc}`,`<a class="btn sm" target="_blank" rel="noopener" href="${wa(a,`Oi ${first(a.nome)}! Tudo bem? Passando para lembrar da mensalidade de ${MESN[+m.slice(5)-1].toLowerCase()} (${brl(c.falta)}). Pix: ${S.cfg.pix}. Depois é só mandar o comprovante pelo app. Obrigado!`)}">Lembrar</a>`)).join('')}`:''}</div>

  <div class="card"><div class="row"><h3 style="font-size:22px">Presença</h3><span class="sp"></span><span class="mut">% das aulas feitas</span></div>
  ${svgBarras(ms.map(MCURTO),[{nome:'Presença',vals:pres.map(x=>x.p),cor:'var(--sea)'}],v=>v+'%')}
  <p class="mut" style="margin:8px 0 0">Aula trocada no prazo conta pela aula nova. Aulas ainda por acontecer ficam de fora.</p></div>

  <div class="card"><h3 style="font-size:22px">Reagendamentos em ${MESN[+m.slice(5)-1].toLowerCase()}</h3>
  ${rgT?`<div class="stk">${[[rg.prazo,'cf'],[rg.cred,'cc'],[rg.ocup,'cr'],[rg.semocup,'cx'],[rg.sem,'cn']].filter(x=>x[0]).map(([v,c])=>`<i class="sg ${c}" style="flex:${v}"></i>`).join('')}</div>
  ${[[rg.prazo,'cf','Trocaram de dia no prazo'],[rg.cred,'cc','Guardaram como crédito'],[rg.ocup,'cr','Liberaram a vaga e alguém ocupou'],[rg.semocup,'cx','Liberaram a vaga e ninguém ocupou (falta)'],[rg.sem,'cn','Faltaram sem avisar']].map(([v,c,l])=>`<div class="row" style="padding:5px 0"><span class="leg" style="margin:0"><span><i class="${c}"></i>${l}</span></span><span class="sp"></span><b>${v}</b></div>`).join('')}`:'<p class="mut" style="margin:4px 0 0">Nenhuma troca ou falta registrada neste mês.</p>'}</div>

  <div class="card"><div class="row"><h3 style="font-size:22px">Ocupação das turmas</h3><span class="sp"></span><span class="mut">${livres} vaga${livres===1?'':'s'} livre${livres===1?'':'s'}${lot?` · ${lot} lotada${lot>1?'s':''}`:''}</span></div>
  ${oc.map(o=>`<div style="margin:9px 0"><div class="row"><span>${esc(tName(o.t))} · ${esc(o.t.nivel)}${catBadge(o.t.categoria)}</span><span class="sp"></span><b>${o.n}/${o.v}</b></div><div class="bar"><i style="width:${o.v?Math.min(100,100*o.n/o.v):0}%;background:${o.v&&o.n>=o.v?'var(--coral)':'var(--sea)'}"></i></div></div>`).join('')||'<p class="mut">Nenhuma turma cadastrada.</p>'}</div>

  <div class="card"><div class="row"><h3 style="font-size:22px">Créditos de aula em aberto</h3><span class="sp"></span><b>${crTot}</b></div>
  ${vence.length?`<p class="mut" style="margin:4px 0 0">Vencem nos próximos 7 dias:</p>${vence.map(({a,k,ate})=>linha(a,'',`Aula de ${fmtD(k.slice(0,10))} · vence ${fmtD(ate)}`,`<a class="btn sm" target="_blank" rel="noopener" href="${wa(a,`Oi ${first(a.nome)}! Você tem uma aula para repor que vence ${fmtD(ate).toLowerCase()}. Marca pelo app, na aba Aulas, em "Aulas para repor". Te espero!`)}">Avisar</a>`)).join('')}`:`<p class="mut" style="margin:4px 0 0">${crTot?'Nenhum vence nos próximos 7 dias.':'Ninguém tem aula para repor.'}</p>`}</div>

  <div class="card"><h3 style="font-size:22px">Alunos em risco de sair</h3><p class="mut" style="margin:2px 0 4px">Sem vir há 14 dias, faltou as 2 últimas aulas ou veio a menos de 60% das aulas em 30 dias.</p>
  ${risco.map(({a,motivo})=>linha(a,'',motivo,`<a class="btn sm" target="_blank" rel="noopener" href="${wa(a,`Oi ${first(a.nome)}! Senti sua falta nas aulas. Tá tudo bem? Se precisar, dá para trocar o horário pelo app. Bora voltar!`)}">WhatsApp</a>`)).join('')}
  ${pac.map(a=>linha(a,'',`Pacote acabando: ${a.creditos} crédito(s)`,`<button class="btn sm" data-a="renovar" data-id="${a.id}">+ Pacote</button>`)).join('')}
  ${!risco.length&&!pac.length?'<p class="mut" style="margin:4px 0 0">Ninguém em risco agora.</p>':''}</div>`;
}

/* ---------- PROFESSOR: HORÁRIOS EXTRAS DE REPOSIÇÃO (numa data só) ---------- */
const extrasFuturos=()=>S.turmas.filter(t=>t.tipo==='extra'&&t.data_unica>=TODAY).sort((x,y)=>(x.data_unica+x.hora).localeCompare(y.data_unica+y.hora));
const marcadosExtra=t=>{const r=S.att[t.data_unica+'|'+t.id]||{};return Object.keys(r).filter(i=>r[i]===1||r[i]===3).map(A).filter(Boolean)};
function extrasCard(){
  const ex=extrasFuturos(),comCred=S.alunos.filter(a=>a.ativo&&pendRep(a.id).length).length,by={};
  ex.forEach(t=>(by[t.data_unica]=by[t.data_unica]||[]).push(t));
  return `<div class="card" style="border:2px solid var(--ball)"><div class="row"><div class="sp"><b>Horários extras de reposição</b><div class="mut">Abra horários numa data só, como um sábado livre. Quem tem aula para repor marca pelo app. ${comCred?`Hoje ${comCred} aluno${comCred>1?'s têm':' tem'} aula para repor.`:'Hoje ninguém tem aula para repor.'}</div></div><button class="btn sm pri" data-a="newextra">+ Abrir horários</button></div>
  ${Object.keys(by).map(d=>`<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line)"><div class="row"><b>${fmtLongo(d)}</b><span class="sp"></span><button class="btn sm" data-a="avisoextra" data-d="${d}">Mensagem para o grupo</button></div>
    ${by[d].map(t=>{const ms=marcadosExtra(t),cats=ms.map(catAluno).filter(Boolean).sort();return `<div class="row" style="padding:6px 0"><span class="sp"><b>${t.hora}</b> · ${t.categoria?'Nível '+esc(t.categoria):'Nível livre'}${t.quadra?' · '+esc(t.quadra):''}<br><span class="mut">${ms.length}/${t.vagas} marcados${ms.length?': '+ms.map(a=>esc(first(a.nome))+(catAluno(a)?' ('+catAluno(a)+')':'')).join(', '):''}</span></span>${ms.length?'':`<button class="btn sm" data-a="delextra" data-id="${t.id}">Remover</button>`}</div>`}).join('')}</div>`).join('')}</div>`;
}
let xMes=mesOf(TODAY),xSel=[];
function xCal(){
  const[y,mo]=xMes.split('-').map(Number),f=new Date(y,mo-1,1).getDay(),n=new Date(y,mo,0).getDate(),ja=new Set(extrasFuturos().map(t=>t.data_unica));
  let c='';for(let i=0;i<f;i++)c+='<span></span>';
  for(let i=1;i<=n;i++){const d=`${xMes}-${pad(i)}`;
    c+=d<TODAY?`<span class="cd">${i}</span>`:`<button type="button" class="cd ${xSel.includes(d)?'cf':ja.has(d)?'cc':''}${d===TODAY?' ch':''}" data-a="xdia" data-d="${d}" aria-pressed="${xSel.includes(d)}" aria-label="${fmtLongo(d)}">${i}${ja.has(d)&&!xSel.includes(d)?'<small>aberto</small>':''}</button>`}
  return `<div class="calh"><button type="button" class="btn ic2" data-a="xcalm" data-n="-1" aria-label="Mês anterior" ${xMes<=mesOf(TODAY)?'disabled':''}>‹</button><h3>${fmtM(xMes)}</h3><button type="button" class="btn ic2" data-a="xcalm" data-n="1" aria-label="Próximo mês">›</button></div>
  <div class="calg">${['dom','seg','ter','qua','qui','sex','sáb'].map(x=>`<span class="cw">${x}</span>`).join('')}${c}</div>
  <p style="margin:8px 0 0"><b>${xSel.length?xSel.slice().sort().map(d=>fmtD(d)).join(' · '):'Nenhum dia escolhido'}</b></p>`;
}
function fExtra(){
  xMes=mesOf(TODAY);xSel=[];
  const hs=['07:00','08:00','09:00','10:00','11:00','16:00','17:00','18:00','19:00','20:00'];
  return `<div class="row"><h2>Abrir horários extras</h2><span class="sp"></span><button class="btn sm" data-a="close">Fechar</button></div>
  <p class="mut">Toque nos dias em que você vai abrir horários. Eles valem <b>só nesses dias</b>, não se repetem e somem sozinhos depois da data.</p>
  <form id="fextra"><label>Dias</label><div class="card cal" id="xcal" style="margin:4px 0">${xCal()}</div>
  <label>Horários</label><div class="cks">${hs.map(h=>`<label class="ckc"><input type="checkbox" name="xh" value="${h}"><span>${h.replace(':00','h')}</span></label>`).join('')}</div>
  <label for="xv">Vagas por horário</label><input id="xv" type="number" min="1" max="12" value="4" required>
  <label>Nível</label><div class="tri">${[['','Livre'],['D','D'],['C','C'],['B','B'],['A','A']].map(([v,l])=>`<label class="t-cat"><input type="radio" name="xc" value="${v}" ${v===''?'checked':''}>${l}</label>`).join('')}</div>
  <p class="mut" style="margin:4px 0 0">Livre: a turma se forma com quem marcar, e cada aluno vê o nível de quem já reservou.</p>
  <label for="xq">Quadra</label><input id="xq" value="Quadra 1">
  <button class="btn pri big" style="margin-top:16px">Abrir horários</button></form>`;
}
function msgExtra(d){
  const ts=extrasFuturos().filter(t=>t.data_unica===d);
  return `Pessoal, abri horários extras de reposição em ${fmtLongo(d).toLowerCase()}: ${ts.map(t=>t.hora.replace(':00','h')).join(', ')}${ts.every(t=>!t.categoria)?', com nível livre':''}.\nQuem tem aula para repor marca pelo app, em Aulas > Aulas para repor. Vagas limitadas!\n${location.origin}`;
}

/* ---------- PROFESSOR: POST DE STORIES COM OS HORÁRIOS "ABRIR TURMA" ---------- */
const POST_T=['TURMAS ABERTAS','HORÁRIOS DISPONÍVEIS','VEM JOGAR BEACH TENNIS'];
let postOpt={titulo:0,estilo:'azul',foto:null,modelo:0},postCv=null;
const divulgados=()=>S.turmas.filter(t=>t.divulgar&&t.tipo!=='extra').sort((x,y)=>((Math.min(...x.dias.map(d=>(d+6)%7))-Math.min(...y.dias.map(d=>(d+6)%7)))||x.hora.localeCompare(y.hora)));
const fotoPostUrl=()=>{const s=S.cfg.site||{},p=s.foto_post||s.foto;return p?`${SB_URL}/storage/v1/object/public/site/${encodeURI(p)}`:''};
const telFmt=t=>{t=(t||'').replace(/\D/g,'').replace(/^55(?=\d{10,11}$)/,'');return t.length===11?`(${t.slice(0,2)}) ${t.slice(2,7)}-${t.slice(7)}`:t.length===10?`(${t.slice(0,2)}) ${t.slice(2,6)}-${t.slice(6)}`:t};
function postCard(){
  const n=divulgados().length;
  return `<div class="card" style="border:2px solid var(--coral)"><div class="row"><div class="sp"><b>Post de horários para o Stories</b><div class="mut">${n?`${n} horário${n>1?'s':''} marcado${n>1?'s':''} como "Abrir turma".`:'Marque "Abrir turma" nos horários que quer divulgar (em cada turma ou horário livre).'}</div></div><button class="btn sm pri" data-a="post" ${n?'':'disabled'}>Gerar arte</button></div></div>`;
}
function fPost(){
  return `<div class="row"><h2>Post de horários</h2><span class="sp"></span><button class="btn sm" data-a="close">Fechar</button></div>
  <div class="postwrap"><canvas id="postcv" width="1080" height="1920" aria-label="Prévia da arte do post"></canvas></div>
  <label>Modelo</label><div class="tri pmods">${POST_M.map(([k,l],i)=>`<label class="t-cat"><input type="radio" name="pm" value="${i}" ${(postOpt.modelo||0)===i?'checked':''}>${l}</label>`).join('')}</div>
  <label>Título</label><div class="tri">${POST_T.map((t,i)=>`<label class="t-cat"><input type="radio" name="pt" value="${i}" ${postOpt.titulo===i?'checked':''}>${t.charAt(0)+t.slice(1).toLowerCase()}</label>`).join('')}</div>
  <label>Cores</label><div class="tri">${[['azul','Azul-marinho'],['areia','Areia']].map(([v,l])=>`<label class="t-cat"><input type="radio" name="pe" value="${v}" ${postOpt.estilo===v?'checked':''}>${l}</label>`).join('')}</div>
  <label>Sua foto</label><div class="row"><label for="pfo" class="btn" style="margin:0;font-weight:600">${fotoPostUrl()?'Trocar foto':'Escolher foto'}</label><input id="pfo" type="file" accept="image/*" style="position:absolute;opacity:0;width:1px;height:1px"><span class="mut">Foto na vertical, de você em quadra, fica melhor.</span></div>
  <div class="row" style="margin-top:14px;gap:8px"><button class="btn big pri" data-a="postshare" style="flex:1">Compartilhar</button><button class="btn big" data-a="postdl" style="flex:1">Baixar imagem</button></div>
  <p class="mut" id="postmsg" style="margin:6px 0 0">No celular, "Compartilhar" abre direto o Instagram, o WhatsApp e outros apps.</p>
  <label for="postleg">Legenda sugerida</label><textarea id="postleg" rows="5">${esc(legendaPost())}</textarea><button class="btn sm" data-a="copyposleg" style="margin-top:6px">Copiar legenda</button>`;
}
function legendaPost(){
  const s=siteCfg(S.cfg.site),ts=divulgados();
  return `${POST_T[postOpt.titulo].charAt(0)+POST_T[postOpt.titulo].slice(1).toLowerCase()} de beach tennis no ${s.local}! 🎾\n\n${ts.map(t=>`• ${diasTxt(t.dias).replace(/ \+ /g,' e ')} · ${t.hora}${t.categoria?' · '+nivelTxt(t.categoria):''}${t.publico_alvo?' · '+pubTxt(t.publico_alvo):''}`).join('\n')}\n\nChama no WhatsApp para marcar sua aula experimental. Agenda completa no link da bio.`;
}
const POST_M=[['classico','Clássico'],['atleta','Atleta'],['grade','Grade semanal'],['ingresso','Ingresso'],['poster','Pôster']];
const CATC={D:'#3f9d5c',C:'#0f8a9b',B:'#e07a12',A:'#16365f'};
function grayCv(img){const c=document.createElement('canvas'),s=Math.min(1,1400/Math.max(img.width,img.height));c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);const x=c.getContext('2d');x.drawImage(img,0,0,c.width,c.height);
  try{const d=x.getImageData(0,0,c.width,c.height),a=d.data;for(let i=0;i<a.length;i+=4){let v=.3*a[i]+.59*a[i+1]+.11*a[i+2];v=Math.min(255,Math.max(0,(v-128)*1.18+128));a[i]=a[i+1]=a[i+2]=v}x.putImageData(d,0,0)}catch(e){}return c}
function postItens(){return divulgados().map(t=>({hora:t.hora,dias:diasTxt(t.dias).toUpperCase(),dl:t.dias,nome:t.tipo==='livre'?'Nova turma':t.nivel,det:[t.categoria?nivelTxt(t.categoria):'Nível a combinar',t.publico_alvo?pubTxt(t.publico_alvo):''].filter(Boolean).join(' · '),cat:t.categoria}))}
function txt(x,t,X,Y,size,w,col,align='left',fam='"Barlow Condensed"',maxW){if(maxW)size=fit(x,t,maxW,size,w,fam);x.font=`${w} ${size}px ${fam},sans-serif`;x.fillStyle=col;x.textAlign=align;x.fillText(t,X,Y);return size}
function catBadgeCv(x,c,X,Y,s){if(!c)return;x.fillStyle=CATC[c];rr(x,X,Y,s,s*1.1,s*.25);x.fill();txt(x,c,X+s/2,Y+s*.82,s*.78,800,'#fff','center')}
function ctaPost(x,C,W,H,X=64,w){w=w||W-128;const tel=telFmt(S.cfg.whatsapp||(me&&me.tel)||'');
  if(w<760){x.fillStyle='#1fa855';rr(x,X,H-400,w,160,40);x.fill();txt(x,'CHAMA NO WHATSAPP',X+w/2,H-335,52,800,'#fff','center','"Barlow Condensed"',w-60);if(tel)txt(x,tel,X+w/2,H-268,52,800,'#fff','center','"Barlow Condensed"',w-60);txt(x,'Aula experimental · link da bio',X+w/2,H-195,30,600,C.sub,'center','Barlow',w);return}
  x.fillStyle='#1fa855';rr(x,X,H-360,w,116,58);x.fill();
  txt(x,tel?`CHAMA NO WHATSAPP ${tel}`:'CHAMA NO WHATSAPP',X+w/2,H-283,54,800,'#fff','center','"Barlow Condensed"',w-70);
  txt(x,'Aula experimental · agenda completa no link da bio',X+w/2,H-195,32,600,C.sub,'center','Barlow',w)}
function igPost(x,s,X,Y,col,align='right'){const ig=String(s.instagram||'').replace(/^@/,'');if(ig&&!isTodo(s.instagram))txt(x,'@'+ig,X,Y,38,600,col,align,'Barlow')}
async function drawPost(){
  const cv=$('#postcv');if(!cv)return;const x=cv.getContext('2d'),W=1080,H=1920,s=siteCfg(S.cfg.site),az=postOpt.estilo==='azul';
  await fontsReady();x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.shadowBlur=0;
  const C={bg1:az?'#16365f':'#f6ecd8',bg2:az?'#0c2340':'#efe0c2',tx:az?'#ffffff':'#16365f',sub:az?'#ffffffcc':'#16365fcc',acc:'#e07a12',tq:'#0f8a9b',ctx:'#16365f'};
  let img=null;const u=postOpt.foto||fotoPostUrl();if(u){try{img=await loadImg(u)}catch(e){}}
  const it=postItens(),tt=POST_T[postOpt.titulo],sub=`Beach tennis com o professor ${S.cfg.prof||''} · ${s.local}`;
  let g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,C.bg1);g.addColorStop(1,C.bg2);x.fillStyle=g;x.fillRect(0,0,W,H);
  const M=POST_M[postOpt.modelo||0][0];
  if(M==='classico'){
    const fotoH=img?820:0;
    if(img){cover(x,img,0,0,W,fotoH);const f=x.createLinearGradient(0,fotoH-420,0,fotoH);f.addColorStop(0,C.bg1+'00');f.addColorStop(1,C.bg1);x.fillStyle=f;x.fillRect(0,fotoH-420,W,420);const t=x.createLinearGradient(0,0,0,300);t.addColorStop(0,'#0008');t.addColorStop(1,'#0000');x.fillStyle=t;x.fillRect(0,0,W,300)}
    await drawLogo(x,64,150,img?78:100,'left',false);igPost(x,s,W-64,205,img?'#fff':C.tx);
    let y=img?fotoH-20:560;txt(x,tt,64,y,150,800,C.acc,'left','"Barlow Condensed"',W-128);y+=70;txt(x,sub,64,y,44,600,C.tx,'left','Barlow',W-128);
    const n=Math.min(it.length,6),gap=22,bot=H-400,ch=Math.min(170,(bot-y-50-gap*(n-1))/Math.max(n,1)),top=y+50+Math.max(0,(bot-y-50-(n*ch+gap*(n-1)))*.35);
    it.slice(0,6).forEach((t,i)=>{const cy=top+i*(ch+gap);x.save();x.shadowColor='#0003';x.shadowBlur=24;x.fillStyle='#fff';rr(x,64,cy,W-128,ch,28);x.fill();x.restore();
      x.fillStyle=C.tq;rr(x,64,cy,290,ch,28);x.fill();x.fillRect(314,cy,40,ch);
      txt(x,t.hora,209,cy+ch*.5,Math.min(64,ch*.42),800,'#fff','center');txt(x,t.dias,209,cy+ch*.5+Math.min(36,ch*.24)+6,Math.min(36,ch*.24),700,'#fff','center','"Barlow Condensed"',250);
      txt(x,t.nome,384,cy+ch*.44,Math.min(50,ch*.32),800,C.ctx,'left','"Barlow Condensed"',W-128-330);txt(x,t.det,384,cy+ch*.44+Math.min(34,ch*.22)+10,Math.min(34,ch*.22),600,'#4b5563','left','Barlow',W-128-330);
      catBadgeCv(x,t.cat,W-64-86,cy+ch/2-34,62)});
    if(it.length>6)txt(x,`e mais ${it.length-6} horários na agenda`,W/2,bot+30,34,600,C.sub,'center','Barlow');
    ctaPost(x,C,W,H);
  }
  else if(M==='atleta'){
    const LW=470;
    if(img){x.save();x.beginPath();x.rect(0,0,LW,H);x.clip();cover(x,grayCv(img),0,0,LW,H);x.restore()}
    else{x.fillStyle=C.tq;x.fillRect(0,0,LW,H);x.globalAlpha=.12;await drawLogo(x,LW/2,700,180,'center',false);x.globalAlpha=1}
    const sh=x.createLinearGradient(LW-80,0,LW,0);sh.addColorStop(0,'#0000');sh.addColorStop(1,'#0006');x.fillStyle=sh;x.fillRect(LW-80,0,80,H);
    x.fillStyle=C.bg1;x.fillRect(LW,0,W-LW,H);
    await drawLogo(x,LW+50,150,70,'left',false);
    x.fillStyle=C.acc;x.fillRect(LW-40,300,W-LW+40,190);
    const words=tt.split(' '),l1=words.slice(0,Math.ceil(words.length/2)).join(' '),l2=words.slice(Math.ceil(words.length/2)).join(' ');
    txt(x,l1,LW+30,385,96,800,'#fff','left','"Barlow Condensed"',W-LW-70);txt(x,l2,LW+30,470,96,800,'#fff','left','"Barlow Condensed"',W-LW-70);
    txt(x,`Prof. ${S.cfg.prof||''} · ${s.local}`,LW+50,550,32,600,C.sub,'left','Barlow',W-LW-90);
    const n=Math.min(it.length,7),top=610,bot=H-420,rh=Math.min(150,(bot-top)/Math.max(n,1));
    it.slice(0,7).forEach((t,i)=>{const y=top+i*rh;x.fillStyle=C.tx+'33';x.fillRect(LW+50,y,W-LW-100,2);
      txt(x,t.hora,LW+50,y+rh*.55,Math.min(70,rh*.46),800,C.tx);txt(x,t.dias,LW+50,y+rh*.55+Math.min(34,rh*.23)+4,Math.min(32,rh*.21),700,C.acc,'left','"Barlow Condensed"',180);
      txt(x,t.nome,LW+250,y+rh*.45,Math.min(40,rh*.27),800,C.tx,'left','"Barlow Condensed"',W-LW-320);txt(x,t.det,LW+250,y+rh*.45+Math.min(30,rh*.2)+8,Math.min(26,rh*.18),600,C.sub,'left','Barlow',W-LW-320)});
    if(it.length>7)txt(x,`+ ${it.length-7} horários na agenda`,LW+50,bot+10,30,600,C.sub,'left','Barlow');
    igPost(x,s,LW/2,H-120,'#fff','center');
    ctaPost(x,C,W,H,LW+40,W-LW-80);
  }
  else if(M==='grade'){
    await drawLogo(x,W/2,150,84,'center',false);
    if(img){x.save();x.beginPath();x.arc(W-170,250,110,0,7);x.clip();cover(x,img,W-280,140,220,220);x.restore();x.strokeStyle=C.acc;x.lineWidth=10;x.beginPath();x.arc(W-170,250,115,0,7);x.stroke()}
    txt(x,tt,W/2,500,130,800,C.tx,'center','"Barlow Condensed"',W-128);txt(x,sub,W/2,565,36,600,C.sub,'center','Barlow',W-128);
    const ord=[1,2,3,4,5,6,0].filter(d=>it.some(t=>t.dl.includes(d))),cols=Math.max(ord.length,1),gx=64,gw=(W-128)/cols,top=630;
    ord.forEach((d,ci)=>{const X=gx+ci*gw;x.fillStyle=C.tq;rr(x,X+6,top,gw-12,70,18);x.fill();txt(x,DIAS[d].toUpperCase(),X+gw/2,top+50,40,800,'#fff','center','"Barlow Condensed"',gw-30);
      const L=it.filter(t=>t.dl.includes(d)).sort((a,b)=>a.hora.localeCompare(b.hora)),rmax=Math.max(2,...ord.map(dd=>it.filter(t=>t.dl.includes(dd)).length)),chh=Math.min(240,(H-470-(top+90))/rmax-16);
      const off=Math.max(0,(H-470-(top+90))-rmax*(chh+16))*.3;L.forEach((t,k)=>{const Y=top+90+off+k*(chh+16),col=t.cat?CATC[t.cat]:'#7b8794';x.fillStyle=az?'#ffffff':'#ffffff';rr(x,X+6,Y,gw-12,chh,20);x.fill();x.fillStyle=col;rr(x,X+6,Y,gw-12,14,7);x.fill();x.fillRect(X+6,Y+7,gw-12,7);
        txt(x,t.hora,X+gw/2,Y+chh*.48+10,Math.min(70,chh*.34,gw*.32),800,C.ctx,'center');txt(x,t.cat?'NÍVEL '+t.cat:'NOVA TURMA',X+gw/2,Y+chh*.48+Math.min(58,chh*.26)+8,Math.min(32,gw*.17),700,col,'center','"Barlow Condensed"',gw-30);if(chh>190)txt(x,t.det.split(' · ').slice(1).join(' · ')||'',X+gw/2,Y+chh*.48+Math.min(58,chh*.26)+50,Math.min(24,gw*.12),600,'#6b7280','center','Barlow',gw-30)})});
    const ly=H-430;let lx=W/2-330;[['D','iniciante'],['C',''],['B',''],['A','avançado']].forEach(([c,l])=>{catBadgeCv(x,c,lx,ly-34,40);txt(x,l,lx+52,ly,28,600,C.sub,'left','Barlow');lx+=l?200:110});
    ctaPost(x,C,W,H);
  }
  else if(M==='ingresso'){
    x.save();x.globalAlpha=.08;x.fillStyle=C.tq;for(let k=-H;k<W+H;k+=120){x.beginPath();x.moveTo(k,0);x.lineTo(k+60,0);x.lineTo(k+60-H*.6,H);x.lineTo(k-H*.6,H);x.closePath();x.fill()}x.restore();
    if(img){x.save();x.beginPath();x.moveTo(0,0);x.lineTo(W,0);x.lineTo(W,560);x.lineTo(0,700);x.closePath();x.clip();cover(x,img,0,0,W,700);const o=x.createLinearGradient(0,0,0,700);o.addColorStop(0,'#0007');o.addColorStop(.5,'#0000');o.addColorStop(1,'#0006');x.fillStyle=o;x.fillRect(0,0,W,700);x.restore();
      x.fillStyle=C.acc;x.beginPath();x.moveTo(0,700);x.lineTo(W,560);x.lineTo(W,580);x.lineTo(0,720);x.fill()}
    await drawLogo(x,64,150,80,'left',false);igPost(x,s,W-64,205,img?'#fff':C.tx);
    let y=img?820:560;const tz=fit(x,tt,W-200,110);x.save();x.translate(64,y);x.rotate(-.035);x.fillStyle=C.acc;x.font=`800 ${tz}px "Barlow Condensed",sans-serif`;const tw=x.measureText(tt).width;rr(x,-10,-tz*.92,tw+40,tz*1.12,14);x.fill();txt(x,tt,10,0,tz,800,'#fff');x.restore();
    y+=70;txt(x,sub,64,y,36,600,C.tx,'left','Barlow',W-128);
    const n=Math.min(it.length,6),top=y+40,bot=H-410,gap=20,th=Math.min(165,(bot-top-gap*(n-1))/Math.max(n,1));
    it.slice(0,6).forEach((t,i)=>{const Y=top+i*(th+gap),SX=64+300;x.save();x.shadowColor='#0004';x.shadowBlur=20;x.fillStyle='#fff';rr(x,64,Y,W-128,th,18);x.fill();x.restore();
      x.fillStyle=C.acc;rr(x,64,Y,300,th,18);x.fill();x.fillRect(SX-20,Y,20,th);
      x.fillStyle=az?C.bg1:C.bg2;[Y,Y+th].forEach(cy=>{x.beginPath();x.arc(SX,cy,20,0,7);x.fill()});
      x.strokeStyle='#cfcac0';x.lineWidth=3;x.setLineDash([10,10]);x.beginPath();x.moveTo(SX,Y+26);x.lineTo(SX,Y+th-26);x.stroke();x.setLineDash([]);
      txt(x,t.dias,214,Y+th*.36,Math.min(34,th*.22),700,'#fff','center','"Barlow Condensed"',250);txt(x,t.hora,214,Y+th*.36+Math.min(66,th*.42)+4,Math.min(66,th*.42),800,'#fff','center');
      txt(x,'AULA DE BEACH TENNIS',SX+40,Y+th*.3,Math.min(22,th*.14),700,'#9aa3ab','left','"Barlow Condensed"');
      txt(x,t.nome,SX+40,Y+th*.3+Math.min(48,th*.3)+4,Math.min(48,th*.3),800,C.ctx,'left','"Barlow Condensed"',W-128-300-140);txt(x,t.det,SX+40,Y+th*.3+Math.min(48,th*.3)+Math.min(30,th*.19)+14,Math.min(28,th*.18),600,'#4b5563','left','Barlow',W-128-300-140);
      catBadgeCv(x,t.cat,W-64-80,Y+th/2-30,56)});
    if(it.length>6)txt(x,`e mais ${it.length-6} horários na agenda`,W/2,bot+30,32,600,C.sub,'center','Barlow');
    ctaPost(x,C,W,H);
  }
  else{ /* pôster */
    if(img){cover(x,img,0,0,W,H);const o=x.createLinearGradient(0,0,0,H);o.addColorStop(0,'#000a');o.addColorStop(.35,'#0004');o.addColorStop(.6,'#000a');o.addColorStop(1,'#000e');x.fillStyle=o;x.fillRect(0,0,W,H)}
    else{x.fillStyle=C.tq;x.globalAlpha=.25;x.beginPath();x.arc(W*.8,560,420,0,7);x.fill();x.globalAlpha=1}
    const tc=img?'#fff':C.tx;
    await drawLogo(x,64,150,80,'left',false);igPost(x,s,W-64,205,tc);
    x.save();x.font='800 300px "Barlow Condensed",sans-serif';x.textAlign='left';x.lineWidth=5;x.strokeStyle=tc;x.globalAlpha=.9;x.strokeText('BEACH',50,600);x.strokeText('TENNIS',50,870);x.restore();
    x.fillStyle=C.acc;const tz=fit(x,tt,W-180,64);x.font=`800 ${tz}px "Barlow Condensed",sans-serif`;const tw=x.measureText(tt).width;rr(x,64,930,tw+48,tz+30,(tz+30)/2);x.fill();txt(x,tt,88,930+tz+2,tz,800,'#fff');
    txt(x,sub,64,930+tz+90,34,600,img?'#ffffffdd':C.sub,'left','Barlow',W-128);
    const n=Math.min(it.length,6),top=930+tz+140,bot=H-420,rh=Math.min(120,(bot-top)/Math.max(n,1));
    it.slice(0,6).forEach((t,i)=>{const y=top+i*rh;x.fillStyle=tc;x.globalAlpha=.35;x.fillRect(64,y,W-128,2);x.globalAlpha=1;
      txt(x,t.hora,64,y+rh*.66,Math.min(62,rh*.52),800,tc);txt(x,t.dias,250,y+rh*.66,Math.min(40,rh*.34),800,C.acc,'left','"Barlow Condensed"',190);
      txt(x,t.det,W-64,y+rh*.66,Math.min(30,rh*.26),600,img?'#ffffffdd':C.sub,'right','Barlow',W-128-470)});
    if(it.length>6)txt(x,`e mais ${it.length-6} horários na agenda`,64,bot+20,30,600,img?'#ffffffcc':C.sub,'left','Barlow');
    ctaPost(x,{...C,sub:img?'#ffffffcc':C.sub},W,H);
  }
  postCv=cv;
}


/* =================== SUPABASE =================== */
const SB_URL='https://slcixghradbtrwxhkytu.supabase.co';
const SB_KEY='sb_publishable_eVM2mhMopl7kM6aerQVqdA_xkTTOV9F';
const sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true}});
let me=null;
const uid=()=>crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16)});

function toast(t,ok){let el=$('#toast');if(!el){el=document.createElement('div');el.id='toast';document.body.appendChild(el)}el.textContent=t;el.className=ok?'ok on':'on';clearTimeout(el._t);el._t=setTimeout(()=>el.className='',ok?2500:5000)}
const COL_SQL={divulgar:'post-horarios.txt',data_unica:'extras.txt',dias_fixos:'dias-fixos.txt',pref_dias:'reagendamento.txt',pref_periodos:'reagendamento.txt',publico_alvo:'pagina-publica.txt',duracao:'pagina-publica.txt',site:'pagina-publica.txt'};
function errMsg(e){const t=((e&&(e.message||''))+' '+(e&&e.details||'')).toLowerCase(),c=(t.match(/'([a-z_]+)' column|column "?([a-z_]+)"?/)||[]).slice(1).find(Boolean);
  if(c&&(/schema cache|does not exist|could not find/.test(t)))return `O banco ainda não tem o campo "${c}". Rode no Supabase o script ${COL_SQL[c]||'mais recente'} e tente de novo.`;
  if(/failed to fetch|network|load failed/.test(t))return 'Sem conexão com o servidor. Confira a internet e tente de novo.';
  if(/row-level security|permission denied|violates/.test(t))return 'O banco recusou a alteração ('+((e&&e.message)||'regra de segurança')+').';
  return 'Não foi possível salvar: '+((e&&e.message)||'erro desconhecido');}
async function run(p,msg){const r=await p;if(r&&r.error){console.error(r.error);toast(msg||errMsg(r.error));reload().then(render).catch(()=>{});throw r.error}return r}
async function all(q){let out=[],from=0;for(;;){const{data,error}=await q().range(from,from+999);if(error)throw error;out=out.concat(data||[]);if(!data||data.length<1000)break;from+=1000}return out}

const signedCache={};
async function signed(b,p){const k=b+'/'+p,c=signedCache[k];if(c&&c.exp>Date.now())return c.url;const{data,error}=await sb.storage.from(b).createSignedUrl(p,3600);if(error)throw error;signedCache[k]={url:data.signedUrl,exp:Date.now()+3000e3};return data.signedUrl}
function fillSigned(root=document){root.querySelectorAll('img[data-sp]').forEach(async im=>{if(im.dataset.done)return;im.dataset.done=1;try{im.src=await signed(im.dataset.sb,im.dataset.sp)}catch(e){}})}
function dataUrlBlob(u){const[h,b]=u.split(','),bin=atob(b),arr=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)arr[i]=bin.charCodeAt(i);return new Blob([arr],{type:h.slice(5).split(';')[0]})}
async function upload(bucket,path,dataUrl){const blob=dataUrlBlob(dataUrl);await run(sb.storage.from(bucket).upload(path,blob,{contentType:blob.type,upsert:false}),'Não foi possível enviar a imagem. Confira a internet e tente de novo.');return path}

/* ---------- carregar dados ---------- */
async function reload(){
  const since=addD(TODAY,-200),adm=me.is_admin;
  const [turmas,alunos,sess,pres,pays,avs,conq,camps,cfg,profs,rels]=await Promise.all([
    all(()=>sb.from('turmas').select('*').order('hora')),
    all(()=>sb.from('alunos').select('*').order('nome')),
    all(()=>sb.from('sessoes').select('*').gte('data',since)),
    all(()=>sb.from('presencas').select('*').gte('data',since)),
    all(()=>sb.from('pagamentos').select('*').order('data')),
    all(()=>sb.from('avaliacoes').select('*').order('data')),
    all(()=>sb.from('conquistas').select('*').order('data',{ascending:false})),
    all(()=>sb.from('campeonatos').select('*').order('data')),
    sb.from('config').select('*').eq('id',1).maybeSingle().then(r=>r.data||{}),
    adm?all(()=>sb.from('profiles').select('*')):Promise.resolve([me]),
    all(()=>sb.from('relatos').select('*').order('data',{ascending:false})).catch(()=>[])]);
  S={turmas:turmas.map(t=>({...t,dias:t.dias||[],vagas:+t.vagas,tipo:t.tipo||'turma',publico:!!t.publico})),
    alunos:alunos.map(r=>({...r,turmas:r.turmas||[],valor:+r.valor,desc:+r.descp||0,aulasPacote:r.aulas_pacote,creditos:+r.creditos||0,ativo:r.status==='ativo',foto:r.foto_path,
      precos:(r.precos&&r.precos.length?r.precos:[{desde:'2000-01',valor:+r.valor}]).map(x=>({desde:x.desde,valor:+x.valor}))})),
    att:{},attAt:{},sess:{},rep:{},lib:null,
    pays:pays.map(p=>({id:p.id,sid:p.aluno_id,mes:p.mes,valor:+p.valor,data:p.data,forma:p.forma,ref:p.ref||'',comp:p.comp_path,status:p.status})),
    evals:{},conq:conq.map(c=>({id:c.id,status:c.status||'ok',sid:c.aluno_id,nome:c.aluno_nome,col:c.col,camp:c.camp,cat:c.cat||'',data:c.data,dupla:c.dupla||'',foto:c.foto_path,modelo:c.modelo||0,legenda:c.legenda||''})),
    camps:camps.map(k=>({...k,local:k.local||'',link:k.link||'',cupom:k.cupom||'',desconto:k.desconto||'',obs:k.obs||''})),
    cfg:{prof:cfg.prof||'Bruno',pix:cfg.pix||'',whatsapp:cfg.whatsapp||'',site:cfg.site||{}},profs:{},rank:{}};
  profs.forEach(p=>S.profs[p.id]=p);
  S.relatos=rels.map(r=>({id:r.id,sid:r.aluno_id,conq:r.conquista_id,camp:r.camp||'',data:r.data,notas:r.notas||{},funcionou:r.funcionou||'',travou:r.travou||'',conf:r.confianca,resposta:r.resposta||''}));
  S.sessInfo={};sess.forEach(r=>{const k=r.data+'|'+r.turma_id;S.sess[k]=r.status;S.sessInfo[k]={motivo:r.motivo||'',repoe:r.repoe!==false}});
  pres.forEach(r=>{const k=r.data+'|'+r.turma_id;(S.att[k]=S.att[k]||{})[r.aluno_id]=r.status;(S.attAt[k]=S.attAt[k]||{})[r.aluno_id]=r.updated_at||'';if(r.rep_de)S.rep[k+'|'+r.aluno_id]=r.rep_de});
  avs.forEach(e=>(S.evals[e.aluno_id]=S.evals[e.aluno_id]||[]).push({data:e.data,notas:e.notas||{},com:e.comentario||''}));
  if(!adm)await Promise.all(S.alunos.filter(a=>a.ativo).map(a=>sb.rpc('ranking',{p_aluno:a.id}).then(r=>{S.rank[a.id]=r.data||[]})));
  if(!adm){S.lib={};await Promise.all(S.alunos.filter(a=>a.ativo).map(a=>sb.rpc('liberacoes',{p_aluno:a.id}).then(r=>{(r.data||[]).forEach(x=>{S.lib[x.data+'|'+x.turma_id+'|'+a.id]=!!x.ocupada})})))}
}

/* ---------- gravações ---------- */
const kSplit=k=>{const i=k.indexOf('|');return{data:k.slice(0,i),turma_id:k.slice(i+1)}};
function savePres(k,sid){const{data,turma_id}=kSplit(k),v=(S.att[k]||{})[sid];
  if(v===undefined)return run(sb.from('presencas').delete().match({data,turma_id,aluno_id:sid}));
  return run(sb.from('presencas').upsert({data,turma_id,aluno_id:sid,status:v,rep_de:S.rep[k+'|'+sid]||null,updated_at:new Date().toISOString()}))}
function saveSess(k){const{data,turma_id}=kSplit(k),inf=S.sessInfo[k]||{};S.sess[k]=S.sess[k]||'ok';const row={data,turma_id,status:S.sess[k]};if(S.sess[k]==='cancelada'){row.motivo=inf.motivo||null;row.repoe=inf.repoe!==false}else{row.motivo=null;row.repoe=true}return run(sb.from('sessoes').upsert(row))}
const MOTIVOS=['Chuva','Motivo pessoal do professor','Professor em campeonato ou viagem','Quadra indisponível','Feriado','Outro'];
function fCancel(k){const t=T(k.slice(11));return `<div class="row"><h2>Cancelar aula</h2><span class="sp"></span><button class="btn sm" data-a="close">Fechar</button></div>
  <p class="mut">${fmtD(k.slice(0,10))} · ${t?t.hora+' · '+esc(t.nivel):''}</p>
  <form id="fcancel" data-k="${k}"><label>Motivo</label><div style="display:grid;gap:8px">${MOTIVOS.map((m,i)=>`<label style="display:flex;gap:10px;align-items:center;font-weight:500;margin:0;border:1px solid var(--line);border-radius:12px;padding:10px 12px"><input type="radio" name="mo" value="${m}" ${i===0?'checked':''} style="width:auto;min-height:0">${m}</label>`).join('')}</div>
  <label for="mot">Detalhe <span class="mut">(opcional, aparece para os alunos)</span></label><input id="mot" placeholder="Ex.: consulta médica">
  <label style="display:flex;gap:10px;align-items:flex-start;font-weight:500;margin-top:14px"><input type="checkbox" id="mrp" checked style="width:22px;min-height:22px;flex:none;margin-top:2px"><span>Os alunos ganham uma aula de reposição <span class="mut">(desmarque em feriado, se for a sua regra)</span></span></label>
  <button class="btn pri" style="width:100%;margin-top:16px">Confirmar cancelamento</button></form>`}
const saveCred=a=>run(sb.from('alunos').update({creditos:a.creditos}).eq('id',a.id));
const payRow=p=>({id:p.id,aluno_id:p.sid,mes:p.mes,valor:p.valor,data:p.data,forma:p.forma||null,ref:p.ref||null,comp_path:p.comp||null,status:p.status});
const conqRow=c=>({id:c.id,aluno_id:c.sid||null,aluno_nome:c.nome,col:c.col,camp:c.camp,cat:c.cat||null,data:c.data,dupla:c.dupla||null,foto_path:c.foto||null,modelo:c.modelo||0,legenda:c.legenda||null});

/* =================== TELAS DE ENTRADA =================== */
let authMode='login',authErr='',busy=false;
const REGRAS=`<h3>1. Matrícula</h3><p>A matrícula é feita por este app. Menores de 18 anos são cadastrados pelo pai, mãe ou responsável, que recebe as cobranças e os avisos. Quem se matricula pelo app pode desistir em até 7 dias e recebe de volta o valor pago, descontadas as aulas feitas.</p>
<h3>2. Pagamento</h3><p>Cada aluno tem seu plano e valor, que aparecem no app. O pagamento é feito direto ao professor, por Pix ou em dinheiro; o app não gera boleto nem faz cobrança, só registra o pagamento e guarda o comprovante. Depois do Pix, envie o comprovante pelo app; o pagamento vale quando o professor confirma. Não há multa nem juros por atraso. Com mais de 15 dias de atraso, o aluno pode ficar sem fazer aula até regularizar, com a vaga reservada por 30 dias. Falta do aluno não reduz a mensalidade. Reajuste no máximo uma vez por ano, avisado com 30 dias de antecedência.</p>
<h3>3. Faltas, reagendamento e reposição</h3><p>Se não puder ir, reagende pelo app com pelo menos 3 horas de antecedência: escolha outra aula com vaga ou guarde a aula como crédito para repor em até 30 dias.</p><p>Depois desse prazo, você ainda pode liberar sua vaga pelo app até o início da aula. Se outro aluno ocupar a vaga, a aula vira crédito para você. Se ninguém ocupar, conta como falta.</p><p>Falta sem aviso não dá reposição. Crédito não usado em 30 dias vence. Aula cancelada pelo professor sempre vira crédito.</p><p>Aulas feitas (mês cumprido) e mensalidade paga são controladas separadamente: a mensalidade continua devida mesmo com faltas.</p>
<h3>4. Chuva e cancelamento</h3><p>Aula cancelada por chuva ou pelo professor nunca é perdida: vira reposição ou crédito. Com raio, a aula para na hora; se já tiverem passado 30 minutos, conta como dada.</p>
<h3>5. Cancelamento da matrícula</h3><p>Você pode cancelar quando quiser, sem multa. O cancelamento vale a partir do mês seguinte; o mês já pago segue com aulas até o fim.</p>
<h3>6. Conduta e saúde</h3><p>O aluno declara estar apto para atividade física e informa no cadastro o que o professor precisa saber sobre sua saúde. Use protetor solar e leve água. Crianças devem ser deixadas e buscadas por um adulto autorizado.</p>
<h3>7. Dados e imagem</h3><p>Seus dados servem só para organizar as aulas e só o professor vê. Cada família vê apenas os próprios dados. Dados como marca de raquete só aparecem em números gerais. Fotos e vídeos só são publicados com a autorização de imagem marcada; para menores, o professor pede um ok antes de cada publicação. Você pode pedir para ver, corrigir ou apagar seus dados a qualquer momento.</p>`;
function vAuth(){
  const cad=authMode==='cad';
  return `<header><div class="in">${ball(76)}<div><h1>B Lins BT</h1><p>Aulas de beach tennis · Beach Tennis Coach</p></div></div></header>
  <main class="login home-main">
  ${homeHero()}
  <h3 class="jaaluno">Já é aluno? Entre ou crie sua conta</h3>
  <div class="who"><button data-a="authmode" data-v="login" class="${!cad?'on':''}">Entrar</button><button data-a="authmode" data-v="cad" class="${cad?'on':''}">Criar conta</button></div>
  <form class="card" id="fauth">
  ${cad?`<p class="mut" style="margin:0 0 4px">Crie a conta com os dados de quem vai pagar. Se for para seu filho, depois você cadastra ele aqui dentro.</p>
  <label for="un">Nome completo</label><input id="un" required autocomplete="name">
  <label for="ut">WhatsApp (DDD + número)</label><input id="ut" required inputmode="tel" autocomplete="tel" placeholder="34 99999-9999">`:''}
  <label for="ue">E-mail</label><input id="ue" type="email" required autocomplete="email" inputmode="email">
  <label for="up">Senha ${cad?'<span class="mut">(mínimo 6 caracteres)</span>':''}</label><input id="up" type="password" required minlength="6" autocomplete="${cad?'new-password':'current-password'}">
  ${cad?`<div style="margin-top:14px;display:grid;gap:10px">
   <label style="display:flex;gap:10px;align-items:flex-start;font-weight:500;margin:0"><input type="checkbox" id="ar" style="width:22px;min-height:22px;flex:none;margin-top:2px"><span>Li e aceito o <button type="button" class="lnk" data-a="regras">regulamento das aulas</button>.</span></label>
   <label style="display:flex;gap:10px;align-items:flex-start;font-weight:500;margin:0"><input type="checkbox" id="ad" style="width:22px;min-height:22px;flex:none;margin-top:2px"><span>Autorizo o uso dos meus dados, e dos dados dos menores que eu cadastrar, para a gestão das aulas.</span></label>
   <label style="display:flex;gap:10px;align-items:flex-start;font-weight:500;margin:0"><input type="checkbox" id="ai" style="width:22px;min-height:22px;flex:none;margin-top:2px"><span>Autorizo o uso da minha imagem, e da imagem dos menores que eu cadastrar, nas redes do B Lins BT e no grupo de alunos. <span class="mut">(opcional)</span></span></label></div>`:''}
  <div class="err" id="aerr">${esc(authErr)}</div>
  <button class="btn pri" style="width:100%;margin-top:14px" ${busy?'disabled':''}>${busy?'Aguarde…':cad?'Criar minha conta':'Entrar'}</button>
  ${cad?'':'<p style="text-align:center;margin:12px 0 0"><button type="button" class="lnk" data-a="esqueci">Esqueci minha senha</button></p>'}
  </form></main>`;
}

/* ---------- cadastro de aluno (adulto ou filho) ---------- */
const RAQ=['Ainda não tenho','Adidas','Ama','Camewin','Drop Shot','Head','Heroe\'s','Kona','Mormaii','Quicksand','Sexy Brand','Shark','Vision','Wilson','Outra marca'];
let pendPerfil;
function fCad(){
  pendPerfil=undefined;
  const tem=S.alunos.length>0,meu=S.alunos.some(a=>a.nome===me.nome);
  const sel=(id,arr,ph)=>`<select id="${id}"><option value="">${ph||'Escolha'}</option>${arr.map(x=>`<option>${esc(x)}</option>`).join('')}</select>`;
  return `<form id="fcad" class="card">
  <h2 style="font-size:30px">${tem?'Cadastrar outro aluno':'Quem vai fazer aula?'}</h2>
  <div class="seg" style="margin:12px 0 4px"><label style="flex:1;margin:0"><input type="radio" name="pq" value="eu" ${!tem||!meu?'checked':''} style="width:auto;min-height:0"> Eu mesmo</label><label style="flex:1;margin:0"><input type="radio" name="pq" value="filho" ${tem&&meu?'checked':''} style="width:auto;min-height:0"> Meu filho(a)</label></div>
  <label for="cn">Nome completo do aluno</label><input id="cn" required value="${!tem||!meu?esc(me.nome||''):''}">
  <label for="cb">Data de nascimento</label><input id="cb" type="date" required>
  <label for="ct">WhatsApp do aluno <span class="mut">(opcional para criança)</span></label><input id="ct" inputmode="tel" value="${!tem||!meu?esc(me.tel||''):''}">
  <label for="cig">Instagram <span class="mut">(para marcar nas artes)</span></label><input id="cig" placeholder="@seuperfil">
  <label for="cnv">Nível</label>${sel('cnv',['Iniciante','Intermediário','Avançado'])}
  <label for="ctj">Há quanto tempo joga?</label>${sel('ctj',['Nunca joguei','Menos de 6 meses','6 meses a 1 ano','1 a 3 anos','Mais de 3 anos'])}
  <label for="crq">Marca da raquete</label>${sel('crq',RAQ)}
  <label for="cob">Objetivo</label>${sel('cob',['Lazer','Condicionamento físico','Competir','Socializar'])}
  <label>Quando pode treinar <span class="mut">(marque todos que servem)</span></label><div class="cks">${[1,2,3,4,5,6,0].map(x=>`<label class="ckc"><input type="checkbox" name="cpd" value="${x}"><span>${DIAS[x]}</span></label>`).join('')}</div><div class="cks" style="margin-top:8px">${PERIODOS.map(([x,l])=>`<label class="ckc"><input type="checkbox" name="cpp" value="${x}"><span>${l}</span></label>`).join('')}</div>
  <label for="ccm">Tamanho de camiseta</label>${sel('ccm',['Infantil 6','Infantil 8','Infantil 10','Infantil 12','Infantil 14','PP','P','M','G','GG','XGG'])}
  <label for="cem">Contato de emergência (nome e telefone)</label><input id="cem">
  <label for="csd">Algo de saúde que o professor precisa saber? <span class="mut">(opcional)</span></label><input id="csd" placeholder="Ex.: lesão no joelho, alergia, asma">
  <label for="ccc">Como conheceu as aulas?</label>${sel('ccc',['Indicação de amigo','Instagram','No clube','Já fui aluno','Outro'])}
  <label>Foto do rosto <span class="mut">(opcional)</span></label><label for="cfo" class="btn" style="display:inline-flex;align-items:center;margin:0;font-weight:600">Escolher foto</label><input id="cfo" type="file" accept="image/*" style="position:absolute;opacity:0;width:1px;height:1px"><img id="cfp" alt="" style="display:none;width:90px;height:90px;border-radius:50%;object-fit:cover;margin-top:8px">
  <div class="err" id="cerr"></div>
  <button class="btn pri" style="width:100%;margin-top:16px">Enviar cadastro</button>
  ${tem?'<button type="button" class="btn" style="width:100%;margin-top:8px" data-a="cadcancel">Cancelar</button>':''}
  </form>`;
}
let showCad=false;

/* ---------- instalar na tela inicial ---------- */
let installEvt=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;render()});
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone;
function installCard(){
  if(standalone())return'';let dis=false;try{dis=localStorage.getItem('blins-inst')==='x'}catch(e){}if(dis)return'';
  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
  return `<div class="card" style="border:2px dashed var(--sea)"><div class="row"><h3 style="font-size:22px">Instale o app no celular</h3><span class="sp"></span><button class="btn sm" data-a="instx" aria-label="Fechar aviso">Agora não</button></div>
  ${installEvt?'<button class="btn pri" data-a="install" style="margin-top:8px">Instalar app</button>':ios?'<p style="margin:6px 0 0">No Safari, toque em <b>Compartilhar</b> (o quadrado com a seta) e depois em <b>Adicionar à Tela de Início</b>.</p>':'<p style="margin:6px 0 0">No Chrome, toque nos <b>três pontinhos ⋮</b> e depois em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.</p>'}</div>`;
}

/* ---------- perfil do aluno e participação ---------- */
function fMeuPerfil(a){pendPerfil=undefined;
  return `<div class="row"><h2>Meu perfil</h2><span class="sp"></span><button class="btn sm" data-a="close">Fechar</button></div>
  <form id="fmeuperfil" data-id="${a.id}"><div style="text-align:center;margin:10px 0">${a.foto?`<img id="cfp" data-sb="fotos" data-sp="${esc(a.foto)}" alt="Sua foto" class="pfoto" style="width:120px;height:120px">`:`<img id="cfp" alt="" class="pfoto" style="width:120px;height:120px;display:none"><span class="pfoto pini" id="cfi" style="width:120px;height:120px;font-size:44px;margin:auto">${esc(ini(a.nome))}</span>`}</div>
  <div style="text-align:center"><label for="cfo" class="btn" style="display:inline-flex;align-items:center;margin:0;font-weight:600">${a.foto?'Trocar foto':'Colocar foto'}</label><input id="cfo" type="file" accept="image/*" style="position:absolute;opacity:0;width:1px;height:1px"></div>
  <label for="pig">Instagram</label><input id="pig" value="${esc(a.instagram||'')}" placeholder="@seuperfil">
  <label for="prq">Marca da raquete</label><select id="prq"><option value="">Escolha</option>${RAQ.map(x=>`<option ${a.raquete===x?'selected':''}>${esc(x)}</option>`).join('')}</select>
  <button class="btn pri" style="width:100%;margin-top:16px">Salvar</button></form>`}
function fPart(a){pendFoto=undefined;
  return `<div class="row"><h2>Registrar participação</h2><span class="sp"></span><button class="btn sm" data-a="close">Fechar</button></div>
  <p class="mut">O professor confere e confirma. Depois disso, o resultado aparece no seu perfil e vale pontos.</p>
  <form id="fpart" data-id="${a.id}"><label for="xn">Campeonato</label><input id="xn" required list="xnl" placeholder="Ex.: Confra Beach Jockey Club"><datalist id="xnl">${S.camps.map(k=>`<option value="${esc(k.nome)}">`).join('')}</datalist>
  <label for="xd">Data</label><input id="xd" type="date" value="${TODAY}">
  <label for="xk">Categoria</label><input id="xk" placeholder="Ex.: Categoria C masculina">
  <label for="xc">Até onde você foi?</label><select id="xc">${['Campeão','Campeã','Vice-campeão','Vice-campeã','3º lugar','Semifinal','Quartas de final','Oitavas de final','Fase de grupos'].map(x=>`<option>${x}</option>`).join('')}</select>
  <label for="xp">Parceiro(a) de dupla</label><input id="xp">
  <label>Foto do campeonato <span class="mut">(opcional, vira a arte)</span></label><label for="qf" class="btn" style="display:inline-flex;align-items:center;margin:0;font-weight:600">Escolher foto</label><input id="qf" type="file" accept="image/*" style="position:absolute;opacity:0;width:1px;height:1px"><img id="qfp" alt="" style="display:none;max-width:160px;border-radius:10px;margin-top:8px">
  <div class="err" id="qerr"></div>
  <button class="btn pri" style="width:100%;margin-top:16px">Enviar para o professor</button></form>`}

/* =================== RENDER =================== */
let PUB=false;
function render(){
  if(PUB)return;
  let h;
  if(!me)h=vAuth();
  else if(me.is_admin){const V={hoje:vHoje,alunos:vAlunos,pag:vPag,agenda:vAgenda,eventos:vEventos,painel:vPainel};h=shell('B Lins BT',`Aulas de beach tennis · Professor ${S.cfg.prof}`,(V[view]||vHoje)(),[['hoje','Presença','hoje'],['alunos','Alunos','alunos'],['pag','Pagamentos','pag'],['agenda','Agenda','agenda'],['eventos','Eventos','medal'],['painel','Painel','painel']],view)}
  else{
    const meus=S.alunos.filter(a=>a.status!=='inativo');
    if(!meus.length||showCad)h=`<header><div class="in">${ball(52)}<div><h1>B Lins BT</h1><p>Olá, ${esc(first(me.nome||''))}</p></div><span class="sp"></span><button class="ic" data-a="menu" aria-label="Menu">⋯</button></div></header><main>${fCad()}</main>`;
    else{
      if(!ses||!meus.some(a=>a.id===ses.id))ses={role:'aluno',id:(meus.find(a=>a.ativo)||meus[0]).id};
      const a=A(ses.id);
      const sw=meus.length>1?`<div class="row" style="margin-bottom:12px;gap:8px">${meus.map(x=>`<button class="btn sm ${x.id===a.id?'pri':''}" data-a="pick" data-id="${x.id}">${esc(first(x.nome))}</button>`).join('')}</div>`:'';
      if(a.status==='pendente')h=`<header><div class="in">${ball(52)}<div><h1>Minhas aulas</h1><p>${esc(a.nome)}</p></div><span class="sp"></span><button class="ic" data-a="menu" aria-label="Menu">⋯</button></div></header><main>${sw}<div class="card hero"><h2 style="font-size:32px">Cadastro enviado!</h2><p style="margin:8px 0 0">O professor vai confirmar a turma e o valor de ${esc(first(a.nome))}. Assim que ele aprovar, as aulas aparecem aqui.</p></div>${installCard()}</main>`;
      else{h=vAluno().replace('<main>','<main>'+sw+(aview==='aulas'?installCard():''))}
    }
  }
  const f=document.activeElement&&document.activeElement.id==='busca';
  $('#app').innerHTML=h;fillThumbs($('#app'));fillSigned($('#app'));
  if(f){const b=$('#busca');b.focus();b.setSelectionRange(b.value.length,b.value.length)}
}
function modal(h){$('#sheet').innerHTML=h;$('#modal').classList.add('on');$('#sheet').scrollTop=0;fillSigned($('#sheet'))}
function close(){$('#modal').classList.remove('on');st=null}

function mark(k,sid){
  const rec=S.att[k]||(S.att[k]={});
  const a=A(sid),v=rec[sid];
  let nv=v===1?0:v===0?undefined:1;
  if(nv===undefined){delete rec[sid];delete S.rep[k+'|'+sid]}else rec[sid]=nv;
  const ops=[];if(!S.sess[k])ops.push(saveSess(k));
  ops.push(savePres(k,sid));
  if(a.tipo==='pacote'&&!S.rep[k+'|'+sid]){const c0=a.creditos;if(v!==1&&nv===1)a.creditos--;if(v===1&&nv!==1)a.creditos++;if(c0!==a.creditos)ops.push(saveCred(a))}
  return Promise.all(ops);
}

const lkB=(b,on)=>{if(!b)return;b.disabled=!!on;if(on){b.dataset.t=b.textContent;b.textContent='Salvando…'}else if(b.dataset.t)b.textContent=b.dataset.t};
/* =================== EVENTOS =================== */
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-a]');if(!b||b.tagName==='SELECT')return;
  const d=b.dataset,a=d.id&&A(d.id);
  try{switch(d.a){
    case'authmode':authMode=d.v;authErr='';render();break;
    case'regras':modal(`<div class="row"><h2>Regulamento</h2><span class="sp"></span><button class="btn sm" data-a="close">Fechar</button></div><div class="regras">${REGRAS}</div>`);break;
    case'esqueci':modal(`<div class="row"><h2>Esqueceu a senha?</h2><span class="sp"></span><button class="btn sm" data-a="close">Fechar</button></div><p>Fale com o professor pelo WhatsApp que ele ajuda você a voltar para a sua conta.</p>`);break;
    case'nav':if(me.is_admin)view=d.v;else aview=d.v;render();scrollTo(0,0);break;
    case'pick':ses={role:'aluno',id:d.id};render();break;
    case'addcad':showCad=true;render();scrollTo(0,0);break;
    case'cadcancel':showCad=false;render();break;
    case'instx':try{localStorage.setItem('blins-inst','x')}catch(x){}render();break;
    case'install':if(installEvt){installEvt.prompt();installEvt=null}break;
    case'day':day=+d.n===0?TODAY:addD(day,+d.n);render();break;
    case'mes':mes=addM(mes,+d.n);render();break;
    case'mark':{const p=mark(d.k,d.s);render();await p}break;
    case'allpres':{const t=T(d.k.slice(11)),rec=S.att[d.k]||(S.att[d.k]={}),ops=[];if(!S.sess[d.k])ops.push(saveSess(d.k));
      const rows=[];S.alunos.filter(x=>x.ativo&&membroK(x,d.k)).forEach(x=>{if(rec[x.id]===undefined){rec[x.id]=1;rows.push({...kSplit(d.k),aluno_id:x.id,status:1});if(x.tipo==='pacote'){x.creditos--;ops.push(saveCred(x))}}});
      render();if(rows.length)ops.push(run(sb.from('presencas').upsert(rows)));await Promise.all(ops)}break;
    case'cancel':modal(fCancel(d.k));break;
    case'descancel':S.sess[d.k]='ok';render();await saveSess(d.k);toast('Aula reativada.',1);break;
    case'marcarep':{const ap=A(ses.id),t=T(d.k.slice(11));modal(`<div class="row"><h2>Marcar reposição</h2><span class="sp"></span><button class="btn sm" data-a="close">Fechar</button></div><div class="card" style="margin:10px 0"><div class="mut">Repondo a aula de</div><h3 style="font-size:26px">${fmtLongo(d.k.slice(0,10))}${t?' · '+t.hora:''}</h3><p class="mut" style="margin:2px 0 0">Vale até ${fmtD(addD(d.k.slice(0,10),CRED_DIAS))}</p></div><div id="reagbox"><p class="mut">Buscando horários com vaga…</p></div>`);await opcoesReag(ap,d.k,'credito')}break;
    case'dia':sheetDia(d.d);break;
    case'calm':calMes=addM(calMes,+d.n);render();break;
    case'reag':await abrirReag(d.k);break;
    case'reagok':{const sid=ses.id,{data:od,turma_id:ot}=kSplit(d.k),{data:nd,turma_id:nt}=kSplit(d.n);lkB(b,1);
      if(d.m==='trocar'&&(S.att[d.k]||{})[sid]!==2){const r1=await sb.from('presencas').insert({data:od,turma_id:ot,aluno_id:sid,status:2});if(r1.error){lkB(b,0);close();toast('O prazo para trocar esta aula terminou. Abra de novo para ver as opções.');await reload();render();break}(S.att[d.k]=S.att[d.k]||{})[sid]=2}
      const r2=await sb.from('presencas').insert({data:nd,turma_id:nt,aluno_id:sid,status:3,rep_de:d.k});lkB(b,0);close();
      if(r2.error){await reload();render();toast('Essa vaga acabou de ser ocupada. Sua aula ficou guardada como crédito: escolha outro horário em Aulas para repor.');break}
      (S.att[d.n]=S.att[d.n]||{})[sid]=3;S.rep[d.n+'|'+sid]=d.k;calMes=mesOf(nd);aview='aulas';render();scrollTo(0,0);toast(`Aula remarcada para ${fmtD(nd).toLowerCase()}, ${(T(nt)||{}).hora||''}.`,1)}break;
    case'guardar':{const{data,turma_id}=kSplit(d.k);lkB(b,1);const r=await sb.from('presencas').insert({data,turma_id,aluno_id:ses.id,status:2});lkB(b,0);close();
      if(r.error){await reload();render();toast('O prazo para trocar esta aula terminou.');break}(S.att[d.k]=S.att[d.k]||{})[ses.id]=2;render();toast(`Aula guardada como crédito. Marque a reposição até ${fmtD(addD(data,CRED_DIAS))}.`,1)}break;
    case'liberar':{const{data,turma_id}=kSplit(d.k);lkB(b,1);const r=await sb.from('presencas').insert({data,turma_id,aluno_id:ses.id,status:4});lkB(b,0);close();
      if(r.error){await reload();render();toast('Não deu para liberar a vaga. Se a aula já começou, avise o professor no WhatsApp.');break}(S.att[d.k]=S.att[d.k]||{})[ses.id]=4;S.lib&&(S.lib[d.k+'|'+ses.id]=false);render();toast('Vaga liberada. Se outro aluno ocupar, a aula vira crédito para você.',1)}break;
    case'desfaz':{const{data,turma_id}=kSplit(d.k);close();const r=await sb.from('presencas').delete().match({data,turma_id,aluno_id:ses.id});if(r.error){toast('Não deu para desfazer agora.');break}delete (S.att[d.k]||{})[ses.id];render();toast('Pronto, você está confirmado nessa aula.',1)}break;
    case'alv':alView=d.v;render();break;
    case'csv':baixarCsv();break;
    case'escolherep':{const{data,turma_id}=kSplit(d.k),rec=S.att[d.k]||(S.att[d.k]={});rec[ses.id]=3;S.rep[d.k+'|'+ses.id]=d.r;close();render();
      await run(sb.from('presencas').insert({data,turma_id,aluno_id:ses.id,status:3,rep_de:d.r}),'Não deu para marcar a reposição. Tente de novo ou fale com o professor.');toast('Reposição marcada! O professor já vê seu nome na turma.',1)}break;
    case'desmarcarep':{const{data,turma_id}=kSplit(d.k);delete (S.att[d.k]||{})[ses.id];delete S.rep[d.k+'|'+ses.id];render();await run(sb.from('presencas').delete().match({data,turma_id,aluno_id:ses.id}));toast('Reposição desmarcada. Você pode escolher outra aula.',1)}break;
    case'aluno':modal(fAluno(a));break;
    case'newaluno':modal(fAluno(null));break;
    case'ativo':a.status=a.ativo?'inativo':'ativo';a.ativo=!a.ativo;close();render();await run(sb.from('alunos').update({status:a.status}).eq('id',a.id));break;
    case'recusar':if(b.dataset.ok){close();S.alunos=S.alunos.filter(x=>x.id!==a.id);render();await run(sb.from('alunos').delete().eq('id',a.id));if(a.foto)sb.storage.from('fotos').remove([a.foto]);toast('Cadastro recusado e apagado.',1)}else{b.dataset.ok=1;b.textContent='Toque de novo para recusar e apagar'}break;
    case'editperfil':modal(fMeuPerfil(A(ses.id)));break;
    case'site':modal(fSite());break;
    case'relato':{const c=S.conq.find(q=>q.id===d.c);modal(fRelato(A(ses.id),c))}break;
    case'novapart':modal(fPart(A(ses.id)));break;
    case'confconq':{const c=S.conq.find(q=>q.id===d.id);c.status='ok';render();await run(sb.from('conquistas').update({status:'ok'}).eq('id',c.id));toast('Resultado confirmado! Já vale pontos para o aluno.',1)}break;
    case'delpart':if(b.dataset.ok){const c=S.conq.find(q=>q.id===d.id);S.conq=S.conq.filter(q=>q!==c);close();render();await run(sb.from('conquistas').delete().eq('id',c.id))}else{b.dataset.ok=1;b.textContent='Toque de novo para apagar'}break;
    case'turma':modal(fTurma(T(d.id)));break;
    case'newturma':modal(fTurma(null));break;
    case'newextra':modal(fExtra());break;
    case'post':postOpt.foto=null;modal(fPost());drawPost();break;
    case'copyposleg':navigator.clipboard?.writeText($('#postleg').value).then(()=>{b.textContent='Copiada!'},()=>{b.textContent='Selecione e copie o texto'});break;
    case'postdl':case'postshare':{if(!postCv){$('#postmsg').textContent='Aguarde a arte terminar de carregar.';break}
      const blob=await new Promise(r=>postCv.toBlob(r,'image/jpeg',.92)),file=new File([blob],`horarios-${TODAY}.jpg`,{type:'image/jpeg'});
      if(d.a==='postshare'&&navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],text:$('#postleg').value})}catch(x){}break}
      const u=URL.createObjectURL(blob),l=document.createElement('a');l.href=u;l.download=file.name;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),3000);
      if(d.a==='postshare')$('#postmsg').textContent='Seu navegador não compartilha imagem direto. A arte foi baixada: poste pelo Instagram.'}break;
    case'xdia':xSel=xSel.includes(d.d)?xSel.filter(x=>x!==d.d):[...xSel,d.d];$('#xcal').innerHTML=xCal();break;
    case'xcalm':xMes=addM(xMes,+d.n);if(xMes<mesOf(TODAY))xMes=mesOf(TODAY);$('#xcal').innerHTML=xCal();break;
    case'delextra':{const t=T(d.id);if(t&&marcadosExtra(t).length){toast('Alguém já marcou esse horário. Para desmarcar, cancele a aula em Presença.');break}
      const r=await sb.from('turmas').delete().eq('id',d.id);if(r.error){toast('Não deu para remover agora.');break}S.turmas=S.turmas.filter(x=>x.id!==d.id);render();toast('Horário removido.',1)}break;
    case'avisoextra':{const tx=msgExtra(d.d);modal(`<div class="row"><h2>Mensagem para o grupo</h2><span class="sp"></span><button class="btn sm" data-a="close">Fechar</button></div><textarea id="leg" rows="6">${esc(tx)}</textarea><button class="btn big pri" data-a="copyleg" style="margin-top:10px">Copiar mensagem</button><a class="btn big" style="margin-top:8px" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(tx)}">Abrir no WhatsApp</a>`)}break;
    case'delturma':{const n=S.alunos.filter(x=>x.turmas.includes(d.id));if(b.dataset.ok){S.turmas=S.turmas.filter(t=>t.id!==d.id);n.forEach(x=>x.turmas=x.turmas.filter(t=>t!==d.id));close();render();
      await Promise.all(n.map(x=>run(sb.from('alunos').update({turmas:x.turmas}).eq('id',x.id))));await run(sb.from('turmas').delete().eq('id',d.id));await reload();render()}
      else{b.dataset.ok=1;b.textContent=`Toque de novo para excluir (apaga também o histórico de presença desta turma${n.length?` e tira ${n.length} aluno(s) dela`:''})`}}break;
    case'pay':modal(fPay(a,mes,false));break;
    case'sendcomp':modal(fPay(A(ses.id),mesOf(TODAY),true));break;
    case'pays':modal(fPays(a,mes));break;
    case'vercomp':{const p=S.pays.find(x=>x.id===d.p);if(p&&p.comp)modal(`<div class="row"><h2>Comprovante</h2><span class="sp"></span><button class="btn sm" data-a="close">Fechar</button></div><p class="mut">${fmtD(p.data)} · ${brl(p.valor)} · ${esc(p.forma||'')}</p><img data-sb="comprovantes" data-sp="${esc(p.comp)}" alt="Comprovante de pagamento" style="width:100%;border-radius:12px;min-height:200px;background:var(--line)">`)}break;
    case'confpay':{const p=S.pays.find(x=>x.id===d.p);p.status='ok';modal(fPays(A(p.sid),p.mes));render();await run(sb.from('pagamentos').update({status:'ok'}).eq('id',p.id))}break;
    case'delpay':if(b.dataset.ok){const p=S.pays.find(x=>x.id===d.p);S.pays=S.pays.filter(x=>x!==p);modal(fPays(A(p.sid),p.mes));render();await run(sb.from('pagamentos').delete().eq('id',p.id));if(p.comp)sb.storage.from('comprovantes').remove([p.comp])}else{b.dataset.ok=1;b.textContent=d.r?'Toque de novo para recusar':'Toque de novo para excluir'}break;
    case'renovar':{const p={id:uid(),sid:a.id,mes:mesOf(TODAY),valor:valorEm(a,mesOf(TODAY)),data:TODAY,forma:'Pix',ref:`Pacote ${a.aulasPacote} aulas`,comp:null,status:'ok'};S.pays.push(p);a.creditos+=a.aulasPacote;render();await run(sb.from('pagamentos').insert(payRow(p)));await saveCred(a)}break;
    case'aviso':{const rec=S.att[d.k]||(S.att[d.k]={}),{data,turma_id}=kSplit(d.k);
      if(rec[ses.id]===2){delete rec[ses.id];render();await run(sb.from('presencas').delete().match({data,turma_id,aluno_id:ses.id}),'Não deu para desfazer o aviso agora. Tente de novo.')}
      else{rec[ses.id]=2;render();await run(sb.from('presencas').insert({data,turma_id,aluno_id:ses.id,status:2}),'Não deu para avisar a falta agora. Tente de novo ou avise o professor no WhatsApp.');toast('Pronto! O professor já sabe que você não vai.',1)}}break;
    case'copypix':navigator.clipboard?.writeText(S.cfg.pix).then(()=>{b.textContent='Copiado!'},()=>{b.textContent='Copie: '+S.cfg.pix});break;
    case'evtab':evTab=d.v;render();break;
    case'newconq':modal(fConq(null));break;
    case'editconq':modal(fConq(S.conq.find(q=>q.id===d.id)));break;
    case'delconq':if(b.dataset.ok){const c=S.conq.find(q=>q.id===d.id);S.conq=S.conq.filter(q=>q!==c);close();render();await run(sb.from('conquistas').delete().eq('id',c.id));if(c.foto)sb.storage.from('fotos').remove([c.foto])}else{b.dataset.ok=1;b.textContent='Toque de novo para excluir'}break;
    case'studio':openStudio(d.id,true);break;
    case'verarte':openStudio(d.id,me.is_admin);break;
    case'fmt':st.fmt=d.v;drawStudio();break;
    case'model':{const c=S.conq.find(q=>q.id===st.id);c.modelo=+d.m;drawStudio();await run(sb.from('conquistas').update({modelo:c.modelo}).eq('id',c.id))}break;
    case'ai':{const c=S.conq.find(q=>q.id===st.id);c.legs=legLocal(c);c.legenda=c.legs[0].texto;drawStudio();await run(sb.from('conquistas').update({legenda:c.legenda}).eq('id',c.id))}break;
    case'pickleg':{const c=S.conq.find(q=>q.id===st.id);c.legenda=c.legs[+d.i].texto;drawStudio();await run(sb.from('conquistas').update({legenda:c.legenda}).eq('id',c.id))}break;
    case'copyleg':navigator.clipboard?.writeText($('#leg').value).then(()=>{b.textContent='Copiada!'},()=>{b.textContent='Selecione e copie o texto'});break;
    case'copy':navigator.clipboard?.writeText(d.t).then(()=>{b.textContent='Copiado!'},()=>{b.textContent='Copie: '+d.t});break;
    case'link':{const u=location.origin+(d.u==='agenda'?'/?agenda':'');navigator.clipboard?.writeText(u).then(()=>{b.textContent='Link copiado!'},()=>{b.textContent=u})}break;
    case'dl':case'share':{const msg=$('#dlmsg');if(!lastCv){msg.textContent='Aguarde a arte terminar de carregar.';return}
      const c=S.conq.find(q=>q.id===st.id),blob=await new Promise(r=>lastCv.toBlob(r,'image/jpeg',.92));
      const fn=`conquista-${(c.nome||'aluno').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,'-')}-${st.fmt}.jpg`,file=new File([blob],fn,{type:'image/jpeg'});
      if(d.a==='share'&&navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],text:$('#leg')?$('#leg').value:''})}catch(x){}break}
      const u=URL.createObjectURL(blob),l=document.createElement('a');l.href=u;l.download=fn;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);
      msg.textContent=d.a==='share'?'Este aparelho não compartilha direto: a imagem foi baixada.':'Imagem baixada.'}break;
    case'newcamp':modal(fCamp(null));break;
    case'editcamp':modal(fCamp(S.camps.find(k=>k.id===d.id)));break;
    case'delcamp':if(b.dataset.ok){S.camps=S.camps.filter(k=>k.id!==d.id);close();render();await run(sb.from('campeonatos').delete().eq('id',d.id))}else{b.dataset.ok=1;b.textContent='Toque de novo para excluir'}break;
    case'close':close();break;
    case'menu':modal(`<div class="row"><h2>Menu</h2><span class="sp"></span><button class="btn sm" data-a="close">Fechar</button></div>
      ${me.is_admin?`<form id="fcfg"><label for="cp">Seu nome</label><input id="cp" value="${esc(S.cfg.prof)}"><label for="cx">Chave Pix (aparece para os alunos e na cobrança)</label><input id="cx" value="${esc(S.cfg.pix)}"><label for="cw">WhatsApp para aula experimental <span class="mut">(aparece na agenda pública)</span></label><input id="cw" inputmode="tel" value="${esc(S.cfg.whatsapp||me.tel||'')}"><button class="btn pri" style="margin-top:12px">Salvar</button></form>
      <h3 style="font-size:22px;margin-top:20px">Link do app para os alunos</h3><p style="margin:4px 0 8px;word-break:break-all"><b>${esc(location.origin)}</b></p><button class="btn sm" data-a="link">Copiar link</button>
      <h3 style="font-size:22px;margin-top:20px">Página pública</h3><p class="mut" style="margin:4px 0 8px">Local, mapa, aula experimental, valores, Instagram, foto de capa e depoimentos.</p><button class="btn sm pri" data-a="site">Editar página pública</button>
      <h3 style="font-size:22px;margin-top:20px">Agenda pública (aula experimental)</h3><p style="margin:4px 0 8px;word-break:break-all"><b>${esc(location.origin)}/?agenda</b></p><div class="row"><button class="btn sm" data-a="link" data-u="agenda">Copiar link</button><a class="btn sm" href="./?agenda" target="_blank" rel="noopener">Ver como visitante</a></div>`
      :`<form id="fperfil"><label for="pn">Seu nome</label><input id="pn" value="${esc(me.nome||'')}"><label for="pt">WhatsApp</label><input id="pt" inputmode="tel" value="${esc(me.tel||'')}">
      <label style="display:flex;gap:10px;align-items:flex-start;font-weight:500;margin-top:12px"><input type="checkbox" id="pi" ${me.aceite_imagem?'checked':''} style="width:22px;min-height:22px;flex:none;margin-top:2px"><span>Autorizo o uso de imagem nas redes do B Lins BT e no grupo de alunos.</span></label>
      <button class="btn pri" style="margin-top:12px">Salvar</button></form>`}
      <div class="row" style="margin-top:18px"><button class="btn" data-a="regras">Regulamento</button><button class="btn" data-a="logout">Sair</button></div>
      <p class="mut" style="margin-top:14px">Conectado como ${esc(me.email||'')}</p>`);break;
    case'logout':await sb.auth.signOut();me=null;S=null;ses=null;authMode='login';authErr='';showCad=false;close();render();break;
  }}catch(err){console.error(err)}
});
$('#modal').addEventListener('click',e=>{if(e.target.id==='modal')close()});

let legT;
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.id==='busca'){busca=t.value;render()}
  const m=t.id.match(/^ev(\d)$/);if(m)$('#evo'+m[1]).textContent=t.value;
  if(t.id==='leg'&&st){const c=S.conq.find(q=>q.id===st.id);c.legenda=t.value;const w=$('#walink');if(w)w.href='https://wa.me/?text='+encodeURIComponent(t.value);clearTimeout(legT);legT=setTimeout(()=>run(sb.from('conquistas').update({legenda:c.legenda}).eq('id',c.id)).catch(()=>{}),900)}
});
function readImg(file,max,type){return new Promise((res,rej)=>{const u=URL.createObjectURL(file),i=new Image();i.onload=()=>{const s=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.round(i.width*s);c.height=Math.round(i.height*s);c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL(type,.82))};i.onerror=()=>{URL.revokeObjectURL(u);rej()};i.src=u})}
document.addEventListener('change',async e=>{
  const t=e.target;
  if(t.id==='filtro'){filtro=t.value;render();return}
  if(t.id==='ftp'){$('#faluno').dataset.t=t.value;return}
  if(t.name==='tt'){const p=$('#tpub');if(p)p.checked=t.value==='livre';const l=$('#tpubl');if(l)l.textContent=t.value==='livre'?'Mostrar na agenda pública':'Tenho vaga disponível nesta turma';const vb=$('#vagabox');if(vb)vb.style.display=p&&p.checked?'':'none';return}
  if(t.id==='tpub'){const vb=$('#vagabox');if(vb)vb.style.display=t.checked?'':'none';return}
  if(t.dataset.a==='addsess'&&t.value){const k=t.dataset.k,rec=S.att[k]||(S.att[k]={}),a=A(t.value),pr=pendRep(a.id,k.slice(0,10)),ops=[];rec[a.id]=1;if(!S.sess[k])ops.push(saveSess(k));
    if(pr.length)S.rep[k+'|'+a.id]=pr[0];else if(a.tipo==='pacote'){a.creditos--;ops.push(saveCred(a))}
    render();ops.push(savePres(k,a.id));await Promise.all(ops).catch(()=>{});return}
  if((t.name==='ppd'||t.name==='ppp')&&ses){const a=A(ses.id);a.pref_dias=[...document.querySelectorAll('[name=ppd]:checked')].map(x=>+x.value);a.pref_periodos=[...document.querySelectorAll('[name=ppp]:checked')].map(x=>x.value);
    const r=await sb.from('alunos').update({pref_dias:a.pref_dias,pref_periodos:a.pref_periodos}).eq('id',a.id);toast(r.error?'Não deu para salvar agora. Tente de novo.':'Preferências salvas.',!r.error);return}
  if(t.name==='pm'){postOpt.modelo=+t.value;drawPost();return}
  if(t.name==='pt'||t.name==='pe'){postOpt.titulo=+(document.querySelector('[name=pt]:checked')||{value:0}).value;postOpt.estilo=(document.querySelector('[name=pe]:checked')||{value:'azul'}).value;$('#postleg').value=legendaPost();drawPost();return}
  if(t.type!=='file'||!t.files[0])return;
  try{
  if(t.id==='qf'){pendFoto=await readImg(t.files[0],1400,'image/jpeg');const p=$('#qfp');p.src=pendFoto;p.style.display='block'}
  if(t.id==='pc'){pendComp=await readImg(t.files[0],1600,'image/jpeg');const p=$('#pcp');p.src=pendComp;p.style.display='block'}
  if(t.id==='pfo'&&t.files[0]){const data=await readImg(t.files[0],1600,'image/jpeg');postOpt.foto=data;drawPost();
    const path=`post-${Date.now()}.jpg`;try{await upload('site',path,data);const site={...(S.cfg.site||{}),foto_post:path};const r=await sb.from('config').update({site}).eq('id',1);if(!r.error){S.cfg.site=site;toast('Foto salva para os próximos posts.',1)}}catch(e){toast('A foto entrou na arte, mas não foi salva para a próxima vez.')}return}
  if(t.id==='s_foto'){pendCapa=await readImg(t.files[0],1600,'image/jpeg');const p=$('#s_fotop');p.src=pendCapa;p.style.display='block'}
  if(t.id==='cfo'){pendPerfil=await readImg(t.files[0],700,'image/jpeg');const p=$('#cfp');p.removeAttribute('data-sp');p.src=pendPerfil;p.style.display='block';const i=$('#cfi');if(i)i.style.display='none'}
  if(t.dataset.pid){const p=S.pays.find(x=>x.id===t.dataset.pid),img=await readImg(t.files[0],1600,'image/jpeg');t.disabled=true;
    const path=await upload('comprovantes',`${p.sid}/${p.id}-${Date.now()}.jpg`,img);p.comp=path;await run(sb.from('pagamentos').update({comp_path:path}).eq('id',p.id));modal(fPays(A(p.sid),p.mes));render()}
  }catch(x){toast('Não consegui abrir essa imagem.')}
});

document.addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target,v=id=>{const el=f.querySelector('#'+id);return el?el.value.trim():''},btn=f.querySelector('button.pri,button:not([type])');
  const lock=on=>{if(btn){btn.disabled=on;if(on){btn.dataset.t=btn.textContent;btn.textContent='Salvando…'}else if(btn.dataset.t)btn.textContent=btn.dataset.t}};
  try{
  if(f.id==='fauth'){
    const email=v('ue').toLowerCase(),pass=f.querySelector('#up').value;
    if(authMode==='cad'){
      if(!f.querySelector('#ar').checked||!f.querySelector('#ad').checked){$('#aerr').textContent='Para criar a conta, aceite o regulamento e o uso dos dados.';return}
      busy=true;lock(true);
      const{data,error}=await sb.auth.signUp({email,password:pass,options:{data:{nome:v('un'),tel:v('ut').replace(/\D/g,''),aceite_regras:'true',aceite_dados:'true',aceite_imagem:f.querySelector('#ai').checked?'true':'false'}}});
      busy=false;
      if(error){authErr=/registered|already/i.test(error.message)?'Este e-mail já tem conta. Toque em Entrar e use sua senha.':/password/i.test(error.message)?'A senha precisa ter pelo menos 6 caracteres.':'Não foi possível criar a conta: '+error.message;render();return}
      if(!data.session){authErr='Conta criada! Confira seu e-mail para confirmar o cadastro e depois toque em Entrar.';authMode='login';render();return}
      await start();
    }else{
      busy=true;lock(true);const{error}=await sb.auth.signInWithPassword({email,password:pass});busy=false;
      if(error){authErr=/confirm/i.test(error.message)?'Confirme seu e-mail antes de entrar.':'E-mail ou senha incorretos.';render();return}
      await start();
    }
  }else if(f.id==='fcad'){
    if(!v('cn')||!v('cb')){$('#cerr').textContent='Preencha o nome e a data de nascimento.';return}
    lock(true);const id=uid();
    const row={id,conta_id:me.id,nome:v('cn'),nasc:v('cb'),tel:v('ct').replace(/\D/g,'')||null,instagram:v('cig')||null,nivel:v('cnv')||'Iniciante',tempo_jogo:v('ctj')||null,raquete:v('crq')||null,objetivo:v('cob')||null,pref_dias:[...document.querySelectorAll('[name=cpd]:checked')].map(x=>+x.value),pref_periodos:[...document.querySelectorAll('[name=cpp]:checked')].map(x=>x.value),camiseta:v('ccm')||null,emergencia:v('cem')||null,saude:v('csd')||null,como_conheceu:v('ccc')||null};
    await run(sb.from('alunos').insert(row),'Não foi possível enviar o cadastro. Confira a internet e tente de novo.');
    if(pendPerfil){try{const path=await upload('fotos',`perfil/${id}/${Date.now()}.jpg`,pendPerfil);await run(sb.from('alunos').update({foto_path:path}).eq('id',id))}catch(x){}}
    showCad=false;await reload();ses={role:'aluno',id};render();scrollTo(0,0);toast('Cadastro enviado! O professor vai confirmar.',1);
  }else if(f.id==='fperfil'){
    lock(true);const upd={nome:v('pn'),tel:v('pt').replace(/\D/g,''),aceite_imagem:f.querySelector('#pi').checked};
    await run(sb.from('profiles').update(upd).eq('id',me.id));Object.assign(me,upd);close();render();toast('Salvo.',1);
  }else if(f.id==='faluno'){
    const id=f.dataset.id,a=id?A(id):{id:uid(),creditos:0,status:'ativo',precos:[]};
    const nv=+v('fv')||0,desde=v('fvd')||mesOf(TODAY),tur=[...f.querySelectorAll('[name=tu]:checked')].map(x=>x.value);
    if(a.status==='pendente'&&!tur.length){$('#aerr').textContent='Escolha pelo menos uma turma para aprovar.';return}
    let precos=(a.precos||[]).slice();
    if(!id||!precos.length)precos=[{desde:'2000-01',valor:nv}];else if(valorEm({...a,desc:0},desde)!==nv){precos=precos.filter(x=>x.desde!==desde);precos.push({desde,valor:nv})}
    const status=a.status==='pendente'?'ativo':a.status||'ativo';
    const row={id:a.id,conta_id:v('fco')||me.id,nome:v('fn'),tel:v('ft').replace(/\D/g,'')||null,nasc:v('fnasc')||null,nivel:v('fnv'),turmas:tur,dias_fixos:[...f.querySelectorAll('[name=dfx]:checked')].map(x=>+x.value).filter(dw=>S.turmas.some(t=>tur.includes(t.id)&&t.dias.includes(dw))),tipo:v('ftp'),valor:nv,precos,descp:Math.min(100,Math.max(0,+v('fds')||0)),venc:Math.min(28,Math.max(1,+v('fve')||10)),aulas_pacote:+v('fap')||8,creditos:+v('fcr')||0,status};
    lock(true);await run(id?sb.from('alunos').update(row).eq('id',id):sb.from('alunos').insert(row));
    close();await reload();render();toast(a.status==='pendente'?'Aluno aprovado!':'Salvo.',1);
  }else if(f.id==='feval'){
    const id=f.dataset.id,notas={};FUND.forEach((x,i)=>notas[x]=+$('#ev'+i).value);lock(true);
    await run(sb.from('avaliacoes').insert({aluno_id:id,data:TODAY,notas,comentario:v('evc')||null}));
    (S.evals[id]=S.evals[id]||[]).push({data:TODAY,notas,com:v('evc')});modal(fAluno(A(id)));toast('Avaliação salva.',1);
  }else if(f.id==='fextra'){
    const ds=xSel.filter(x=>x>=TODAY).sort(),hs=[...f.querySelectorAll('[name=xh]:checked')].map(x=>x.value),vg=Math.max(1,Math.min(12,+v('xv')||4)),cat=(f.querySelector('[name=xc]:checked')||{}).value||null;
    if(!ds.length){toast('Toque em pelo menos um dia no calendário.');return}if(!hs.length){toast('Marque pelo menos um horário.');return}
    const rows=[];ds.forEach(dt=>{const ja=S.turmas.filter(t=>t.tipo==='extra'&&t.data_unica===dt).map(t=>t.hora);hs.filter(h=>!ja.includes(h)).forEach(h=>rows.push({tipo:'extra',data_unica:dt,dias:[pd(dt).getDay()],hora:h,nivel:'Reposição extra',vagas:vg,quadra:v('xq')||null,categoria:cat,publico:false}))});
    if(!rows.length){toast('Esses horários já estão abertos nesses dias.');return}
    lock(true);const{data,error}=await sb.from('turmas').insert(rows).select();lock(false);
    if(error){toast('Não deu para abrir. Rodou o script extras.txt no Supabase?');return}
    (data||[]).forEach(t=>S.turmas.push({...t,dias:t.dias||[],vagas:+t.vagas,tipo:'extra',publico:false}));close();render();toast(`${rows.length} horário${rows.length>1?'s':''} aberto${rows.length>1?'s':''} em ${ds.map(x=>fmtD(x).toLowerCase()).join(' e ')}. Só nesse${ds.length>1?'s':''} dia${ds.length>1?'s':''}.`,1);
  }else if(f.id==='fturma'){
    const id=f.dataset.id,cat=(f.querySelector('[name=tc]:checked')||{}).value||null,tipo=(f.querySelector('[name=tt]:checked')||{}).value||'turma',row={tipo,divulgar:!!(f.querySelector('#tdiv')||{}).checked,publico_alvo:v('tpa')||null,duracao:(+v('tdu')>=15&&+v('tdu')<=240)?+v('tdu'):null,publico:f.querySelector('#tpub').checked,vaga_cat:(f.querySelector('[name=vc]:checked')||{}).value||null,vaga_genero:v('vg')||null,vaga_qtd:+v('vq')||null,id:id||uid(),dias:[...f.querySelectorAll('[name=dd]:checked')].map(x=>+x.value),hora:v('th')||'18:00',nivel:v('tn')||(tipo==='livre'?'Horário livre':cat?'Turma '+cat:'Turma'),quadra:v('tq')||null,vagas:+v('tv')||6,categoria:cat};
    lock(true);await run(sb.from('turmas').upsert(row));close();await reload();render();
  }else if(f.id==='fconq'){
    const id=f.dataset.id,old=id?S.conq.find(q=>q.id===id):null;
    if((pendFoto||(old&&old.foto))&&!$('#qok').checked){$('#qerr').textContent='Confirme que tem autorização para usar a foto.';return}
    lock(true);const c=old||{id:uid(),foto:null,modelo:0,legenda:''},al=A(v('qa'));
    Object.assign(c,{sid:v('qa'),nome:al?al.nome:c.nome,col:v('qc'),camp:v('qn'),cat:v('qk'),data:v('qd')||TODAY,dupla:v('qp'),legenda:'',legs:null});
    if(pendFoto){c.foto=await upload('fotos',`conquistas/${c.id}-${Date.now()}.jpg`,pendFoto)}
    await run(sb.from('conquistas').upsert(conqRow(c)));if(!old)S.conq.unshift(c);
    render();openStudio(c.id,true);
  }else if(f.id==='fpay'){
    const a=A(f.dataset.id),m=f.dataset.m,al=!!f.dataset.al,val=+v('pv');
    if(!(val>0)){$('#perr').textContent='Informe o valor.';return}
    if(al&&!pendComp){$('#perr').textContent='Anexe a foto ou o print do comprovante.';return}
    lock(true);const p={id:uid(),sid:a.id,mes:m,valor:val,data:v('pdt')||TODAY,forma:v('pf'),ref:a.tipo==='mensal'?'Mensalidade':a.tipo==='pacote'?`Pacote ${a.aulasPacote} aulas`:`${stats(a.id,m).p} aulas avulsas`,comp:null,status:al?'analise':'ok'};
    if(pendComp)p.comp=await upload('comprovantes',`${a.id}/${p.id}.jpg`,pendComp);
    await run(sb.from('pagamentos').insert(payRow(p)),'Não foi possível enviar. Confira a internet e tente de novo.');S.pays.push(p);
    if(al){close();render();toast('Comprovante enviado! O professor vai conferir.',1)}else{modal(fPays(a,m));render()}
  }else if(f.id==='fcamp'){
    const id=f.dataset.id,row={id:id||uid(),nome:v('kn'),data:v('kd')||TODAY,local:v('kl')||null,link:/^https:\/\//.test(v('kli'))?v('kli'):null,cupom:v('kc').toUpperCase()||null,desconto:v('kds')||null,obs:v('ko')||null};
    lock(true);await run(sb.from('campeonatos').upsert(row));close();evTab='camps';await reload();render();
  }else if(f.id==='fcancel'){
    const k=f.dataset.k,mo=(f.querySelector('[name=mo]:checked')||{}).value||'Outro',det=v('mot'),motivo=det?(mo==='Outro'?det:mo+' ('+det+')'):mo,repoe=f.querySelector('#mrp').checked;
    lock(true);S.sess[k]='cancelada';S.sessInfo[k]={motivo,repoe};await saveSess(k);
    const t=T(k.slice(11)),msg=`Atenção, turma ${t?t.hora+' '+t.nivel:''}: a aula de ${fmtD(k.slice(0,10)).toLowerCase()} está cancelada. Motivo: ${motivo.toLowerCase()}.${repoe?' Todos ganham uma aula de reposição: é só marcar pelo app.':''}`;
    render();modal(`<div class="row"><h2>Aula cancelada</h2><span class="sp"></span><button class="btn sm" data-a="close">Fechar</button></div><p>${esc(motivo)}${repoe?' · os alunos já veem a reposição no app.':''}</p><p class="mut">Avise a turma:</p><p style="background:var(--bg);padding:12px;border-radius:12px">${esc(msg)}</p><div class="row"><a class="btn pri" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">Mandar no WhatsApp</a><button class="btn" data-a="copy" data-t="${esc(msg)}">Copiar mensagem</button></div>`);
  }else if(f.id==='fmeuperfil'){
    const a=A(f.dataset.id);lock(true);const upd={instagram:v('pig')||null,raquete:v('prq')||null};
    if(pendPerfil){upd.foto_path=await upload('fotos',`perfil/${a.id}/${Date.now()}.jpg`,pendPerfil)}
    await run(sb.from('alunos').update(upd).eq('id',a.id));Object.assign(a,upd);if(upd.foto_path)a.foto=upd.foto_path;close();render();toast('Perfil atualizado!',1);
  }else if(f.id==='fpart'){
    const a=A(f.dataset.id);if(!v('xn')){$('#qerr').textContent='Informe o campeonato.';return}
    lock(true);const c={id:uid(),status:'pendente',sid:a.id,nome:a.nome,col:v('xc'),camp:v('xn'),cat:v('xk'),data:v('xd')||TODAY,dupla:v('xp'),foto:null,modelo:0,legenda:''};
    if(pendFoto){try{c.foto=await upload('fotos',`perfil/${a.id}/conq-${Date.now()}.jpg`,pendFoto)}catch(x){}}
    await run(sb.from('conquistas').insert({...conqRow(c),status:'pendente'}),'Não deu para enviar agora. Tente de novo.');S.conq.unshift(c);render();modal(fRelato(a,c));toast('Enviado! Agora conte como foi o seu jogo.',1);
  }else if(f.id==='frelato'){
    const a=A(f.dataset.id),c=S.conq.find(q=>q.id===f.dataset.c),notas={};FUND2.forEach((x,i)=>{const r=f.querySelector(`[name=f${i}]:checked`);if(r)notas[x]=r.value});
    const cf=f.querySelector('[name=cf]:checked');
    if(Object.keys(notas).length<3&&!v('rf')&&!v('rt')){$('#rerr').textContent='Marque pelo menos 3 fundamentos ou escreva o que funcionou ou travou.';return}
    lock(true);const r={id:uid(),sid:a.id,conq:c?c.id:null,camp:c?c.camp:'',data:c?c.data:TODAY,notas,funcionou:v('rf'),travou:v('rt'),conf:cf?+cf.value:null,resposta:''};
    await run(sb.from('relatos').insert({id:r.id,aluno_id:a.id,conquista_id:r.conq,camp:r.camp||null,data:r.data,notas,funcionou:r.funcionou||null,travou:r.travou||null,confianca:r.conf}),'Não deu para enviar o relato agora. Tente de novo.');
    (S.relatos=S.relatos||[]).unshift(r);close();render();toast('Relato enviado! +40 pontos. O professor vai responder com um plano.',1);
  }else if(f.classList.contains('fresp')){
    const r=S.relatos.find(x=>x.id===f.dataset.id),txt=(f.querySelector('textarea').value||'').trim();if(!txt)return;
    lock(true);await run(sb.from('relatos').update({resposta:txt,resposta_em:new Date().toISOString()}).eq('id',r.id));r.resposta=txt;
    if($('#modal').classList.contains('on')&&$('#faluno'))modal(fAluno(A(r.sid)));render();toast('Plano enviado! O aluno já vê.',1);
  }else if(f.id==='fsite'){
    const site={};SITE_FIELDS.forEach(([k])=>{site[k]=v('s_'+k)});site.depoimentos=v('s_depoimentos');site.foto=(S.cfg.site||{}).foto||'';
    lock(true);if(pendCapa){const path=`capa-${Date.now()}.jpg`;await upload('site',path,pendCapa);site.foto=path}
    await run(sb.from('config').update({site}).eq('id',1));S.cfg.site=site;PUBDATA=null;close();render();toast('Página pública atualizada!',1);
  }else if(f.id==='fcfg'){
    lock(true);const row={prof:v('cp')||'Bruno',pix:v('cx'),whatsapp:v('cw').replace(/\D/g,'')||null};await run(sb.from('config').update(row).eq('id',1));Object.assign(S.cfg,row);close();render();toast('Salvo.',1);
  }
  }catch(err){console.error(err);busy=false;lock(false)}
});

/* =====================================================================
   CONFIGURAÇÃO DA PÁGINA PÚBLICA
   Estes são os valores padrão. O professor preenche pelo app:
   menu (⋯) → "Página pública". O que ainda começa com TODO_ nunca aparece
   para o visitante: no lugar, ele vê "Pergunte pelo WhatsApp".
   ===================================================================== */
const SITE_DEFAULT={
  proposta:'Aulas de beach tennis para todos os níveis no Jockey Club Uberaba, com o professor Bruno Lins.',
  local:'Jockey Club Uberaba',
  cidade:'Uberaba/MG',
  mapa:'TODO_LINK_GOOGLE_MAPS',
  exp_preco:'TODO_PRECO_EXPERIMENTAL',
  exp_duracao:'TODO_DURACAO_EXPERIMENTAL',
  exp_raquete:'TODO_RAQUETE_EMPRESTADA',
  exp_levar:'TODO_O_QUE_LEVAR',
  exp_resposta:'TODO_PRAZO_RESPOSTA',
  preco_grupo:'TODO_PRECO_GRUPO',
  preco_particular:'TODO_PRECO_PARTICULAR',
  duracao_padrao:'TODO_DURACAO_PADRAO_MIN',
  instagram:'brunolins_bt',
  foto:'',
  depoimentos:''
};
const SITE_FIELDS=[
  ['proposta','Frase de apresentação','Aulas de beach tennis para todos os níveis…',true],
  ['local','Local das aulas','Jockey Club Uberaba'],
  ['cidade','Cidade','Uberaba/MG'],
  ['mapa','Link do local no Google Maps','Cole aqui o link do Google Maps'],
  ['exp_preco','Aula experimental: preço','Ex.: Gratuita, ou R$ 50'],
  ['exp_duracao','Aula experimental: duração','Ex.: 1 hora'],
  ['exp_raquete','Raquete na aula experimental','Ex.: Emprestamos raquete e bolinhas'],
  ['exp_levar','O que levar e vestir','Ex.: roupa leve, boné, protetor solar e água'],
  ['exp_resposta','Prazo para responder no WhatsApp','Ex.: até 24 horas'],
  ['preco_grupo','Turma em grupo: a partir de','Ex.: R$ 200 por mês'],
  ['preco_particular','Aula particular: a partir de','Ex.: R$ 100 por aula'],
  ['duracao_padrao','Duração padrão das aulas, em minutos','Ex.: 60'],
  ['instagram','Instagram (sem @)','brunolins_bt']];
const isTodo=v=>v==null||String(v).trim()===''||/^TODO_/.test(String(v).trim());
const siteCfg=s=>{const o={...SITE_DEFAULT};Object.entries(s||{}).forEach(([k,v])=>{if(v!=null&&String(v).trim()!=='')o[k]=v});return o};
const faltando=s=>SITE_FIELDS.filter(([k])=>isTodo(s[k])).map(([,l])=>l);
const sv=(s,k,alt)=>isTodo(s[k])?(alt||'Pergunte pelo WhatsApp'):s[k];
const DABR=['dom','seg','ter','qua','qui','sex','sáb'],DNOME=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
const durOf=(h,s)=>+(h.duracao||(isTodo(s.duracao_padrao)?0:parseInt(s.duracao_padrao,10)))||0;
const fmtFaixa=(hora,dur)=>{if(!dur)return hora;const[a,b]=hora.split(':').map(Number),t=a*60+b+dur;return `${hora}–${pad(Math.floor(t/60)%24)}:${pad(t%60)}`};
const nivelTxt=c=>c?`Nível ${c}${c==='D'?' · iniciante':c==='A'?' · avançado':''}`:'';
const pubTxt=g=>({Misto:'Turma mista',Feminino:'Feminino',Masculino:'Masculino',Kids:'Kids',Adolescentes:'Adolescentes'})[g]||'';
const diasTxt=d=>(d||[]).slice().sort((x,y)=>((x+6)%7)-((y+6)%7)).map(x=>DABR[x]).join(' + ');
const zapTel=w=>{w=(w||'').replace(/\D/g,'');return w?(w.length<=11?'55'+w:w):''};
const zapUrl=(w,t)=>`https://wa.me/${zapTel(w)}?text=${encodeURIComponent(t)}`;
const pinIco='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" style="flex:none;vertical-align:-3px"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></svg>';
const igIco='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" style="flex:none;vertical-align:-3px"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>';
const fotoUrl=s=>s.foto?`${SB_URL}/storage/v1/object/public/site/${encodeURI(s.foto)}`:'';

let PUBDATA=null;
async function pubData(){if(PUBDATA)return PUBDATA;const{data,error}=await sb.rpc('agenda_publica');if(error||!data)throw error||new Error('sem dados');PUBDATA=data;return data}

function localLine(s){return `<p class="loc">${pinIco} <span><b>${esc(s.local)}</b> · ${esc(s.cidade)}</span>${isTodo(s.mapa)?'':` <a href="${/^https:\/\//.test(s.mapa)?esc(s.mapa):'#'}" target="_blank" rel="noopener">Ver no mapa</a>`}</p>`}
function depoimentosHtml(s){const ls=String(s.depoimentos||'').split('\n').map(x=>x.trim()).filter(Boolean);if(!ls.length)return '';
  return `<div class="card"><h3 style="font-size:24px;margin-bottom:8px">O que dizem os alunos</h3>${ls.map(l=>{const[t,n]=l.split(/\s+[—–-]\s+(?=[^—–-]+$)/);return `<blockquote class="dep"><p>“${esc(t)}”</p>${n?`<cite>${esc(n)}</cite>`:''}</blockquote>`}).join('')}</div>`}
function contatoHtml(s,w,prof){return `<div class="card"><h3 style="font-size:24px">Fale com o professor ${esc(prof)}</h3><div class="row" style="margin-top:10px">${w?`<a class="btn wa" target="_blank" rel="noopener" href="${zapUrl(w,geralMsg(prof))}">WhatsApp</a>`:''}${isTodo(s.instagram)?'':`<a class="btn" target="_blank" rel="noopener" href="https://instagram.com/${encodeURIComponent(String(s.instagram).replace(/^@/,''))}">${igIco} @${esc(String(s.instagram).replace(/^@/,''))}</a>`}</div></div>`}
const geralMsg=prof=>`Olá, professor ${prof}! Quero marcar uma aula experimental de beach tennis.\nMeu nome é: \nNível (se já joga): \nDias e horários que prefiro: `;
function faqHtml(){const it=[['Se chover, a aula acontece?','Com chuva forte, raio ou quadra sem condição, o professor cancela pelo app e todos são avisados. Aula cancelada nunca é perdida: vira reposição ou crédito.'],
  ['Como funciona a reposição?','Com pelo menos 3 horas de antecedência, o aluno reagenda pelo app para outra aula com vaga ou guarda a aula como crédito por 30 dias. Depois disso, ele pode liberar a vaga: se outro aluno ocupar, ganha o crédito; se ninguém ocupar, conta como falta.'],
  ['Como é o pagamento?','Cada aluno tem seu plano e valor. O pagamento é feito direto ao professor, por Pix ou em dinheiro, e o comprovante é enviado pelo app.'],
  ['Posso cancelar?','Pode, quando quiser e sem multa. O cancelamento vale a partir do mês seguinte.']];
  return `<div class="card"><h3 style="font-size:24px;margin-bottom:6px">Dúvidas frequentes</h3>${it.map(([q,r])=>`<details class="faq"><summary>${q}</summary><p>${r}</p></details>`).join('')}<button class="btn" data-a="regras" style="margin-top:10px">Ler o regulamento completo</button></div>`}

/* ---------- página inicial (visitante) ---------- */
function homeHero(){
  const d=PUBDATA,s=siteCfg(d&&d.site),w=d&&d.whatsapp,prof=(d&&d.prof)||'Bruno',f=fotoUrl(s);
  return `<section class="card home">
    <div class="capa">${f?`<img src="${esc(f)}" alt="Aula de beach tennis com o professor ${esc(prof)}">`:`<div class="capa-ph"><img src="logo.webp" alt="" width="120" height="120"><span>Beach tennis em ${esc(String(s.cidade).split('/')[0])}</span></div>`}</div>
    <div class="home-tx"><h2>Aulas de beach tennis</h2><p class="prop">${esc(s.proposta)}</p>${localLine(s)}
    <a class="btn pri big" href="./?agenda">Ver horários e marcar aula experimental</a>
    ${w?`<a class="btn wa big" target="_blank" rel="noopener" href="${zapUrl(w,geralMsg(prof))}">Chamar no WhatsApp</a>`:''}
    ${isTodo(s.instagram)?'':`<a class="ig" target="_blank" rel="noopener" href="https://instagram.com/${encodeURIComponent(String(s.instagram).replace(/^@/,''))}">${igIco} @${esc(String(s.instagram).replace(/^@/,''))}</a>`}</div>
  </section>${depoimentosHtml(s)}`;
}

/* ---------- agenda pública ---------- */
async function agendaPublica(){
  PUB=true;
  $('#app').innerHTML=`<header><div class="in">${ball(76)}<div><h1>B Lins BT</h1><p>Agenda de horários · beach tennis</p></div></div></header><main class="pubmain"><p class="mut">Carregando horários…</p></main>`;
  let data;try{data=await pubData()}catch(e){$('main').innerHTML='<div class="card"><p>Não consegui carregar a agenda agora. Tente de novo em instantes.</p></div>';return}
  const hs=data.horarios||[],prof=data.prof||'Bruno',w=data.whatsapp||'',s=siteCfg(data.site),comAula=new Set(data.dias_com_aula||[]);
  const msg=(h,d)=>{const dur=durOf(h,s);return `Olá, professor ${prof}! Vi na agenda ${h.tipo==='livre'?'o horário livre':'a vaga'} de ${d?fmtLongo(d).toLowerCase():diasTxt(h.dias)}, ${fmtFaixa(h.hora,dur)}${h.quadra?', '+h.quadra:''}${h.tipo==='turma'?' ('+(/^turma/i.test(h.nome)?h.nome:'turma '+h.nome)+')':''}${h.categoria||h.genero?' — '+[nivelTxt(h.categoria),pubTxt(h.genero)].filter(Boolean).join(', '):''} e quero marcar uma aula experimental.\nMeu nome é: `};
  const card=(h,d)=>{const dur=durOf(h,s),lv=h.tipo==='livre';
    return `<div class="pcard"><div class="ptime"><b>${esc(fmtFaixa(h.hora,dur))}</b><span>toda ${esc(diasTxt(h.dias).replace(/ \+ /g,' e '))}</span></div>
    <div class="pinfo"><b>${lv?'Horário livre':esc(h.nome)}${catBadge(h.categoria)}</b>
    <span class="pdesc">${esc([nivelTxt(h.categoria),pubTxt(h.genero)].filter(Boolean).join(' · ')||(lv?'Aberto':''))}</span>
    <span class="mut">${lv?'Sem turma neste horário: pode ser sua aula experimental, uma aula particular ou o começo de uma nova turma.':(()=>{const vg=vDia(h,d);return `${vg} vaga${vg>1?'s':''} disponíve${vg>1?'is':'l'}`})()}${h.quadra?' · '+esc(h.quadra):''}</span></div>
    ${w?`<a class="btn pri pbtn" target="_blank" rel="noopener" href="${zapUrl(w,msg(h,d))}">Quero este horário</a>`:''}</div>`};
  let fN='',fG='';
  const ok=h=>(!fN||h.categoria===fN)&&(!fG||(fG==='Kids'?h.genero==='Kids':(h.genero===fG||h.genero==='Misto')));
  /* calendário: os horários semanais projetados nas próximas 8 semanas */
  const FIM=addD(TODAY,55);let selD=null,calM=mesOf(TODAY);
  const vDia=(h,d)=>h.vagas_dia&&d&&h.vagas_dia[pd(d).getDay()]!=null?+h.vagas_dia[pd(d).getDay()]:h.vagas_livres;
  const doDia=d=>{const wd=pd(d).getDay(),agora=new Date();return hs.filter(h=>(h.dias||[]).includes(wd)&&ok(h)&&(h.tipo==='livre'||vDia(h,d)>0)&&(d!==TODAY||inicioDt(d,{hora:h.hora})>agora)).sort((x,y)=>x.hora.localeCompare(y.hora))};
  const proxCom=from=>{for(let d=from;d<=FIM;d=addD(d,1))if(doDia(d).length)return d;return null};
  const draw=()=>{
    const filtrando=fN||fG;
    if(!selD||selD<TODAY||!doDia(selD).length){selD=proxCom(TODAY);if(selD)calM=mesOf(selD)}
    document.querySelectorAll('[data-fn]').forEach(b=>{b.classList.toggle('pri',b.dataset.fn===fN);b.setAttribute('aria-pressed',b.dataset.fn===fN)});
    document.querySelectorAll('[data-fg]').forEach(b=>{b.classList.toggle('pri',b.dataset.fg===fG);b.setAttribute('aria-pressed',b.dataset.fg===fG)});
    if(!selD){$('#pubdias').innerHTML=`<div class="card"><p style="margin:0 0 10px"><b>${filtrando?'Nenhum horário com esse filtro.':'Nenhum horário com vaga nas próximas semanas.'}</b> Pode ser que um horário novo sirva para você.</p><div class="row">${filtrando?'<button class="btn" data-clear="1">Limpar filtros</button>':''}${w?`<a class="btn wa" target="_blank" rel="noopener" href="${zapUrl(w,geralMsg(prof))}">Perguntar no WhatsApp</a>`:''}</div></div>`;return}
    const[y,mo]=calM.split('-').map(Number),f0=new Date(y,mo-1,1).getDay(),n=new Date(y,mo,0).getDate();
    let c='';for(let i=0;i<f0;i++)c+='<span></span>';
    for(let i=1;i<=n;i++){const d=`${calM}-${pad(i)}`,fora=d<TODAY||d>FIM,l=fora?[]:doDia(d),hoje=d===TODAY;
      if(!l.length){const lot=!fora&&!filtrando&&comAula.has(pd(d).getDay());c+=`<span class="cd${lot?' plot':''}${hoje?' ch':''}" ${lot?'title="Turmas lotadas"':''}>${i}${lot?'<small>lotado</small>':''}</span>`;continue}
      c+=`<button class="cd pv${d===selD?' psel':''}${hoje?' ch':''}" data-pd="${d}" aria-pressed="${d===selD}" aria-label="${fmtLongo(d)}: ${l.length} horário${l.length>1?'s':''}">${i}<small>${l.length} hor.</small></button>`}
    const l=doDia(selD),prox=proxCom(addD(selD,1));
    $('#pubdias').innerHTML=`<div class="card cal pcal"><div class="calh"><button class="btn ic2" data-cm="-1" aria-label="Mês anterior" ${calM<=mesOf(TODAY)?'disabled':''}>‹</button><h3>${fmtM(calM)}</h3><button class="btn ic2" data-cm="1" aria-label="Próximo mês" ${calM>=mesOf(FIM)?'disabled':''}>›</button></div>
      <div class="calg">${['dom','seg','ter','qua','qui','sex','sáb'].map(x=>`<span class="cw">${x}</span>`).join('')}${c}</div>
      <div class="leg"><span><i class="lpv"></i>Com horário</span><span><i class="lsel"></i>Dia escolhido</span>${filtrando?'':'<span><i class="lplot"></i>Lotado</span>'}</div>
      <p class="mut" style="margin:6px 0 0">Os horários se repetem toda semana. Toque num dia para ver os horários dele.</p></div>
    <div class="card pday" id="pdia"><h3>${fmtLongo(selD)}</h3><p class="mut" style="margin:0 0 4px">${l.length} horário${l.length>1?'s':''} com vaga</p>${l.map(h=>card(h,selD)).join('')}
      ${prox?`<button class="btn" data-pd="${prox}" style="margin-top:10px;width:100%">Próximo dia com horário: ${fmtD(prox).toLowerCase()} ›</button>`:''}</div>`;
  };
  const linhaExp=(k,l)=>`<div class="xrow"><span>${l}</span><b>${esc(sv(s,k))}</b></div>`;
  const precos=isTodo(s.preco_grupo)&&isTodo(s.preco_particular)?`<p style="margin:6px 0 0"><b>Valores e planos pelo WhatsApp.</b> Cada aluno tem seu plano: mensalidade, pacote de aulas ou aula avulsa.</p>`
    :`${linhaExp('preco_grupo','Turma em grupo')}${linhaExp('preco_particular','Aula particular')}<p class="mut" style="margin:6px 0 0">Planos de mensalidade, pacote ou aula avulsa. Detalhes pelo WhatsApp.</p>`;
  $('main').innerHTML=`<div class="card hero"><h2 style="font-size:34px">Agenda de horários</h2><p style="margin:6px 0 0">${esc(s.proposta)}</p>${localLine(s)}</div>
  <div class="pgrid2">
  <div class="card"><h3 style="font-size:24px">Aula experimental</h3>
    ${linhaExp('exp_preco','Preço')}${linhaExp('exp_duracao','Duração')}${linhaExp('exp_raquete','Raquete')}${linhaExp('exp_levar','O que levar')}
    <ol class="passos"><li>Escolha um horário abaixo e toque em <b>Quero este horário</b>.</li><li>Mande a mensagem que abre no WhatsApp.</li><li>O professor confirma pelo WhatsApp${isTodo(s.exp_resposta)?'':' em '+esc(s.exp_resposta)}. A aula só fica marcada depois dessa confirmação.</li></ol></div>
  <div class="card"><h3 style="font-size:24px">Valores</h3>${precos}</div>
  </div>
  <div class="card"><b>Filtrar horários</b>
    <div class="frow"><span class="mut">Nível</span>${[['','Todos'],['D','D · iniciante'],['C','C'],['B','B'],['A','A · avançado']].map(([v,l])=>`<button class="btn" data-fn="${v}">${l}</button>`).join('')}</div>
    <div class="frow"><span class="mut">Para</span>${[['','Todos'],['Feminino','Feminino'],['Masculino','Masculino'],['Kids','Kids']].map(([v,l])=>`<button class="btn" data-fg="${v}">${l}</button>`).join('')}</div>
    <p class="mut" style="margin:10px 0 0">Níveis do beach tennis: ${catBadge('D')} iniciante, ${catBadge('C')}, ${catBadge('B')} e ${catBadge('A')} avançado. <b>Os horários se repetem toda semana.</b></p></div>
  <div id="pubdias" class="pgrid2"></div>
  ${faqHtml()}
  ${contatoHtml(s,w,prof)}
  <p style="margin-top:6px">Já é aluno? <a href="./" style="color:var(--sea);font-weight:700">Entrar no app</a></p>`;
  draw();
  $('main').addEventListener('click',e=>{const b=e.target.closest('[data-fn],[data-fg],[data-clear],[data-pd],[data-cm]');if(!b)return;if(b.dataset.pd){selD=b.dataset.pd;calM=mesOf(selD);draw();if(innerWidth<900)$('#pdia').scrollIntoView({behavior:'smooth',block:'start'});return}if(b.dataset.cm){calM=addM(calM,+b.dataset.cm);const p=proxCom(calM+'-01'<TODAY?TODAY:calM+'-01');if(p&&mesOf(p)===calM)selD=p;draw();return}if(b.dataset.clear){fN='';fG=''}if(b.dataset.fn!==undefined)fN=b.dataset.fn;if(b.dataset.fg!==undefined)fG=b.dataset.fg;draw()});
}

/* ---------- configurações da página pública (professor) ---------- */
let pendCapa;
function fSite(){pendCapa=undefined;const s=siteCfg(S.cfg.site);
  return `<div class="row"><h2>Página pública</h2><span class="sp"></span><button class="btn sm" data-a="close">Fechar</button></div>
  <p class="mut">O que o visitante vê na página inicial e na agenda. Campo vazio aparece para ele como "Pergunte pelo WhatsApp". Não preencha nada que não seja verdade hoje.</p>
  <form id="fsite">${SITE_FIELDS.map(([k,l,ph,big])=>`<label for="s_${k}">${l}</label>${big?`<textarea id="s_${k}" rows="2" placeholder="${esc(ph)}">${esc(isTodo(s[k])?'':s[k])}</textarea>`:`<input id="s_${k}" value="${esc(isTodo(s[k])?'':s[k])}" placeholder="${esc(ph)}">`}`).join('')}
  <label>Foto de capa (você dando aula, a quadra…)</label>${s.foto?`<img src="${esc(fotoUrl(s))}" alt="Foto de capa atual" style="max-width:100%;border-radius:12px;margin:6px 0">`:''}<label for="s_foto" class="btn" style="display:inline-flex;align-items:center;margin:0;font-weight:600">${s.foto?'Trocar foto':'Escolher foto'}</label><input id="s_foto" type="file" accept="image/*" style="position:absolute;opacity:0;width:1px;height:1px"><img id="s_fotop" alt="" style="display:none;max-width:100%;border-radius:12px;margin-top:8px">
  <label for="s_depoimentos">Depoimentos de alunos <span class="mut">(um por linha: texto — nome. Só publique com autorização do aluno.)</span></label><textarea id="s_depoimentos" rows="3" placeholder="Melhor aula da cidade, evoluí muito! — Camila">${esc(s.depoimentos||'')}</textarea>
  <button class="btn pri" style="width:100%;margin-top:16px">Salvar</button></form>`}
function pendenciasHtml(){const s=siteCfg(S.cfg.site),f=faltando(s),pub=S.turmas.filter(t=>t.publico),semPub=pub.filter(t=>!t.publico_alvo).length,semDur=isTodo(s.duracao_padrao)?pub.filter(t=>!t.duracao).length:0;
  const it=[...f.map(x=>esc(x)),semPub?`Público (feminino, masculino, kids ou misto) em ${semPub} horário(s) da agenda pública`:'',semDur?`Duração em ${semDur} horário(s), ou a duração padrão`:'',s.foto?'':'Foto de capa'].filter(Boolean);
  return it.length?`<details style="margin-top:10px"><summary><b style="color:var(--coral)">Falta preencher: ${it.length} item(ns)</b></summary><ul style="margin:6px 0 0;padding-left:20px">${it.map(x=>`<li>${x}</li>`).join('')}</ul><button class="btn sm pri" data-a="site" style="margin-top:8px">Preencher agora</button></details>`:'<p class="mut" style="margin:8px 0 0">Página pública completa.</p>'}

/* =================== INÍCIO =================== */
async function start(){
  const{data:{session}}=await sb.auth.getSession();
  if(!session){me=null;render();pubData().then(()=>{const e=$('#ue');if(!me&&!PUB&&(!e||!e.value))render()}).catch(()=>{});return}
  $('#app').innerHTML=`<header><div class="in">${ball(52)}<div><h1>B Lins BT</h1><p>Carregando…</p></div></div></header>`;
  let p=null;for(let i=0;i<4&&!p;i++){const r=await sb.from('profiles').select('*').eq('id',session.user.id).maybeSingle();p=r.data;if(!p)await new Promise(r=>setTimeout(r,700))}
  if(!p){toast('Não encontrei sua conta. Saia e entre de novo.');me=null;render();return}
  me=p;
  try{await reload()}catch(err){console.error(err);$('#app').innerHTML=`<main class="login"><div class="card"><h2>Sem conexão</h2><p>Não consegui carregar os dados. Confira a internet.</p><button class="btn pri" onclick="location.reload()">Tentar de novo</button></div></main>`;return}
  if(me.is_admin){view='hoje';day=TODAY;for(let i=0;i<7&&!turmasDia(day).length;i++)day=addD(day,1)}
  render();
}
sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT'){me=null;S=null;authMode='login';render()}});
if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
if(/(^|[?&])agenda\b/.test(location.search))agendaPublica();else start();
}
