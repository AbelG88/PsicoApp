'use strict';
/* =====================================================================
   Módulo "Cobros y deudas"  (depende de la base: agenda + pacientes)
   - Cuánto paga cada paciente por sesión y cuánto se le factura por turno
   - Cobros, deuda por paciente, aviso de deuda por WhatsApp
   - Pestaña Plata: cobrado, facturado, proyectado, deudas
   - Reporte de deudas con filtros, mensajes y descarga
   La base conserva los datos (valor del turno, pagos): al apagar el módulo solo se ocultan.
   ===================================================================== */
function debtInfo(pid){
  let rest=paid(pid);const open=[];
  const ss=S.sessions.filter(x=>x.pid===pid&&charged(x)&&(+x.fee||0)>0).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  for(const x of ss){const f=+x.fee;if(rest>=f)rest-=f;else{open.push({s:x,due:f-rest});rest=0}}
  const total=open.reduce((a,o)=>a+o.due,0);
  return {total,open,oldest:open.length?open[0].s.date:null};
}
const toneFor=age=>age>=60?'formal':age>=30?'recordatorio':'amable';
const TONES={amable:'Amable',recordatorio:'Recordatorio',formal:'Formal'};
function debtMsg(p,info,tone){
  const lista=info.open.slice(0,8).map(o=>`• ${shortDate(o.s.date)}: ${money(o.due)}`).join('\n')+(info.open.length>8?`\n• y ${info.open.length-8} más`:'');
  const alias=S.settings.alias?`\nPodés transferir a: ${S.settings.alias}`:'';
  if(tone==='formal')return `Hola ${first(p)}, te escribo nuevamente por el saldo pendiente de ${money(info.total)} (sesiones desde el ${info.oldest.split('-').reverse().join('/')}).\n${lista}${alias}\nTe pido que podamos regularizarlo en estos días. Si te resulta más cómodo, coordinamos una forma de pago en cuotas. Quedo a tu disposición.${sign()}`;
  if(tone==='recordatorio')return `Hola ${first(p)}, te recuerdo que figuran pendientes de pago las siguientes sesiones:\n${lista}\nTotal: ${money(info.total)}.${alias}\nSi ya lo abonaste, avisame así actualizo mi registro. ¡Gracias!${sign()}`;
  return `Hola ${first(p)}, ¿cómo estás? Te paso el detalle de las sesiones pendientes de pago:\n${lista}\nTotal: ${money(info.total)}.${alias}\nCuando puedas me avisás. ¡Gracias!${sign()}`;
}
const METHODS=['Transferencia','Efectivo','Mercado Pago','Otro'];
function repRows(){
  const r=ui.rep,t=today();
  return S.patients.map(p=>({p,info:debtInfo(p.id)})).filter(x=>x.info.total>0).map(x=>({...x,age:daysBetween(x.info.oldest,t)})).filter(({p,info,age})=>{
    if(age<r.age||info.total<r.min)return false;
    if(r.fid==='part'&&p.fid)return false;
    if(r.fid&&r.fid!=='part'&&p.fid!==r.fid)return false;
    if(r.norem&&p.lastRem&&daysBetween(p.lastRem,t)<7)return false;
    return true;
  }).sort(r.sort==='antig'?(a,b)=>b.age-a.age:(a,b)=>b.info.total-a.info.total);
}
function repView(){
  const r=ui.rep,rows=repRows(),t=today(),tot=rows.reduce((a,x)=>a+x.info.total,0);
  const pill=(k,v,l)=>`<button type="button" class="pill${r[k]===v?' on':''}" data-act="repset" data-k="${k}" data-v="${v}">${l}</button>`;
  const mins=topMontos(4);
  return `<div class="top"><button class="lnk" data-act="repback">‹ Plata</button><button class="lnk" data-act="csvrep">Descargar lista</button></div>
  <h1 class="sm" style="margin-top:12px">Reporte de deudas</h1>
  <div class="sub">${rows.length} paciente${rows.length===1?'':'s'} · ${money(tot)}</div>
  <label>Antigüedad de la deuda</label><div class="pills">${[[0,'Todas'],[15,'+15 días'],[30,'+30 días'],[60,'+60 días'],[90,'+90 días']].map(([v,l])=>pill('age',v,l)).join('')}</div>
  <label>Monto mínimo</label><div class="pills">${pill('min',0,'Cualquiera')}${mins.map(v=>pill('min',v,'Desde '+money(v))).join('')}</div>
  <div class="grid2"><div><label>Obra social</label><select data-chg="repsel" name="fid"><option value="">Todos</option><option value="part"${r.fid==='part'?' selected':''}>Particulares</option>${S.fin.map(f=>`<option value="${f.id}"${r.fid===f.id?' selected':''}>${esc(f.name)}</option>`).join('')}</select></div>
  <div><label>Ordenar por</label><select data-chg="repsel" name="sort"><option value="monto">Mayor deuda</option><option value="antig"${r.sort==='antig'?' selected':''}>Más antigua</option></select></div></div>
  <label>Tono del mensaje</label><select data-chg="repsel" name="tone"><option value="auto">Automático según antigüedad</option>${Object.entries(TONES).map(([k,v])=>`<option value="${k}"${r.tone===k?' selected':''}>${v}</option>`).join('')}</select>
  <div class="tog"><input type="checkbox" id="rn" data-chg="repnorem"${r.norem?' checked':''}><label for="rn">Ocultar a quienes avisé en los últimos 7 días</label></div>
  ${rows.length?rows.map(({p,info,age})=>{const tone=r.tone==='auto'?toneFor(age):r.tone;
    return `<div class="box"><div class="row sp"><div class="grow"><b>${esc(p.name)}</b>${p.archived?' <span class="tag">Archivado</span>':''}<div class="sub">${info.open.length} XX · desde ${shortDate(info.oldest)} · hace ${age} día${age===1?'':'s'}${p.fid?' · '+esc(finName(p)):''}</div>
    ${p.lastRem?`<div class="sub">Último aviso: hace ${daysBetween(p.lastRem,t)} día${daysBetween(p.lastRem,t)===1?'':'s'}${p.nRem>1?' ('+p.nRem+' avisos)':''}</div>`:''}</div><div class="med bad">${money(info.total)}</div></div>
    <div class="row wrap" style="margin-top:10px">${waOk(p)?`<a class="btn sm" data-act="avisado" data-id="${p.id}" target="_blank" rel="noopener" href="${waLink(p,debtMsg(p,info,tone))}">Avisar · ${TONES[tone]}</a>`:''}<button class="sec sm" data-act="copymsg" data-id="${p.id}">Copiar mensaje</button><button class="sec sm" data-act="newpay" data-id="${p.id}">Cobrar</button></div></div>`}).join(''):'<div class="empty">Ningún paciente coincide con estos filtros.</div>'}
  <p class="mut">Los pagos se aplican a las sesiones más viejas primero. El mensaje detalla las sesiones pendientes y usa tu alias si lo cargaste en Ajustes.</p>`;
}

