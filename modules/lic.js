'use strict';
/* Prueba gratis, pago único y suscripción (PROTOTIPO, rama prueba-y-suscripcion).
   - Siempre gratis: agenda, pacientes y copias de seguridad. La historia clínica es paga: sin plan queda en
     solo lectura (se ve, se imprime y se entrega la copia al paciente, pero no se suman notas).
   - PRUEBA: LIC.TRIAL_DIAS (60) días desde el primer uso (S.x.lic.inicio) con todos los módulos. El modo nube
     NO entra en la prueba: quien quiera probarlo lo pide y recibe un código t:'nub' con vencimiento h.
   - PAGO ÚNICO (modo local): código firmado t:'lic' sin vencimiento. Habilita todos los módulos pagos,
     actuales y futuros, en el dispositivo. No incluye el modo nube.
   - SUSCRIPCIÓN (modo nube): código firmado t:'sus' con vencimiento h:'AAAA-MM-DD' (se renueva con otro
     código). Habilita el modo nube (base de datos con resguardo y sincronización) y todos los módulos,
     actuales y futuros. Tras vencer hay LIC.GRACIA_DIAS días de gracia con aviso.
   - Los códigos t:'mod' (módulos sueltos) siguen valiendo, sin vencimiento.
   - Sin nada de eso: con LIC.AL_VENCER='lectura' los módulos pagos quedan a la vista para ver, imprimir y
     exportar, pero no aceptan datos nuevos; el modo nube deja de sincronizar (los datos ya están en el
     dispositivo). Con 'oculto', se ocultan. Nada se borra nunca.
   - Los códigos se validan sin internet con la clave pública (mismo mecanismo que los aportes).
   Limitación asumida: el control vive en el dispositivo; un usuario técnico puede saltearlo.
   PENDIENTE (Abel): precios, links de pago y qué queda gratis al terminar la prueba. */
