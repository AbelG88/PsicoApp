'use strict';
/* Licencias por módulo.
   - La base (agenda + pacientes) es siempre gratis y nunca se bloquea.
   - Cada módulo declara tier:'free' (hoy todos) o tier:'paid'. Uno 'paid' funciona con:
       · una prueba (trial días, por defecto 30) que arranca la primera vez que se usa, o
       · un código firmado: t:'mod' con m:['cobros','os'] (módulos sueltos) o t:'lic' (todos).
   - Sin prueba ni código el módulo se oculta y no acepta datos nuevos; sus datos siguen guardados
     y salen en las copias de seguridad. Nada se borra.
   - Los códigos se validan sin internet con la clave pública (mismo mecanismo que los aportes).
   Limitación asumida: los datos viven en el dispositivo del usuario, así que un usuario técnico puede
   saltearse el control. Es una licencia de confianza, no un candado.
   Para cobrar un módulo: poner tier:'paid' (y opcionalmente price/trial) en su CX.def. */
const LIC={
  TRIAL_DIAS:30,
  AVISO_DIAS:7,
  PRECIO:'',            /* texto general a mostrar, ej. 'Desde ARS 8.000'; vacío = no se muestra */
  LINK_PAGO:'',         /* link de pago; vacío = se pide por contacto */
  ents:{all:false,mods:new Set()},
  async verify(){
    LIC.ents={all:false,mods:new Set()};
    const l=S&&S.x&&S.x.lic;if(!l)return;
    for(const c of new Set([...(l.codes||[]),...(l.code?[l.code]:[])])){
      const info=await DON.check(c);if(!info)continue;
      if(info.t==='lic')LIC.ents.all=true;
      else if(info.t==='mod')for(const id of [].concat(info.m||[]))LIC.ents.mods.add(id);
    }
  },
  paid:()=>CX.order.map(i=>CX.mods[i]).filter(m=>!m.core&&m.tier==='paid'),
  /* la prueba de cada módulo arranca la primera vez que está prendido */
  startTrials(){
    const l=S.x.lic;l.mt=l.mt||{};
    for(const m of LIC.paid())if(!l.mt[m.id]&&CX.own(m.id))l.mt[m.id]=today();
  },
  dias(id){const m=CX.mods[id],s=(S.x.lic.mt||{})[id],n=m.trial||LIC.TRIAL_DIAS;return s?Math.max(0,n-daysBetween(s,today())):n},
  estado(id){
    const m=CX.mods[id];if(!m||m.core||m.tier!=='paid')return 'incluido';
    if(LIC.ents.all||LIC.ents.mods.has(id))return 'licencia';
    return LIC.dias(id)>0?'prueba':'vencida';
  },
  etiqueta(id){
    const e=LIC.estado(id);
    return e==='licencia'?'<span class="ok">Licencia activa</span>':e==='prueba'?`Prueba: quedan ${LIC.dias(id)} días`:e==='vencida'?'<span class="err">Prueba terminada</span>':'Gratis';
  },
  comprar(){
    return LIC.LINK_PAGO
      ?`<a class="btn" target="_blank" rel="noopener" href="${LIC.LINK_PAGO}">Conseguir un código${LIC.PRECIO?' · '+esc(LIC.PRECIO):''}</a>`
      :`<p class="mut">${LIC.PRECIO?esc(LIC.PRECIO)+'. ':''}Para obtener tu código escribí a <b>${esc(LEGAL.CONTACTO)}</b>.</p>`;
  },
  form(){
    return `<form data-form="x:lic:code"><textarea name="code" rows="3" class="keep" placeholder="Pegá acá tu código (empieza con CX1.)" required></textarea><p class="err" id="licerr"></p><button style="width:100%">Activar código</button></form>`;
  }
};
/* el kernel consulta esto para saber si un módulo puede funcionar */
CX.ent=id=>{const e=LIC.estado(id);return {ok:e!=='vencida',estado:e}};

CX.def('lic',{
  name:'Licencias',core:true,
  panel:[{sec:'pie',head:'El proyecto',title:'Licencias de módulos',p:'lic:home',sub:()=>{
    const p=LIC.paid();
    if(!p.length)return 'Hoy todos los módulos son gratuitos';
    const v=p.filter(m=>LIC.estado(m.id)==='vencida').length;
    return v?`<span class="err">${v} módulo${v>1?'s':''} sin licencia</span>`:'<span class="ok">Todo al día</span>';
  }}],
  pages:{
    home:{view(){
      const p=LIC.paid();
      return CX.head('Licencias de módulos')+`<p class="sub">La base (agenda y pacientes) es gratis y nunca se bloquea. Los módulos se activan con una prueba o con un código.</p>`+(
        p.length
          ?p.map(m=>CX.item('x:noop',{},esc(m.name),LIC.etiqueta(m.id))).join('')
          :`<div class="banner">Por ahora todos los módulos son gratuitos. Si más adelante alguno pasa a ser de pago, se avisa acá y tus datos siguen siendo tuyos.</div>`
      )+LIC.comprar()+`<h3 class="sec">¿Tenés un código?</h3>${LIC.form()}`;
    }}
  },
  sheets:{
    muro(a){
      const m=a&&a.id&&CX.mods[a.id];
      return `<h1 class="sm">${m?esc(m.name)+': ':''}necesita licencia</h1>
      <p class="sub">La prueba de este módulo terminó. Tus datos están intactos y salen en la copia de seguridad. Para volver a usarlo necesitás un código.</p>
      ${LIC.comprar()}${LIC.form()}
      <div class="btns" style="margin-top:14px"><button class="sec" data-act="x:export">Exportar mi copia</button><button class="sec" data-act="x:close">Cerrar</button></div>`;
    }
  },
  acts:{noop(){}},
  forms:{
    async code(v,f){
      const code=v.code.replace(/\s+/g,'');
      const info=await DON.check(code);
      if(!info||(info.t!=='lic'&&info.t!=='mod')){f.querySelector('#licerr').textContent='El código no es válido. Copialo completo, sin espacios de más.';return}
      const l=S.x.lic;l.codes=[...new Set([...(l.codes||[]),code])];l.name=info.n||l.name||'';l.at=today();
      await LIC.verify();CX.ui.modal=null;
      await save();render();toast('Código activado. ¡Gracias!');
    }
  },
  async boot(){
    S.x.lic=S.x.lic||{};
    await LIC.verify();LIC.startTrials();
  }
});
CX.listen('mods',()=>{try{LIC.startTrials()}catch(_){}});
CX.listen('ready',async()=>{
  const l=S.x.lic;
  for(const m of LIC.paid()){
    if(LIC.estado(m.id)==='prueba'&&LIC.dias(m.id)<=LIC.AVISO_DIAS&&l.avisado!==today()){
      l.avisado=today();await save();
      toast(`Te quedan ${LIC.dias(m.id)} días de prueba de "${m.name}". Licencias en Panel.`);break;
    }
  }
});