function plataView(){
  const m=ui.month;
  const ses=S.sessions.filter(s=>s.date.startsWith(m));
  const cnt=k=>ses.filter(s=>s.status===k).length;
  const fact=ses.filter(charged).reduce((a,s)=>a+(+s.fee||0),0)+ses.reduce((a,s)=>a+osAmt(s),0);
  const prog=ses.filter(s=>s.status==='prog').reduce((a,s)=>a+(+s.fee||0)+(+s.osAmt||0),0);
  const cob=S.payments.filter(x=>x.date.startsWith(m)).reduce((a,x)=>a+(+x.amount||0),0)
    +S.sessions.filter(s=>s.osSt==='cobr'&&s.cobFecha&&s.cobFecha.startsWith(m)).reduce((a,s)=>a+(+s.osAmt||0),0);
  const rows=S.patients.map(p=>({p,b:balance(p.id)})).filter(x=>x.b>0).sort((a,b)=>b.b-a.b);
  const deuda=rows.reduce((a,x)=>a+x.b,0);
  const mv=n=>{const d=new Date(m+'-15T12:00');d.setMonth(d.getMonth()+n);return dstr(d).slice(0,7)};
  const parts=[['asistió',cnt('asistio')],['programadas',cnt('prog')],['canceló',cnt('cancelo')],['canceló tarde',cnt('cancelo_tarde')],['faltó',cnt('falto')]].filter(x=>x[1]>0);
  return `<div class="top"><h1>Plata</h1>${gearBtn}</div>
  <div class="datenav"><button class="icon" data-act="month" data-m="${mv(-1)}" aria-label="Mes anterior">‹</button>
  <button class="lnk" style="flex:1;color:var(--ink);font-weight:650" data-act="month" data-m="${today().slice(0,7)}">${esc(capital(monthName(m)))}</button>
  <button class="icon" data-act="month" data-m="${mv(1)}" aria-label="Mes siguiente">›</button></div>
  <div class="sub" style="margin-top:12px">Cobrado en el mes</div><div class="big">${money(cob)}</div>
  <div class="kpis"><div><div class="sub">Facturado</div><b>${money(fact)}</b></div><div><div class="sub">Proyectado</div><b>${money(fact+prog)}</b></div><div><div class="sub">Te deben</div><b class="${deuda>0?'bad':''}">${money(deuda)}</b></div></div>
  <p class="mut">Proyectado = facturado + turnos todavía programados del mes. Te deben = deuda de pacientes. No incluye deudas de meses anteriores ni lo que deben las obras sociales.</p>
  <div class="row sp"><h3 class="sec" style="margin-bottom:0">Deudas</h3><button class="lnk" data-act="openrep">Reporte y reclamos ›</button></div>
  ${rows.length?rows.map(({p,b})=>`<div class="item" data-act="openpat" data-id="${p.id}"><div class="grow"><div>${esc(p.name)}</div><div class="sub">Debe ${money(b)}</div></div><button class="lnk" data-act="newpay" data-id="${p.id}">Cobrar</button></div>`).join(''):'<div class="empty">Nadie debe nada.</div>'}
  ${CX.slots('plata.sections').join('')}
  <h3 class="sec">Sesiones del mes</h3>
  <div>${parts.length?parts.map(x=>`${x[1]} ${x[0]}`).join(' · '):'<span class="mut">Sin sesiones este mes.</span>'}</div>
  <button class="fab" data-act="newpay" aria-label="Nuevo cobro">+</button>`;
}

