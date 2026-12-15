'use strict';
/* =====================================================================
   Módulo "Obras sociales y prepagas"  (depende de "Cobros y deudas")
   - Alta de obras sociales y prepagas con sus requisitos
   - Paciente con obra social, nº de afiliado, DNI, tope mensual, autorización por sesión
   - Presentación mensual, planillas de asistencia, cobro y débitos con reclamo
   La base conserva los datos: al apagar el módulo solo se ocultan.
   ===================================================================== */
const limitDate=(f,ym)=>{
  if(!f.diaLimite)return '';
  const d=new Date(ym+'-15T12:00');d.setMonth(d.getMonth()+1);
  return dstr(d).slice(0,7)+'-'+pad(Math.min(+f.diaLimite,28));
};
function finStats(id){
  const r={pend:0,pres:0,deb:0,nPend:0,nPres:0,nDeb:0};
  for(const s of S.sessions){
    if(s.fid!==id||!osBill(s))continue;
    const a=+s.osAmt||0;
    if(s.osSt==='pend'){r.pend+=a;r.nPend++}
    else if(s.osSt==='pres'){r.pres+=a;r.nPres++}
    else if(s.osSt==='deb'){r.deb+=a;r.nDeb++}
  }
  r.total=r.pend+r.pres+r.deb;
  return r;
}
const PRESETS=[
 {name:'OSDE',nota:'OSDE tiene un sistema de turnos para profesionales de salud mental que valida el nº de afiliado (guía "primeros pasos salud mental"). No encontré instructivo público de facturación: pedirlo a Prestadores y completar autorización, tope, valor y fecha límite.'},
 {name:'Swiss Medical',nota:'Portal de prestadores de Swiss Medical (usuario y contraseña). Las autorizaciones se tramitan desde "Trámite Centro de Atención Prestadores". No encontré instructivo público de facturación para psicología: confirmar plazos, valor y formato.'},
 {name:'Galeno',nota:'No encontré información pública sobre facturación de psicología. Pedir el instructivo de prestadores a Galeno y completar autorización, tope, valor y fecha límite.'},
 {name:'SanCor Salud',nota:'Según el manual de un colegio profesional, SanCor Salud usa "Gestión de Autorización y Facturación online" desde el sitio Autogestión. Confirmar con SanCor si aplica a psicología, y completar tope, valor y fecha límite.'},
 {name:'Medicus',nota:'No encontré información pública sobre facturación de psicología. Pedir el instructivo de prestadores a Medicus y completar autorización, tope, valor y fecha límite.'}
];
const presetFin=(pr,fee,copago)=>({id:uid(),name:pr.name,fee:+fee||0,copago:+copago||0,codigo:'',diaLimite:'',plazoPago:60,reqAuth:false,notes:pr.nota,ok:false});
function preguntasFin(nombre){
  return `Hola, les escribo como profesional de psicología interesado/a en facturar prestaciones con ${nombre}. ¿Me pueden confirmar los requisitos vigentes?\n\n1. ¿Se requiere autorización previa u orden médica? ¿Cómo se tramita?\n2. ¿Cuántas sesiones se reconocen por mes y por año, y de qué duración?\n3. ¿Cuál es el valor (arancel) por sesión y cuál es el copago del afiliado?\n4. ¿Hasta qué día del mes siguiente se presenta la facturación y por qué canal o portal?\n5. ¿Piden planilla de asistencia? ¿Tienen un modelo propio?\n6. ¿Qué factura debo emitir (tipo, a nombre de quién y con qué datos)?\n7. ¿En cuántos días pagan y cómo informan los débitos?\n\nMuchas gracias.${S&&S.settings.name?'\n'+S.settings.name:''}`;
}
function osRow(s,extra){
  const p=pat(s.pid);if(!p)return '';
  const f=fin(s.fid);
  const warn=f&&f.reqAuth&&!s.auth&&s.osSt==='pend';
  return `<div class="item col"><div class="time" data-act="opensess" data-id="${s.id}">${shortDate(s.date)}</div>
  <div class="grow" data-act="opensess" data-id="${s.id}"><div>${esc(p.name)}</div><div class="sub">${p.afil?'Afil. '+esc(p.afil)+' · ':''}${s.auth?'Aut. '+esc(s.auth):''}${warn?'<span class="warnt">Falta autorización</span>':''}${extra?(s.auth||warn||p.afil?' · ':'')+extra:''}</div></div>
  <div>${money(s.osAmt)}</div>${s.osSt==='pres'?`<div class="row" style="width:100%;justify-content:flex-end"><button class="sec sm" data-act="cobsess" data-id="${s.id}">Cobrada</button><button class="sec sm" data-act="debsess" data-id="${s.id}">Débito</button></div>`:''}
  ${s.osSt==='deb'?`<div class="row" style="width:100%;justify-content:flex-end"><button class="sec sm" data-act="refact" data-id="${s.id}">Refacturar</button><button class="sec sm" data-act="copyrec" data-id="${s.id}">Copiar reclamo</button></div>`:''}</div>`;
}
function finView(){
  const f=fin(ui.fid);if(!f){ui.fid=null;return plataView()}
  const st=finStats(f.id);
  const bill=S.sessions.filter(s=>s.fid===f.id&&osBill(s));
  const byDate=(a,b)=>(a.date+a.time).localeCompare(b.date+b.time);
  const pend=bill.filter(s=>s.osSt==='pend').sort(byDate);
  const pres=bill.filter(s=>s.osSt==='pres').sort((a,b)=>(a.presFecha||'').localeCompare(b.presFecha||''));
  const deb=bill.filter(s=>s.osSt==='deb').sort(byDate);
  const months=[...new Set(pend.map(s=>s.date.slice(0,7)))].sort();
  const t=today();
  const blocks=months.map(ym=>{
    const list=pend.filter(s=>s.date.startsWith(ym));
    const lim=limitDate(f,ym);
    const dl=lim?daysBetween(t,lim):null;
    const warns=[];
    const noAut=f.reqAuth?list.filter(s=>!s.auth).length:0;
    if(noAut)warns.push(`${noAut} ${noAut>1?'sesiones':'sesión'} sin autorización u orden`);
    const noAf=[...new Set(list.filter(s=>{const p=pat(s.pid);return p&&!p.afil}).map(s=>pat(s.pid).name))];
    if(noAf.length)warns.push(`Falta nº de afiliado: ${noAf.map(esc).join(', ')}`);
    for(const pid of new Set(list.map(s=>s.pid))){const p=pat(pid);if(p&&p.tope){const n=monthCount(pid,ym);if(n>p.tope)warns.push(`${esc(p.name)}: ${n} sesiones y el tope es ${p.tope}`)}}
    return `<h3 class="sec">Por presentar · ${esc(capital(monthName(ym)))}</h3>
    <div class="sub">${money(list.reduce((a,s)=>a+(+s.osAmt||0),0))} en ${list.length} ${list.length>1?'sesiones':'sesión'}${lim?` · límite ${shortDate(lim)} ${dl<0?'<span class="bad">(vencido)</span>':dl<=5?`<span class="warnt">(vence en ${dl} días)</span>`:`(en ${dl} días)`}`:''}</div>
    ${warns.map(w=>`<div class="warnline">⚠ ${w}</div>`).join('')}
    ${list.map(s=>osRow(s)).join('')}
    <div class="row wrap" style="margin-top:8px"><button class="sm" data-act="csv" data-m="${ym}">Descargar planilla</button><button class="sec sm" data-act="presmonth" data-m="${ym}">Marcar presentado</button></div>`;
  }).join('');
  return `<div class="top"><button class="lnk" data-act="finback">‹ Plata</button><button class="lnk" data-act="editfin" data-id="${f.id}">Editar</button></div>
  <h1 style="margin-top:12px" class="sm">${esc(f.name)}</h1>
  <div class="sub">${money(f.fee)} por sesión${f.codigo?' · código '+esc(f.codigo):''}${f.diaLimite?' · presentar hasta el '+esc(f.diaLimite)+' del mes siguiente':''}${f.plazoPago?' · paga a '+esc(f.plazoPago)+' días':''}</div>
  ${f.ok===false?`<div class="banner warn"><b>Requisitos sin confirmar.</b> No hay información pública verificada de ${esc(f.name)}: pedile el instructivo de prestadores (en Editar, "Copiar las preguntas") y completá autorización, tope, valor y fecha límite. Hasta entonces, los avisos de la app pueden no coincidir con lo que exige.<div class="row"><button class="sm" data-act="editfin" data-id="${f.id}">Completar</button></div></div>`:''}
  <div class="sub" style="margin-top:18px">Te debe esta obra social</div><div class="big">${money(st.total)}</div>
  <div class="kpis"><div><div class="sub">Por presentar</div><b>${money(st.pend)}</b></div><div><div class="sub">Presentado</div><b>${money(st.pres)}</b></div><div><div class="sub">Débitos</div><b class="${st.deb?'bad':''}">${money(st.deb)}</b></div></div>
  <h3 class="sec">Planilla de asistencia</h3>
  ${(()=>{const ms=[...new Set(bill.map(x=>x.date.slice(0,7)))].sort().reverse().slice(0,6);
    return `<div class="pills">${ms.map(m=>`<button type="button" class="pill" data-act="planilla" data-m="${m}">${esc(capital(monthName(m)))}</button>`).join('')||'<span class="mut">Todavía no hay sesiones asistidas.</span>'}</div>
    ${f.modeloUrl?`<a class="btn lnk" style="padding-left:0" href="${esc(f.modeloUrl)}" target="_blank" rel="noopener">Abrir el modelo oficial de ${esc(f.name)}</a>`:''}
    <p class="mut">Genera una planilla para firmar con el formato que configuraste. Cada obra social tiene su propio modelo y muchas exigen el suyo: si es tu caso, cargá el link del modelo oficial al editarla.</p>`})()}
  ${blocks||'<div class="empty">No hay sesiones por presentar.</div>'}
  ${pres.length?`<h3 class="sec">Presentado, sin cobrar</h3>
  ${pres.map(s=>{const d=s.presFecha?daysBetween(s.presFecha,t):0;const late=f.plazoPago&&d>f.plazoPago;
    return osRow(s,`presentada ${s.presFecha?shortDate(s.presFecha):'—'} · <span class="${late?'bad':''}">${d} días${late?' (pasó el plazo)':''}</span>`)}).join('')}
  <div style="margin-top:8px"><button class="sec sm" data-act="cobtodo">Marcar todo como cobrado</button></div>`:''}
  ${deb.length?`<h3 class="sec">Débitos para reclamar</h3>${deb.map(s=>osRow(s,s.debMot?esc(s.debMot):'')).join('')}`:''}`;
}
function planillaHtml(f,ym){
  const c=finCfg(f);
  const list=S.sessions.filter(x=>x.fid===f.id&&x.status==='asistio'&&x.osSt&&x.date.startsWith(ym)).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  const prof=[S.settings.name?'Profesional: '+esc(S.settings.name):'',S.settings.matricula?'Matrícula: '+esc(S.settings.matricula):'',S.settings.cuit?'CUIT: '+esc(S.settings.cuit):''].filter(Boolean).join(' · ')||'Profesional: ____________________';
  const th=(extra)=>`<th>N°</th><th>Fecha</th>${c.hora?'<th>Hora</th>':''}${extra}${c.auth?'<th>Autorización</th>':''}${c.codigo?'<th>Código</th>':''}<th class="w">Firma del afiliado</th><th>Aclaración${c.dni?' y DNI':''}</th>`;
  const row=(x,i,extra)=>{const p=pat(x.pid)||{};return `<tr><td>${i+1}</td><td>${x.date.split('-').reverse().join('/')}</td>${c.hora?`<td>${esc(x.time)}</td>`:''}${extra(p)}${c.auth?`<td>${esc(x.auth)}</td>`:''}${c.codigo?`<td>${esc(f.codigo)}</td>`:''}<td></td><td>${c.dni&&p.dni?esc(p.dni):''}</td></tr>`};
  const foot=n=>`<div class="foot"><span>Total de sesiones: <b>${n}</b></span><span class="sig">Firma y sello del profesional</span></div>`;
  let body='';
  if(c.formato==='listado'){
    body=`<section><h1>Planilla de asistencia · ${esc(f.name)}</h1><div class="meta">Período: ${esc(capital(monthName(ym)))} · ${prof}</div>
    <table><thead><tr>${th('<th>Afiliado</th><th>Nº afiliado</th>')}</tr></thead><tbody>${list.map((x,i)=>row(x,i,p=>`<td>${esc(p.name)}</td><td>${esc(p.afil)}</td>`)).join('')}</tbody></table>${foot(list.length)}</section>`;
  }else{
    const pids=[...new Set(list.map(x=>x.pid))];
    body=pids.map(pid=>{const p=pat(pid)||{},l=list.filter(x=>x.pid===pid);
      return `<section class="pb"><h1>Planilla de asistencia · ${esc(f.name)}</h1><div class="meta">Período: ${esc(capital(monthName(ym)))} · ${prof}</div>
      <div class="meta"><b>Afiliado:</b> ${esc(p.name)} · <b>Nº de afiliado:</b> ${esc(p.afil)||'__________'}${c.dni?` · <b>DNI:</b> ${esc(p.dni)||'__________'}`:''}</div>
      <table><thead><tr>${th('')}</tr></thead><tbody>${l.map((x,i)=>row(x,i,()=>'')).join('')}</tbody></table>${foot(l.length)}</section>`}).join('');
  }
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Planilla de asistencia ${esc(f.name)} ${esc(ym)}</title>
<style>@page{size:A4;margin:14mm}body{font:13px/1.4 Arial,sans-serif;color:#000;margin:16px}h1{font-size:17px;margin:0 0 4px}.meta{margin:2px 0 8px;font-size:12px}
table{width:100%;border-collapse:collapse;margin-top:8px}th,td{border:1px solid #333;padding:7px 5px;font-size:12px;height:30px;text-align:left;vertical-align:middle}th{background:#eee}th.w{width:28%}
.foot{display:flex;justify-content:space-between;align-items:flex-end;margin-top:34px;font-size:12px}.sig{border-top:1px solid #000;padding-top:4px;min-width:200px;text-align:center}
.pb{page-break-after:always}.pb:last-child{page-break-after:auto}.bar{margin-bottom:14px;padding:10px;background:#f1f1f1;border-radius:8px;font-family:Arial}.bar button{font-size:15px;padding:8px 14px}
@media print{.bar{display:none}body{margin:0}}</style></head><body>
<div class="bar"><button onclick="print()">Imprimir / Guardar como PDF</button> <span style="font-size:12px">Revisá que coincida con el modelo que pide la obra social.</span></div>
${list.length?body:'<p>No hay sesiones asistidas de esta obra social en este mes.</p>'}</body></html>`;
}
function planillaCsv(f,ym){
  const list=S.sessions.filter(s=>s.fid===f.id&&osBill(s)&&s.osSt==='pend'&&s.date.startsWith(ym)).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  const head=['Obra social / prepaga','Nº afiliado','Paciente','Fecha','Hora','Código de práctica','Autorización','Importe obra social','Copago paciente'];
  const rows=list.map(s=>{const p=pat(s.pid)||{};return [f.name,p.afil||'',p.name||'',s.date.split('-').reverse().join('/'),s.time,f.codigo||'',s.auth||'',s.osAmt||0,s.fee||0]});
  const tot=list.reduce((a,s)=>a+(+s.osAmt||0),0);
  rows.push(['TOTAL','','','','','','',tot,'']);
  const q=c=>'"'+String(c??'').replace(/"/g,'""')+'"';
  return '\ufeff'+[head,...rows].map(r=>r.map(q).join(';')).join('\r\n');
}
function reclamoText(s){
  const f=fin(s.fid),p=pat(s.pid)||{};
  return `Solicito la revisión del débito aplicado a la siguiente prestación:\n\nPaciente: ${p.name||''}${p.afil?' (afiliado '+p.afil+')':''}\nFecha: ${s.date.split('-').reverse().join('/')} ${s.time}\n${s.auth?'Autorización: '+s.auth+'\n':''}Importe: ${money(s.osAmt)}\nPresentada el: ${s.presFecha?s.presFecha.split('-').reverse().join('/'):'—'}\nMotivo informado del débito: ${s.debMot||'sin especificar'}\n\nAdjunto la documentación respaldatoria. Quedo a disposición.${sign()}`;
}

const finOpts=sel=>`<option value="">Particular</option>`+S.fin.map(f=>`<option value="${f.id}" data-fee="${f.fee||0}" data-copago="${f.copago||0}"${f.id===sel?' selected':''}>${esc(f.name)}</option>`).join('')+(()=>{const faltan=PRESETS.map((pr,i)=>[pr,i]).filter(([pr])=>!S.fin.some(f=>norm(f.name)===norm(pr.name)));return faltan.length?`<optgroup label="Agregar con un toque">${faltan.map(([pr,i])=>`<option value="__p${i}">${esc(pr.name)}</option>`).join('')}</optgroup>`:''})()+`<option value="__new">Otra…</option>`;

CX.def('os',{
  tier:'paid',
  name:'Obras sociales y prepagas',desc:'Pacientes con obra social o prepaga: afiliado, autorización, planillas de asistencia, presentación, cobro y débitos',
  deps:['cobros'],
  coreActs:{
    finpreset:async(d,t,e)=>{const a=d.act;{
    const f=t.closest('form'),pr=PRESETS.find(x=>x.name===d.n);if(!f||!pr)return;
    f.elements.name.value=pr.name;f.elements.notes.value=pr.nota;f.elements.ok.checked=false;
    const det=f.elements.notes.closest('details');if(det)det.open=true;
  }},
    askfin:async(d,t,e)=>{const a=d.act;{
    const f=t.closest('form'),nom=(f&&f.elements.name.value.trim())||'la obra social',txt=preguntasFin(nom);
    try{await navigator.clipboard.writeText(txt);toast('Preguntas copiadas: pegalas en un mail o WhatsApp a Prestadores')}catch(_){prompt('Copiá las preguntas:',txt)}
  }},
    planilla:async(d,t,e)=>{const a=d.act;{
    const f=fin(ui.fid);if(!f)return;
    const html=planillaHtml(f,d.m),w=window.open('','_blank');
    if(w){w.document.open();w.document.write(html);w.document.close()}
    else download(`planilla-${norm(f.name).replace(/\W+/g,'-')}-${d.m}.html`,html,'text/html;charset=utf-8');
  }},
    newfin:async(d,t,e)=>{const a=d.act;{ui.modal={t:'fin'};render()}},
    editfin:async(d,t,e)=>{const a=d.act;{ui.modal={t:'fin',id:d.id};render()}},
    delfin:async(d,t,e)=>{const a=d.act;{if(confirm('¿Eliminar esta obra social?')){S.fin=S.fin.filter(f=>f.id!==d.id);ui.modal=null;ui.fid=null;await go()}}},
    openfin:async(d,t,e)=>{const a=d.act;{ui.fid=d.id;render();scrollTo(0,0)}},
    finback:async(d,t,e)=>{const a=d.act;{ui.fid=null;render()}},
    csv:async(d,t,e)=>{const a=d.act;{const f=fin(ui.fid);if(f)download(`planilla-${norm(f.name).replace(/\W+/g,'-')}-${d.m}.csv`,planillaCsv(f,d.m),'text/csv;charset=utf-8')}},
    presmonth:async(d,t,e)=>{const a=d.act;{
    const f=fin(ui.fid);if(!f)return;
    const list=S.sessions.filter(s=>s.fid===f.id&&osBill(s)&&s.osSt==='pend'&&s.date.startsWith(d.m));
    const sinAut=f.reqAuth?list.filter(s=>!s.auth).length:0;
    if(confirm(`¿Marcar ${list.length} ${list.length>1?'sesiones':'sesión'} de ${monthName(d.m)} como presentadas hoy?${sinAut?`\n\nOjo: ${sinAut} no tiene${sinAut>1?'n':''} autorización cargada.`:''}`)){
      list.forEach(s=>{s.osSt='pres';s.presFecha=today();delete s.debMot});await go();
    }
  }},
    cobsess:async(d,t,e)=>{const a=d.act;{const s=S.sessions.find(x=>x.id===d.id);if(s){s.osSt='cobr';s.cobFecha=today();await go()}}},
    debsess:async(d,t,e)=>{const a=d.act;{const s=S.sessions.find(x=>x.id===d.id);if(s){const mot=prompt('Motivo del débito (opcional)');if(mot===null)return;s.osSt='deb';s.debMot=mot.trim();await go()}}},
    refact:async(d,t,e)=>{const a=d.act;{const s=S.sessions.find(x=>x.id===d.id);if(s){s.osSt='pend';delete s.presFecha;await go()}}},
    copyrec:async(d,t,e)=>{const a=d.act;{const s=S.sessions.find(x=>x.id===d.id);if(s){const txt=reclamoText(s);try{await navigator.clipboard.writeText(txt);alert('Texto del reclamo copiado.')}catch(_){prompt('Copiá el texto del reclamo:',txt)}}}},
    cobtodo:async(d,t,e)=>{const a=d.act;{
    const f=fin(ui.fid);if(!f)return;
    const list=S.sessions.filter(s=>s.fid===f.id&&osBill(s)&&s.osSt==='pres');
    if(list.length&&confirm(`¿Marcar las ${list.length} sesiones presentadas de ${f.name} como cobradas hoy?`)){list.forEach(s=>{s.osSt='cobr';s.cobFecha=today()});await go()}
  }},
  },
  coreChg:{
    pickfin:async(t,e)=>{const c=t.dataset.chg;{
    const f=t.form;
    if(t.value.startsWith('__p')){
      const pr=PRESETS[+t.value.slice(3)],draft=Object.fromEntries(new FormData(f));
      const nf=presetFin(pr,draft.osFee,draft.fee);S.fin.push(nf);await save();draft.fid=nf.id;
      ui.modal={t:'pat',id:f.dataset.id||'',draft};render();toast(`${pr.name} agregada: falta confirmar sus requisitos`);return;
    }
    if(t.value==='__new'){
      const name=(prompt('Nombre de la obra social o prepaga')||'').trim();
      const draft=Object.fromEntries(new FormData(f));
      if(!name){draft.fid='';ui.modal={t:'pat',id:f.dataset.id||'',draft};render();return}
      const nf={id:uid(),name,fee:+draft.osFee||0,copago:+draft.fee||0,codigo:'',diaLimite:'',plazoPago:60,reqAuth:false,notes:''};
      S.fin.push(nf);await save();draft.fid=nf.id;
      ui.modal={t:'pat',id:f.dataset.id||'',draft};render();return;
    }
    const box=f.querySelector('.osf');if(box)box.hidden=!t.value;
    const o=t.selectedOptions[0];
    if(t.value&&!f.elements.osFee.value&&o&&+o.dataset.fee){f.elements.osFee.value=o.dataset.fee;syncPills(f,'osFee')}
    if(t.value&&!+f.elements.fee.value&&o&&+o.dataset.copago){f.elements.fee.value=o.dataset.copago;syncPills(f,'fee')}
  }},
  },
  coreSubmit:{
    fin:async(v,f)=>{const k=f.dataset.form;{
    const rec={name:v.name.trim(),fee:+v.fee||0,copago:+v.copago||0,codigo:(v.codigo||'').trim(),diaLimite:v.diaLimite?Math.min(28,Math.max(1,+v.diaLimite)):'',plazoPago:+v.plazoPago||0,reqAuth:v.reqAuth==='on',notes:(v.notes||'').trim(),pFormato:v.pFormato||'paciente',pHora:v.pHora==='on',pDni:v.pDni==='on',pAuth:v.pAuth==='on',pCodigo:v.pCodigo==='on',modeloUrl:(v.modeloUrl||'').trim(),ok:v.ok==='on'};
    learn(rec.fee,rec.copago);
    if(f.dataset.id)Object.assign(fin(f.dataset.id),rec);else S.fin.push({id:uid(),...rec});
    ui.modal=null;await go();
  }},
  },
  coreModals:{
    fin:(m)=>{let inner='';
    const f=m.id?fin(m.id):{plazoPago:60};
    const used=m.id?S.patients.filter(p=>p.fid===m.id).length:0;
    inner=`<h1 class="sm">${m.id?'Editar':'Nueva'} obra social o prepaga</h1><form data-form="fin" data-id="${m.id||''}">
    ${m.id?'':`<label style="margin-top:0">Cargar rápido</label><div class="pills">${PRESETS.filter(pr=>!S.fin.some(f=>norm(f.name)===norm(pr.name))).map((pr,i)=>`<button type="button" class="pill" data-act="finpreset" data-n="${esc(pr.name)}">${esc(pr.name)}</button>`).join('')}</div>`}
    <label>Nombre</label><input name="name" required value="${esc(f.name)}" placeholder="Swiss Medical, OSDE, IOMA…">
    ${amountField('fee','Valor por sesión que paga',f.fee,[],true)}
    ${amountField('copago','Copago habitual del paciente (se completa solo al cargar pacientes)',f.copago)}
    <div class="grid2"><div><label>Código de práctica</label><input name="codigo" value="${esc(f.codigo)}" placeholder="Ej: 420101"></div><div><label>Presentar hasta el día</label><select name="diaLimite"><option value="">Sin límite</option>${[5,8,10,15,20,25].map(n=>`<option value="${n}"${+f.diaLimite===n?' selected':''}>${n} del mes siguiente</option>`).join('')}${f.diaLimite&&![5,8,10,15,20,25].includes(+f.diaLimite)?`<option value="${f.diaLimite}" selected>${f.diaLimite} del mes siguiente</option>`:''}</select></div></div>
    <label>Plazo de pago</label><select name="plazoPago">${[30,45,60,90,120].map(n=>`<option value="${n}"${+f.plazoPago===n?' selected':''}>${n} días</option>`).join('')}</select>
    <div class="tog"><input type="checkbox" name="reqAuth" id="ra"${f.reqAuth?' checked':''}><label for="ra">Exige autorización u orden por sesión</label></div>
    <div class="tog"><input type="checkbox" name="ok" id="ok"${f.ok!==false?' checked':''}><label for="ok">Ya confirmé los requisitos con la obra social</label></div>
    <button type="button" class="lnk" data-act="askfin">Copiar las preguntas para pedirle los requisitos</button>
    <details class="more"><summary>+ Planilla de asistencia</summary>
    <label>Formato</label><select name="pFormato"><option value="paciente">Una hoja por paciente</option><option value="listado"${f.pFormato==='listado'?' selected':''}>Listado del mes con todos los pacientes</option></select>
    <div class="tog"><input type="checkbox" name="pHora" id="ph"${f.pHora!==false?' checked':''}><label for="ph">Columna de hora</label></div>
    <div class="tog"><input type="checkbox" name="pDni" id="pd"${f.pDni!==false?' checked':''}><label for="pd">Aclaración y DNI del afiliado</label></div>
    <div class="tog"><input type="checkbox" name="pAuth" id="pa"${(f.pAuth??!!f.reqAuth)?' checked':''}><label for="pa">Columna de autorización</label></div>
    <div class="tog"><input type="checkbox" name="pCodigo" id="pc"${f.pCodigo?' checked':''}><label for="pc">Columna de código de práctica</label></div>
    <label>Link al modelo oficial (si exigen el suyo)</label><input type="url" name="modeloUrl" value="${esc(f.modeloUrl)}" placeholder="https://…"></details>
    <details class="more"${f.notes?' open':''}><summary>+ Notas (requisitos, contacto, portal)</summary><textarea name="notes" rows="3">${esc(f.notes)}</textarea></details>
    <p class="mut">Los requisitos cambian según la obra social: confirmá fechas y formatos en su instructivo de prestadores.</p>
    ${btns()}</form>
    ${m.id?(used?`<p class="mut">La usan ${used} paciente${used>1?'s':''}: no se puede eliminar.</p>`:`<button class="dng" data-act="delfin" data-id="${m.id}">Eliminar</button>`):''}`;
      return inner},
  },
  order:40,
  slotOrder:{'pac.sub':20,'pac.info':20},
  slots:{
    'hoy.sub':(s,p)=>s.osAmt?' + OS '+money(s.osAmt):'',
    'pac.sub':p=>esc(finName(p)),
    'pac.info':p=>[esc(finName(p)),p.fid&&p.afil?'afil. '+esc(p.afil):''].filter(Boolean).join(' · '),
    'pac.os':p=>{
      if(!(p.fid&&p.osFee))return '';
      const cnt=p.tope?monthCount(p.id,today().slice(0,7)):0;
      return `<div class="sub">La obra social paga ${money(p.osFee)} por sesión${p.tope?` · este mes: ${cnt} de ${p.tope} sesiones`:''}</div>`;
    },
    'hist.sub':s=>osBill(s)?` · ${OSLAB[s.osSt]}`:'',
    'ses.values.extra':(e,p,hasOs)=>{
      const osv=e?(e.osAmt||0):p?p.osFee||0:0;
      return `<div class="osf"${hasOs?'':' hidden'}>${amountField('osAmt','Lo que paga la obra social',osv)}</div>`;
    },
    'ses.extra':(e,p,hasOs)=>`<div class="osf"${hasOs?'':' hidden'}><label>Autorización / orden</label><input name="auth" value="${e?esc(e.auth):''}" placeholder="Nº"></div>`,
    'pat.fields':p=>`<label>Obra social / prepaga</label><select name="fid" data-chg="pickfin">${finOpts(p.fid)}</select>
    <div class="osf"${p.fid?'':' hidden'}>${amountField('osFee','Paga la obra social por sesión',p.osFee)}
    <div class="grid2"><div><label>Nº de afiliado</label><input name="afil" value="${esc(p.afil)}"></div><div><label>DNI</label><input name="dni" inputmode="numeric" value="${esc(p.dni)}"></div></div>
    <label>Tope de sesiones por mes</label><input type="number" name="tope" min="0" value="${p.tope||''}" placeholder="Opcional"></div>`,
    'plata.sections':()=>{
  const fins=S.fin.map(f=>({f,st:finStats(f.id)}));
  const osTotal=fins.reduce((a,x)=>a+x.st.total,0);
      return `  <h3 class="sec">Obras sociales${osTotal>0?` · te deben ${money(osTotal)}`:''}</h3>
  ${fins.length?fins.map(({f,st})=>`<div class="item" data-act="openfin" data-id="${f.id}"><div class="grow"><div>${esc(f.name)}</div><div class="sub">${st.nPend?`Por presentar ${money(st.pend)} · `:''}${st.nPres?`Presentado ${money(st.pres)} · `:''}${st.nDeb?`<span class="bad">Débitos ${money(st.deb)}</span> · `:''}${st.total?'':'Sin movimientos · '}${money(f.fee)} por sesión</div></div><div class="${st.total?'':'mut'}">${money(st.total)}</div></div>`).join(''):'<div class="empty">Todavía no cargaste obras sociales o prepagas.<br><button class="lnk" data-act="newfin">Agregar una</button></div>'}`;
    },
    'aj.sections':()=>{
      return `  <h3 class="sec">Obras sociales y prepagas</h3>
  ${S.fin.map(f=>`<div class="item" data-act="editfin" data-id="${f.id}"><div class="grow"><div>${esc(f.name)}</div><div class="sub">${money(f.fee)} por sesión${f.reqAuth?' · exige autorización':''}</div></div><span class="ok">Editar</span></div>`).join('')}
  <div style="margin-top:8px"><button class="sec" data-act="newfin">+ Agregar obra social o prepaga</button></div>`;
    }
  }
});
