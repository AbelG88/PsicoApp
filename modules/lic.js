'use strict';
/* Prueba y suscripción (PROTOTIPO, rama prueba-y-suscripcion).
   - La base (agenda + pacientes) y la historia clínica son siempre gratis y nunca se bloquean.
   - Toda la app arranca con una PRUEBA de LIC.TRIAL_DIAS días desde el primer uso (S.x.lic.inicio):
     en ese tiempo funcionan todos los módulos y el modo online.
   - Después, los módulos tier:'paid' y el modo online necesitan una SUSCRIPCIÓN: un código firmado
     t:'sus' con fecha de vencimiento h:'AAAA-MM-DD' (se renueva con otro código). Tras vencer hay
     LIC.GRACIA_DIAS días de gracia con aviso.
   - Los códigos viejos t:'lic' (todo) y t:'mod' (módulos sueltos) siguen valiendo, sin vencimiento.
   - Sin prueba ni suscripción: con LIC.AL_VENCER='lectura' los módulos pagos quedan a la vista para
     ver, imprimir y exportar, pero no aceptan datos nuevos; el modo online deja de sincronizar
     (los datos ya están en el dispositivo). Con 'oculto', se ocultan como antes. Nada se borra nunca.
   - Los códigos se validan sin internet con la clave pública (mismo mecanismo que los aportes).
   Limitación asumida: los datos viven en el dispositivo del usuario, así que un usuario técnico puede
   saltearse el control. Es una licencia de confianza, no un candado.
   PENDIENTE DE DECISIÓN (Abel): días de prueba, precio, link de pago y qué pasa al vencer. */