const LIC={
  TRIAL_DIAS:60,
  AVISO_DIAS:7,
  GRACIA_DIAS:7,
  AL_VENCER:'lectura',
  /* precios en pesos argentinos (decididos el 15/12/2026); los links de pago, vacíos = se pide por contacto */
  PRECIO_UNICO:'$89.000, una sola vez',
  LINK_UNICO:'https://mpago.la/2uaNn9s',
  PRECIO_MES:'$9.900 por mes',
  LINK_MES:'https://mpago.la/1QHvbd5',
  PRECIO_ANIO:'$99.000 por año (2 meses gratis)',
  LINK_ANIO:'https://mpago.la/2Ezv9Tc',
  /* acciones y formularios que se pueden usar en solo lectura (navegar, ver, imprimir, copiar, exportar;
     en el modo online, entrar, desconectarse, traer los datos y borrar la cuenta) */
  LECTURA:{
    cobros:['month','openrep','repback','repset','copymsg','csvrep'],
    os:['openfin','finback','csv','planilla','copyrec'],
    fac:['ver','copy','recprint','gmes','ryear','csv','gastos'],
    agenda:[],
    hc:['pac','abrir','docs','exp','const','cons','ficha'],
    nube:['login','oauth','otp','salir','borrar','usarnube']
  },
  ents:{all:false,mods:new Set(),hasta:''},
  async verify(){
    LIC.ents={all:false,mods:new Set(),hasta:'',nube:''};
    const l=S&&S.x&&S.x.lic;if(!l)return;
    for(const c of new Set([...(l.codes||[]),...(l.code?[l.code]:[])])){
      const info=await DON.check(c);if(!info)continue;
      if(info.t==='lic')LIC.ents.all=true;
      else if(info.t==='mod')for(const id of [].concat(info.m||[]))LIC.ents.mods.add(id);
      else if(info.t==='sus'&&/^\d{4}-\d{2}-\d{2}$/.test(info.h||'')&&info.h>LIC.ents.hasta)LIC.ents.hasta=info.h;
      else if(info.t==='nub'&&/^\d{4}-\d{2}-\d{2}$/.test(info.h||'')&&info.h>LIC.ents.nube)LIC.ents.nube=info.h;
    }
  },
  paid:()=>CX.order.map(i=>CX.mods[i]).filter(m=>!m.core&&m.tier==='paid'),
  /* la prueba arranca el primer día de uso (para quien ya usaba la app, el día que llega esta versión) */
  startTrials(){const l=S.x.lic;if(!l.inicio)l.inicio=today()},
  diasPrueba(){const s=S.x.lic&&S.x.lic.inicio;return s?Math.max(0,LIC.TRIAL_DIAS-daysBetween(s,today())):LIC.TRIAL_DIAS},
  diasGracia(){return LIC.ents.hasta?Math.max(0,LIC.GRACIA_DIAS-daysBetween(LIC.ents.hasta,today())):0},
  susAlDia:()=>!!LIC.ents.hasta&&today()<=LIC.ents.hasta,
  /* modo nube: solo con suscripción, o con un código de prueba del modo nube (t:'nub') que se pide aparte */
  planNube(){
    if(LIC.susAlDia())return 'suscripcion';
    if(LIC.ents.hasta&&LIC.diasGracia()>0)return 'gracia';
    if(LIC.ents.nube&&today()<=LIC.ents.nube)return 'probando';
    return 'vencida';
  },
  /* módulos en el dispositivo: suscripción, pago único o prueba de 60 días */
  plan(){
    const n=LIC.planNube();
    if(n==='suscripcion')return n;
    if(LIC.ents.all)return 'unico';
    if(n==='gracia')return n;
    if(LIC.diasPrueba()>0)return 'prueba';
    return 'vencida';
  },
  estado(id){
    const m=CX.mods[id];if(!m||m.core||m.tier!=='paid')return 'incluido';
    if(id==='nube')return LIC.planNube();
    if(LIC.ents.mods.has(id))return 'licencia';
    return LIC.plan();
  },
  vencido:id=>LIC.estado(id)==='vencida',
  fecha:d=>new Date(d+'T12:00').toLocaleDateString('es-AR'),
  resumen(){
    const p=LIC.plan(),n=LIC.planNube();
    if(p==='suscripcion')return `<span class="ok">Suscripción (modo nube) al día hasta el ${LIC.fecha(LIC.ents.hasta)}</span>`;
    if(n==='gracia')return `<span class="err">Suscripción vencida el ${LIC.fecha(LIC.ents.hasta)}: quedan ${LIC.diasGracia()} días para renovarla</span>`;
    if(p==='unico')return '<span class="ok">Pago único activo: modo local con todos los módulos</span>';
    if(p==='prueba')return `Prueba gratis: quedan ${LIC.diasPrueba()} días con todos los módulos (el modo nube va aparte)`;
    return '<span class="err">Prueba terminada: módulos en solo lectura</span>';
  },
  /* los dos planes, explicados igual en todos lados */
  planes(){
    const btn=(link,precio,txt)=>link?`<a class="btn" target="_blank" rel="noopener" href="${link}">${txt}${precio?' · '+esc(precio):''}</a>`:(precio?`<div class="med">${esc(precio)}</div>`:'');
    const unico=LIC.ents.all,sus=LIC.susAlDia();
    return `<div class="box"><div class="med">💻 Pago único · Modo local${unico?' <span class="ok">(activo)</span>':''}</div>
      <p class="mut">Pagás una sola vez y usás Consultorio en este dispositivo con <b>todos los módulos</b>: historia clínica, cobros, obras sociales, facturación y agenda avanzada con recordatorios de turnos por WhatsApp, y <b>también los módulos nuevos que salgan</b>. Tus datos quedan solo en tu dispositivo, cifrados, con copias de seguridad. <b>No incluye el modo nube.</b></p>
      ${unico?'':btn(LIC.LINK_UNICO,LIC.PRECIO_UNICO,'Comprar')}</div>
      <div class="box"><div class="med">☁️ Suscripción · Modo nube${sus?' <span class="ok">(activa)</span>':''}</div>
      <p class="mut">Pagás por mes o por año. Incluye <b>todos los módulos, actuales y nuevos</b> (también los recordatorios por WhatsApp), y además el <b>modo nube</b>: tus datos cifrados en una base de datos, con resguardo y sincronización entre tu celular, tablet y computadora. Funciona mientras la suscripción esté al día.</p>
      ${sus?'':btn(LIC.LINK_MES,LIC.PRECIO_MES,'Suscribirme por mes')+btn(LIC.LINK_ANIO,LIC.PRECIO_ANIO,'Suscribirme por año')}</div>
      <p class="mut">Siempre gratis: agenda, pacientes y copias de seguridad. Sin plan, la historia clínica queda en solo lectura: la seguís viendo, imprimiendo y entregando al paciente, pero no podés sumar notas. Durante los ${LIC.TRIAL_DIAS} días de prueba podés usar todos los módulos. El modo nube es solo con suscripción; si querés probarlo antes, <button class="lnk" data-act="x:lic:pedirnube">pedí una prueba</button>.</p>`;
  },
  etiqueta(id){
    const e=LIC.estado(id);
    return e==='unico'?'<span class="ok">Pago único</span>':e==='licencia'?'<span class="ok">Licencia activa</span>':e==='suscripcion'?'<span class="ok">Suscripción</span>':e==='gracia'?`<span class="err">Renovar: ${LIC.diasGracia()} días</span>`:e==='prueba'?`Prueba: ${LIC.diasPrueba()} días`:e==='probando'?`Probando hasta el ${LIC.fecha(LIC.ents.nube)}`:e==='vencida'?(LIC.AL_VENCER==='lectura'?'<span class="err">Solo lectura</span>':'<span class="err">Sin suscripción</span>'):'Gratis';
  },
  comprar(){
    return LIC.LINK_UNICO||LIC.LINK_MES||LIC.LINK_ANIO
      ?`<p class="mut">Después del pago te mando un código al mail de tu cuenta de Mercado Pago, para pegar acá abajo. Si no te llega en 24 horas, escribime a <b>${esc(LEGAL.CONTACTO)}</b>.</p>`
      :`<p class="mut">Para comprar o suscribirte escribí a <b>${esc(LEGAL.CONTACTO)}</b> y te mandamos el código.</p>`;
  },
  /* qué producto tiene: demo (con días), pago único o suscripción */
  producto(){
    const n=LIC.planNube(),p=LIC.plan();
    if(n==='suscripcion')return {t:'suscripcion',txt:`Suscripción · hasta el ${LIC.fecha(LIC.ents.hasta)}`};
    if(n==='gracia')return {t:'gracia',txt:`Suscripción vencida · ${LIC.diasGracia()} días para renovar`};
    if(p==='unico')return {t:'unico',txt:'Pago único · modo local'};
    const nb=n==='probando'?' · nube a prueba':'';
    if(p==='prueba')return {t:'demo',txt:`Demo · quedan ${LIC.diasPrueba()} días`+nb};
    return {t:'vencida',txt:'Demo terminada · solo lectura'+nb};
  },
  chip(){
    if(!LIC.paid().length)return '';
    const x=LIC.producto(),cls=x.t==='vencida'||x.t==='gracia'?' style="background:#fde8e8;color:#9b1c1c"':'';
    return `<button class="pill on" data-act="x:go" data-p="lic:home"${cls}>${esc(x.txt)}</button>`;
  },
  /* aviso en la pantalla del modo nube */
  avisoNube(){
    const n=LIC.planNube();
    if(n==='suscripcion')return '';
    if(n==='probando')return `<div class="banner">Estás probando el modo nube hasta el <b>${LIC.fecha(LIC.ents.nube)}</b>. Para seguir usándolo después, suscribite. <button class="lnk" data-act="x:go" data-p="lic:home">Ver planes</button></div>`;
    return `<div class="banner warn">El modo nube es parte de la <b>suscripción</b>${LIC.ents.all?': el pago único cubre solo el modo local':''}. Tus datos siguen en este dispositivo. <button class="lnk" data-act="x:go" data-p="lic:home">Ver planes</button></div>`;
  },
  /* sin suscripción: en vez de entrar, se ofrece pedir una prueba o suscribirse */
  ofertaNube(){
    return `<p class="sub">Guardá una copia cifrada en la nube y usá Consultorio en el celular, la tablet y la computadora a la vez. Es parte de la <b>suscripción</b>.</p>
    <div class="box"><b>¿Querés probarlo antes?</b><p class="mut" style="margin:.3em 0 .6em">Pedí una prueba: te mandamos un código para usar el modo nube unos días, sin pagar.</p>
    <button data-act="x:lic:pedirnube">Pedir una prueba del modo nube</button></div>
    <div class="btns"><button class="sec" data-act="x:go" data-p="lic:home">Ver planes</button></div>
    <h3 class="sec">¿Ya tenés un código?</h3>${LIC.form()}`;
  },
  pedirNube(){
    const asunto='Quiero probar el modo nube de Consultorio';
    const cuerpo=`Hola, quiero probar el modo nube de Consultorio.${S&&S.settings&&S.settings.name?'\nSoy '+S.settings.name+'.':''}\n¿Me mandás un código de prueba?`;
    return `mailto:${LEGAL.CONTACTO}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
  },
  form(){
    return `<form data-form="x:lic:code"><textarea name="code" rows="3" class="keep" placeholder="Pegá acá tu código (empieza con CX1.)" required></textarea><p class="err" id="licerr"></p><button style="width:100%">Activar código</button></form>`;
  },
  /* ¿se puede usar esta acción/forma del módulo? En solo lectura, solo las de LIC.LECTURA. */
  permite(name,callado){
    const i=name.indexOf(':'),mid=i<0?name:name.slice(0,i),acc=i<0?'':name.slice(i+1);
    if(mid==='lic'||!LIC.vencido(mid))return true;
    if((LIC.LECTURA[mid]||[]).includes(acc))return true;
    if(!callado)CX.sheet('lic:muro',{id:mid});
    return false;
  }
};
/* el kernel consulta esto para saber si un módulo puede funcionar */
CX.ent=id=>{const e=LIC.estado(id);return {ok:e!=='vencida'||LIC.AL_VENCER==='lectura',estado:e,lectura:e==='vencida'}};
CX.guard=name=>LIC.permite(name);
CX.actGuard=name=>LIC.permite(name);
/* para los agregados de un módulo a pantallas de la base: sin suscripción se saltean, la base sigue */
CX.puede=name=>LIC.permite(name,true);

CX.def('lic',{
  name:'Suscripción',core:true,
  slots:{'hoy.top':()=>LIC.chip()},
  panel:[{sec:'pie',head:'El proyecto',title:'Prueba, pago único y suscripción',p:'lic:home',sub:()=>LIC.paid().length?LIC.resumen():'Hoy todos los módulos son gratuitos'}],
  pages:{
    home:{view(){
      const p=LIC.paid();
      return CX.head('Prueba, pago único y suscripción')+`<div class="banner"><b>Tu producto: ${esc(LIC.producto().txt)}</b><br>${LIC.resumen()}</div>`+LIC.planes()+
      `<h3 class="sec">Tus módulos</h3>`+(
        p.length
          ?p.map(m=>CX.item('x:noop',{},esc(m.name),LIC.etiqueta(m.id))).join('')
          :`<div class="banner">Por ahora todos los módulos son gratuitos.</div>`
      )+`<p class="mut">Si la prueba o la suscripción terminan, <b>tus datos no se borran ni se bloquean</b>: siguen en tu dispositivo y los podés ver, imprimir y exportar en la copia de seguridad. Solo dejás de cargar datos nuevos en los módulos pagos y el modo nube deja de sincronizar.</p>`+LIC.comprar()+`<h3 class="sec">¿Tenés un código?</h3>${LIC.form()}`;
    }}
  },
  sheets:{
    bienvenida(){
      return `<h1 class="sm">${LIC.producto().t==='demo'?`Demo: tenés ${LIC.diasPrueba()} días para probar todo`:esc(LIC.producto().txt)}</h1>
      <p class="sub">Durante la prueba gratis podés usar todos los módulos. El modo nube es parte de la suscripción. Después elegís cómo seguir:</p>
      ${LIC.planes()}<button style="width:100%;margin-top:10px" data-act="x:close">Entendido</button>`;
    },
    muro(a){
      const m=a&&a.id&&CX.mods[a.id];
      const nube=a&&a.id==='nube';
      return `<h1 class="sm">${m?esc(m.name)+': ':''}${nube?'necesita la suscripción':'solo lectura'}</h1>
      <p class="sub">${nube&&LIC.ents.all?'Tu pago único cubre el modo local; el modo nube es parte de la suscripción':LIC.ents.hasta?'Tu suscripción venció':nube?(LIC.ents.nube?'Tu prueba del modo nube terminó':'El modo nube es parte de la suscripción'):'Tu prueba gratis terminó'}. Tus datos están intactos: los podés ver, imprimir y exportar, y salen en la copia de seguridad.${nube?'':' Para cargar datos nuevos acá, elegí un plan.'}</p>
      ${LIC.planes()}${LIC.comprar()}${LIC.form()}
      <div class="btns" style="margin-top:14px"><button class="sec" data-act="x:export">Exportar mi copia</button><button class="sec" data-act="x:close">Cerrar</button></div>`;
    }
  },
  acts:{noop(){},pedirnube(){location.href=LIC.pedirNube()}},
  forms:{
    async code(v,f){
      const code=v.code.replace(/\s+/g,'');
      const info=await DON.check(code);
      if(!info||!['lic','mod','sus'].includes(info.t)){f.querySelector('#licerr').textContent='El código no es válido. Copialo completo, sin espacios de más.';return}
      if(info.t==='sus'&&info.h<today()){f.querySelector('#licerr').textContent=`Ese código venció el ${LIC.fecha(info.h)}. Pedí el de este período.`;return}
      const l=S.x.lic;l.codes=[...new Set([...(l.codes||[]),code])];l.name=info.n||l.name||'';l.at=today();
      await LIC.verify();CX.ui.modal=null;
      await save();render();toast(info.t==='sus'?`Suscripción activa hasta el ${LIC.fecha(info.h)}. ¡Gracias!`:info.t==='lic'?'Pago único activado: todos los módulos en modo local. ¡Gracias!':'Código activado. ¡Gracias!');
    }
  },
  async boot(){
    S.x.lic=S.x.lic||{};
    await LIC.verify();LIC.startTrials();
  }
});
CX.listen('mods',()=>{try{LIC.startTrials()}catch(_){}});
CX.listen('ready',async()=>{
  const l=S.x.lic;if(!LIC.paid().length||l.avisado===today())return;
  const p=LIC.plan();
  const msg=p==='prueba'&&LIC.diasPrueba()<=LIC.AVISO_DIAS?`Te quedan ${LIC.diasPrueba()} días de prueba. Planes en Panel.`
    :p==='suscripcion'&&daysBetween(today(),LIC.ents.hasta)<=LIC.AVISO_DIAS?`Tu suscripción vence el ${LIC.fecha(LIC.ents.hasta)}. Renovala en Panel.`
    :LIC.planNube()==='gracia'?`Tu suscripción venció. Quedan ${LIC.diasGracia()} días para renovarla sin cortes.`
    :p==='vencida'?'Los módulos pagos están en solo lectura. Tus datos siguen intactos.':'';
  if(msg){l.avisado=today();await save();toast(msg)}
});
/* la primera vez, se explican la prueba y los dos planes */
CX.listen('ready',async()=>{
  const l=S.x.lic;if(!LIC.paid().length||l.vioPlanes||CX.ui.modal)return;
  l.vioPlanes=today();await save();CX.sheet('lic:bienvenida',{});
});
/* Modo online sin suscripción: deja de sincronizar, salvo para traer los datos a un dispositivo vacío. */
CX.listen('ready',()=>{
  if(typeof NUBE==='undefined'||NUBE._licWrap)return;
  const orig=NUBE.sync.bind(NUBE);NUBE._licWrap=true;
  NUBE.sync=function(...a){
    if(LIC.vencido('nube')&&S&&S.patients&&S.patients.length){NUBE.set('off','Sin suscripción: la sincronización está en pausa. Tus datos siguen en este dispositivo.');return Promise.resolve()}
    return orig(...a);
  };
});