CX.def('cobros',{
  tier:'paid',
  name:'Cobros y deudas',desc:'Valor de cada sesión, cobros, deudas, la pestaña Plata y el reporte de deudas con avisos por WhatsApp',
  order:30,
  tabs:[{id:'plata',label:'Plata',order:30,view:()=>ui.fid&&CX.on('os')?finView():ui.rep?repView():plataView()}],
  coreActs:{
    month:async(d,t,e)=>{const a=d.act;{ui.month=d.m;render()}},
    cobrarrow:async(d,t,e)=>{const a=d.act;{
    const p=pat(d.pid),b=p?balance(p.id):0;
    if(p&&b>0){const pay={id:uid(),pid:p.id,date:today(),amount:b,method:S.settings.lastMethod||METHODS[0],note:''};
      S.payments.push(pay);await go();
      toast(`Cobro de ${money(b)} a ${first(p)} registrado (${pay.method})`,async()=>{S.payments=S.payments.filter(x=>x.id!==pay.id);await go()});}
  }},
    newpay:async(d,t,e)=>{const a=d.act;{ui.modal={t:'pay',pid:d.id||''};render()}},
    delpay:async(d,t,e)=>{const a=d.act;{if(confirm('¿Borrar este cobro?')){S.payments=S.payments.filter(x=>x.id!==d.id);await go()}}},
    openrep:async(d,t,e)=>{const a=d.act;{ui.rep={age:0,min:0,fid:'',norem:false,sort:'monto',tone:'auto'};render();scrollTo(0,0)}},
    repback:async(d,t,e)=>{const a=d.act;{ui.rep=null;render()}},
    repset:async(d,t,e)=>{const a=d.act;{ui.rep[d.k]=+d.v;render()}},
    avisado:async(d,t,e)=>{const a=d.act;{const p=pat(d.id);if(p){p.lastRem=today();p.nRem=(p.nRem||0)+1;setTimeout(go,400)}}},
    copymsg:async(d,t,e)=>{const a=d.act;{
    const p=pat(d.id);if(!p)return;const info=debtInfo(p.id);if(info.total<=0)return;
    const age=daysBetween(info.oldest,today()),txt=debtMsg(p,info,ui.rep&&ui.rep.tone!=='auto'?ui.rep.tone:toneFor(age));
    try{await navigator.clipboard.writeText(txt);toast('Mensaje copiado')}catch(_){prompt('Copiá el mensaje:',txt)}
  }},
    csvrep:async(d,t,e)=>{const a=d.act;{
    const rows=repRows(),t=today(),q=c=>'"'+String(c??'').replace(/"/g,'""')+'"';
    const head=['Paciente','Teléfono','Obra social','Deuda','Sesiones pendientes','Deuda desde','Días de antigüedad','Último aviso'];
    const body=rows.map(({p,info,age})=>[p.name,p.phone||'',finName(p),info.total,info.open.length,info.oldest,age,p.lastRem||'']);
    download(`deudas-${t}.csv`,'\ufeff'+[head,...body].map(r=>r.map(q).join(';')).join('\r\n'),'text/csv;charset=utf-8');
  }},
    delmonto:async(d,t,e)=>{const a=d.act;{S.settings.montos=(S.settings.montos||[]).filter(x=>x.v!==+d.v);await go()}},
  },
  coreChg:{
    repsel:async(t,e)=>{const c=t.dataset.chg;{ui.rep[t.name]=t.value;render()}},
    repnorem:async(t,e)=>{const c=t.dataset.chg;{ui.rep.norem=t.checked;render()}},
    clate:async(t,e)=>{const c=t.dataset.chg;{S.settings.chargeLate=t.checked;await save()}},
    cabs:async(t,e)=>{const c=t.dataset.chg;{S.settings.chargeAbsent=t.checked;await save()}},
    pickdebt:async(t,e)=>{const c=t.dataset.chg;{
    const f=t.form;
    ui.modal={t:'pay',pid:t.value,draft:{date:f.elements.date.value,method:f.elements.method.value,note:f.elements.note.value}};render();
  }},
  },
  coreSubmit:{
    pay:async(v,f)=>{const k=f.dataset.form;{
    S.settings.lastMethod=v.method;
    S.payments.push({id:uid(),pid:v.pid,date:v.date,amount:+v.amount||0,method:v.method,note:(v.note||'').trim()});
    ui.modal=null;await go();
  }},
    monto:async(v,f)=>{const k=f.dataset.form;{learn(+v.m);await go()}},
  },
  coreModals:{
    pay:(m)=>{let inner='';
    const p=m.pid?pat(m.pid):null;const b=p?Math.max(0,balance(p.id)):0;const dr=m.draft||{};
    const extra=p?[[`Deuda ${money(b)}`,b],[`1 sesión ${money(p.fee)}`,+p.fee]]:[];
    const meth=dr.method||S.settings.lastMethod||METHODS[0];
    inner=`<h1 class="sm">Registrar cobro</h1><form data-form="pay"><label>Paciente</label><select name="pid" required data-chg="pickdebt">${patOpts(m.pid)}</select>
    ${amountField('amount','Monto',b||'',extra,true)}
    <label>Medio</label><div class="chips" style="margin-top:0">${METHODS.map(x=>`<label><input type="radio" name="method" value="${x}"${x===meth?' checked':''}><span>${x}</span></label>`).join('')}</div>
    <label>Fecha</label><input type="date" name="date" value="${dr.date||today()}" required>
    <details class="more"${dr.note?' open':''}><summary>+ Agregar nota</summary><input name="note" value="${esc(dr.note)}" placeholder="Nota (opcional)"></details>
    ${btns()}</form>`;
      return inner},
  },
  slots:{
    'hoy.sub':(s,p)=>money(s.fee),
    'hoy.after':(s,p)=>s.status==='asistio'&&balance(p.id)>0?`<div style="margin-top:6px"><button type="button" class="pill" data-act="cobrarrow" data-pid="${p.id}">Cobrar ${money(balance(p.id))}</button></div>`:'',
    'pac.sub':p=>money(p.fee),
    'pac.right':p=>{const b=balance(p.id);return `<div class="${b>0?'bad':'mut'}">${b>0?money(b):b<0?'A favor '+money(-b):'Al día'}</div>`},
    'pac.info':p=>money(p.fee)+' por sesión',
    'pac.top':p=>{const b=balance(p.id);return `<div class="sub" style="margin-top:22px">${b<0?'A favor':'Debe'}</div><div class="big ${b>0?'bad':''}">${money(Math.abs(b))}</div>`},
    'pac.btns':p=>`<button data-act="newpay" data-id="${p.id}">Cobrar</button>`,
    'pac.after':p=>{
      const b=balance(p.id),di=debtInfo(p.id);
      if(!(b>0&&di.total>0&&waOk(p)))return '';
      const dm=debtMsg(p,di,toneFor(daysBetween(di.oldest,today())));
      return `<a class="btn lnk" style="padding-left:0" target="_blank" rel="noopener" href="${waLink(p,dm)}">Avisar la deuda por WhatsApp</a>`;
    },
    'pac.hist':p=>S.payments.filter(x=>x.pid===p.id).map(x=>({d:x.date,t:'99:99',html:`<div class="item" data-act="delpay" data-id="${x.id}"><div class="time">${shortDate(x.date)}</div><div class="grow"><div>Cobro</div><div class="sub">${esc(x.method||'')}${x.note?' · '+esc(x.note):''}</div></div><div class="ok">${money(x.amount)}</div></div>`})),
    'pac.foot':()=>' También conserva su deuda. Tocá un cobro para borrarlo.',
    'hist.amt':s=>{const amt=charged(s)?(s.fee?money(s.fee):(s.osAmt?'OS '+money(s.osAmt):money(0))):'—';return `<div class="${charged(s)?'':'mut'}">${amt}</div>`},
    'ses.values':(e,p,hasOs)=>{
      const fee=e?e.fee:p?p.fee||0:'';
      const osv=e?(e.osAmt||0):p?p.osFee||0:0;
      const sum=`Valor: ${money(+fee||0)}${CX.on('os')&&hasOs&&osv?' + OS '+money(osv):''} · cambiar`;
      return `<details class="more"><summary id="vsum">${sum}</summary>${amountField('fee','Lo que paga el paciente',fee)}${SLOT('ses.values.extra',e,p,hasOs)}</details>`;
    },
    'pat.fields':p=>{
      /* paciente nuevo: se propone el último honorario cargado, así se carga con un toque */
      const last=[...S.patients].reverse().find(x=>+x.fee>0);
      return amountField('fee','Paga el paciente por sesión',p.fee!=null?p.fee:(last?last.fee:''),[],true);
    },
    'aj.sections':()=>{
      const st=S.settings;
      return `<h3 class="sec">Cobros</h3>
  <div class="box"><div class="tog" style="margin-top:0"><input type="checkbox" id="cl" data-chg="clate" ${st.chargeLate?'checked':''}><label for="cl">Cobrar cancelación tardía</label></div>
  <div class="tog"><input type="checkbox" id="ca" data-chg="cabs" ${st.chargeAbsent?'checked':''}><label for="ca">Cobrar si falta sin avisar</label></div></div>
  <h3 class="sec">Montos frecuentes</h3>
  <div class="box"><p class="mut" style="margin-top:0">Los montos que usás se guardan solos y aparecen como botones al cargar pacientes, turnos y cobros. Tocá uno para quitarlo.</p>
  <div class="pills">${[...(st.montos||[])].sort((a,b)=>a.v-b.v).map(x=>`<button type="button" class="pill" data-act="delmonto" data-v="${x.v}">${money(x.v)} ✕</button>`).join('')||'<span class="mut">Todavía no hay montos guardados.</span>'}</div>
  <form data-form="monto" class="row"><input type="number" name="m" min="1" step="any" placeholder="Agregar monto" required><button class="sec">Agregar</button></form></div>`;
    }
  }
});