const LIC={
  TRIAL_DIAS:30,
  AVISO_DIAS:7,
  GRACIA_DIAS:7,
  AL_VENCER:'lectura',
  PRECIO:'',            /* texto a mostrar, ej. 'ARS 9.000 por mes'; vacío = no se muestra */
  LINK_PAGO:'',         /* link de pago (Mercado Pago); vacío = se pide por contacto */
  /* acciones y formularios que se pueden usar en solo lectura (navegar, ver, imprimir, copiar, exportar;
     en el modo online, entrar, desconectarse, traer los datos y borrar la cuenta) */
  LECTURA:{
    cobros:['month','openrep','repback','repset','copymsg','csvrep'],
    os:['openfin','finback','csv','planilla','copyrec'],
    fac:['ver','copy','recprint','gmes','ryear','csv','gastos'],
    agenda:[],
    hc:['pac','abrir','docs','exp','const'],
    nube:['login','oauth','otp','salir','borrar','usarnube']
  },
  ents:{all:false,mods:new Set(),hasta:''},
  async verify(){
    LIC.ents={all:false,mods:new Set(),hasta:''};
    const l=S&&S.x&&S.x.lic;if(!l)return;
    for(const c of new Set([...(l.codes||[]),...(l.code?[l.code]:[])])){
      const info=await DON.check(c);if(!info)continue;
      if(info.t==='lic')LIC.ents.all=true;
      else if(info.t==='mod')for(const id of [].concat(info.m||[]))LIC.ents.mods.add(id);
      else if(info.t==='sus'&&/^\d{4}-\d{2}-\d{2}$/.test(info.h||'')&&info.h>LIC.ents.hasta)LIC.ents.hasta=info.h;
    }
  },
  paid:()=>CX.order.map(i=>CX.mods[i]).filter(m=>!m.core&&m.tier==='paid'),
  /* la prueba arranca el primer día de uso (para quien ya usaba la app, el día que llega esta versión) */
  startTrials(){const l=S.x.lic;if(!l.inicio)l.inicio=today()},
  diasPrueba(){const s=S.x.lic&&S.x.lic.inicio;return s?Math.max(0,LIC.TRIAL_DIAS-daysBetween(s,today())):LIC.TRIAL_DIAS},
  diasGracia(){return LIC.ents.hasta?Math.max(0,LIC.GRACIA_DIAS-daysBetween(LIC.ents.hasta,today())):0},
  /* estado general de la cuenta */
  plan(){
    if(LIC.ents.all)return 'licencia';
    const t=today(),h=LIC.ents.hasta;
    if(h&&t<=h)return 'suscripcion';
    if(h&&LIC.diasGracia()>0)return 'gracia';
    if(LIC.diasPrueba()>0)return 'prueba';
    return 'vencida';
  },
  estado(id){
    const m=CX.mods[id];if(!m||m.core||m.tier!=='paid')return 'incluido';
    if(LIC.ents.mods.has(id))return 'licencia';
    return LIC.plan();
  },
  vencido:id=>LIC.estado(id)==='vencida',
  fecha:d=>new Date(d+'T12:00').toLocaleDateString('es-AR'),
  resumen(){
    const p=LIC.plan();
    return p==='licencia'?'<span class="ok">Licencia completa activa</span>'
      :p==='suscripcion'?`<span class="ok">Suscripción activa hasta el ${LIC.fecha(LIC.ents.hasta)}</span>`
      :p==='gracia'?`<span class="err">Suscripción vencida el ${LIC.fecha(LIC.ents.hasta)}: quedan ${LIC.diasGracia()} días para renovarla</span>`
      :p==='prueba'?`Prueba gratis: quedan ${LIC.diasPrueba()} días`
      :`<span class="err">Prueba terminada: módulos en solo lectura</span>`;
  },
  etiqueta(id){
    const e=LIC.estado(id);
    return e==='licencia'?'<span class="ok">Licencia activa</span>':e==='suscripcion'?'<span class="ok">Suscripción</span>':e==='gracia'?`<span class="err">Renovar: ${LIC.diasGracia()} días</span>`:e==='prueba'?`Prueba: ${LIC.diasPrueba()} días`:e==='vencida'?(LIC.AL_VENCER==='lectura'?'<span class="err">Solo lectura</span>':'<span class="err">Sin suscripción</span>'):'Gratis';
  },
  comprar(){
    return LIC.LINK_PAGO
      ?`<a class="btn" target="_blank" rel="noopener" href="${LIC.LINK_PAGO}">Suscribirme${LIC.PRECIO?' · '+esc(LIC.PRECIO):''}</a><p class="mut">Después del pago te llega el código para pegar acá abajo.</p>`
      :`<p class="mut">${LIC.PRECIO?esc(LIC.PRECIO)+'. ':''}Para suscribirte escribí a <b>${esc(LEGAL.CONTACTO)}</b> y te mandamos el código.</p>`;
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
  panel:[{sec:'pie',head:'El proyecto',title:'Prueba y suscripción',p:'lic:home',sub:()=>LIC.paid().length?LIC.resumen():'Hoy todos los módulos son gratuitos'}],
  pages:{
    home:{view(){
      const p=LIC.paid();
      return CX.head('Prueba y suscripción')+`<div class="banner">${LIC.resumen()}</div>
      <p class="sub">La agenda, los pacientes y la historia clínica son gratis y nunca se bloquean. Durante la prueba podés usar todo. Después, la suscripción mantiene activos estos módulos y el modo online:</p>`+(
        p.length
          ?p.map(m=>CX.item('x:noop',{},esc(m.name),LIC.etiqueta(m.id))).join('')
          :`<div class="banner">Por ahora todos los módulos son gratuitos.</div>`
      )+`<p class="mut">Si no renovás, <b>tus datos no se borran ni se bloquean</b>: siguen en tu dispositivo, los podés ver, imprimir y exportar en la copia de seguridad. Solo dejás de cargar datos nuevos en esos módulos y el modo online deja de sincronizar.</p>`+LIC.comprar()+`<h3 class="sec">¿Tenés un código?</h3>${LIC.form()}`;
    }}
  },
  sheets:{
    muro(a){
      const m=a&&a.id&&CX.mods[a.id];
      return `<h1 class="sm">${m?esc(m.name)+': ':''}solo lectura</h1>
      <p class="sub">${LIC.ents.hasta?'Tu suscripción venció':'Tu prueba gratis terminó'}. Tus datos están intactos: los podés ver, imprimir y exportar, y salen en la copia de seguridad. Para cargar datos nuevos acá, activá la suscripción.</p>
      ${LIC.comprar()}${LIC.form()}
      <div class="btns" style="margin-top:14px"><button class="sec" data-act="x:export">Exportar mi copia</button><button class="sec" data-act="x:close">Cerrar</button></div>`;
    }
  },
  acts:{noop(){}},
  forms:{
    async code(v,f){
      const code=v.code.replace(/\s+/g,'');
      const info=await DON.check(code);
      if(!info||!['lic','mod','sus'].includes(info.t)){f.querySelector('#licerr').textContent='El código no es válido. Copialo completo, sin espacios de más.';return}
      if(info.t==='sus'&&info.h<today()){f.querySelector('#licerr').textContent=`Ese código venció el ${LIC.fecha(info.h)}. Pedí el de este período.`;return}
      const l=S.x.lic;l.codes=[...new Set([...(l.codes||[]),code])];l.name=info.n||l.name||'';l.at=today();
      await LIC.verify();CX.ui.modal=null;
      await save();render();toast(info.t==='sus'?`Suscripción activa hasta el ${LIC.fecha(info.h)}. ¡Gracias!`:'Código activado. ¡Gracias!');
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
  const msg=p==='prueba'&&LIC.diasPrueba()<=LIC.AVISO_DIAS?`Te quedan ${LIC.diasPrueba()} días de prueba. Suscripción en Panel.`
    :p==='suscripcion'&&daysBetween(today(),LIC.ents.hasta)<=LIC.AVISO_DIAS?`Tu suscripción vence el ${LIC.fecha(LIC.ents.hasta)}. Renovala en Panel.`
    :p==='gracia'?`Tu suscripción venció. Quedan ${LIC.diasGracia()} días para renovarla sin cortes.`
    :p==='vencida'?'Los módulos pagos están en solo lectura. Tus datos siguen intactos.':'';
  if(msg){l.avisado=today();await save();toast(msg)}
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
