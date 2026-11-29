/* Módulos: la base funciona sola; cobros y os se prenden/apagan, con dependencias.
   Uso: CX_PRIV=... CX_PUB=... node modulos.js */
const L=require('./lib');
(async()=>{
const srv=await L.serve(),b=await L.launch(),errs=[];const p=await L.page(b,errs);
const ok=(c,m)=>{console.log((c?'  ok  ':'  FAIL ')+m);if(!c)process.exitCode=1};
const ev=(f,a)=>p.evaluate(f,a);
const fill=(sel,v)=>ev(([sel,v])=>{const e=document.querySelector(sel);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},[sel,v]);
const submit=async sel=>{await ev(sel=>document.querySelector(sel).requestSubmit(),sel);await L.sleep(600)};
const click=async(sel,t)=>{await ev(([sel,t])=>{const e=[...document.querySelectorAll(sel)].filter(e=>!t||e.innerText.includes(t)).pop();if(e)e.click()},[sel,t]);await L.sleep(300)};
const txt=()=>ev(()=>document.getElementById('app').innerText);
await p.goto('http://localhost:8123/');await L.sleep(500);
await fill('input[name=p]','clave-larga-1');await fill('input[name=p2]','clave-larga-1');
await ev(()=>{for(const c of document.querySelectorAll('input[name=legal]'))c.checked=true});
await submit('form[data-form=unlock]:has(input[name=p])');await L.sleep(800);
await click('[data-act="x:panel:prof"]','Fonoaudiología');
await fill('.gate input[name=name]','Lic. Prueba');
await submit('form[data-form="x:panel:inicio"]');
ok((await txt()).includes('Hoy'),'entra a Hoy');

// contrato de cada módulo
ok(await ev(()=>CX.order.every(i=>{const m=CX.mods[i];return m.name&&Array.isArray(m.deps)&&['free','paid'].includes(m.tier||'free')})),'todos los módulos cumplen el contrato (nombre, deps, tier)');
ok(await ev(()=>CX.mods.os.deps.includes('cobros')&&CX.mods.fac.deps.includes('cobros')),'os y fac dependen de cobros');

// paciente con todo prendido
await click('nav button','Pacientes');await click('.fab');
ok(await ev(()=>!!document.querySelector('input[name=fee]')),'con Cobros: el alta pide honorario');
await fill('input[name=name]','Ana Base');await fill('input[name=fee]','1000');
await submit('form[data-form=pat]');
ok(await ev(()=>S.patients.length===1&&S.patients[0].fee===1000),'paciente creado con honorario');

// apagar cobros arrastra a os y fac
const ch=await ev(()=>CX.setMod('cobros',false));
ok(ch.includes('os')&&await ev(()=>!CX.on('os')&&!CX.on('fac')&&!CX.on('cobros')),'apagar Cobros apaga Obras sociales y Facturación');
await ev(async()=>{await save();ui.tab='hoy';render()});
ok(await ev(()=>![...document.querySelectorAll('nav button')].some(b=>b.textContent.includes('Plata'))),'sin Cobros: no hay pestaña Plata');
await click('nav button','Pacientes');await click('.fab');
ok(await ev(()=>!document.querySelector('input[name=fee]')&&!document.querySelector('[name=os]')),'sin Cobros: el alta no pide honorario ni obra social');
await fill('input[name=name]','Beto Solo Agenda');
await submit('form[data-form=pat]');
ok(await ev(()=>S.patients.length===2),'sin Cobros: la base sigue creando pacientes');
ok(await ev(()=>S.patients[0].fee===1000),'los datos de cobros no se borran al apagar');

// prender os arrastra cobros
const ch2=await ev(()=>CX.setMod('os',true));
ok(ch2.includes('cobros')&&await ev(()=>CX.on('cobros')&&CX.on('os')),'prender Obras sociales prende Cobros');
await ev(async()=>{await save();ui.tab='plata';render()});
ok((await txt()).length>20&&!errs.length,'pestaña Plata vuelve a renderizar');

// solo cobros (os apagado)
await ev(()=>CX.setMod('os',false));await ev(async()=>{await save();ui.tab='pac';render()});
await click('.fab');
ok(await ev(()=>!!document.querySelector('input[name=fee]')&&!document.querySelector('[name=os]')),'Cobros sin Obras sociales: honorario sí, obra social no');

// eliminar paciente: pide el nombre
await ev(async()=>{CX.ui.stack=[];ui.tab='pac';ui.pid=S.patients[1].id;ui.modal={t:'pat',id:S.patients[1].id};render()});
const n0=await ev(()=>S.patients.length);
p._answer='otro nombre';await click('[data-act=delpat]');
ok(await ev(n=>S.patients.length===n,n0),'eliminar con nombre incorrecto no borra');
await ev(()=>{ui.modal={t:'pat',id:S.patients[1].id};render()});
p._answer=await ev(()=>S.patients[1].name);await click('[data-act=delpat]');await L.sleep(300);
ok(await ev(n=>S.patients.length===n-1,n0),'eliminar escribiendo el nombre correcto borra');
p._answer=undefined;

// honorario precargado: paciente nuevo propone el último valor
await ev(()=>{CX.ui.stack=[];ui.modal={t:'pat'};render()});
ok(await ev(()=>{const f=document.querySelector('input[name=fee]');return !!f&&+f.value===1000}),'alta nueva propone el último honorario');
await ev(()=>{ui.modal={t:'pat',id:S.patients[0].id};render()});
ok(await ev(()=>+document.querySelector('input[name=fee]').value===S.patients[0].fee),'editar muestra el honorario del paciente');
await ev(()=>{ui.modal=null;CX.ui.modal=null;render()});
// HC: frases propias
await ev(()=>{S.x.mods.hc=true;CX.emit&&CX.emit('mods');ui.modal=null;CX.ui.modal=null;render()});
await ev(()=>CX.sheet('hc:nota',{pid:S.patients[0].id,date:today(),time:''}));await L.sleep(300);
ok(await ev(()=>!!document.querySelector('[data-act="x:hc:savephr"]')),'nota: botón Guardar como frase');
await fill('textarea[data-hcsec]','Paciente refiere mejoría. Se trabaja en regulación emocional.');
await ev(()=>{const t=document.querySelector('textarea[data-hcsec]');t.focus();t.setSelectionRange(t.value.length,t.value.length)});
const nf0=await ev(()=>HC.phr().length);
await click('[data-act="x:hc:savephr"]');
ok(await ev(n=>HC.phr().length===n+1&&HC.phr().includes('Se trabaja en regulación emocional.'),nf0),'guarda la última oración como frase');
await click('[data-act="x:hc:savephr"]');
ok(await ev(n=>HC.phr().length===n+1,nf0),'no duplica frases');
await ev(()=>{const i=HC.phr().indexOf('Se trabaja en regulación emocional.');document.querySelector('[data-act="x:hc:phr"][data-i="'+i+'"]').click()});
ok(await ev(()=>CX.cfg('hc').phrUse['Se trabaja en regulación emocional.']===1),'cuenta el uso de la frase');
await ev(()=>{CX.ui.modal=null;render()});
// el botón de ayuda no tapa nada del encabezado (Hoy, Plata, Pacientes y ficha)
for(const [nom,fn] of [['Hoy',()=>{ui.pid=null;ui.tab='hoy'}],['Plata',()=>{ui.pid=null;ui.tab='plata'}],['Pacientes',()=>{ui.pid=null;ui.tab='pac'}],['ficha',()=>{ui.tab='pac';ui.pid=S.patients[0].id}]]){
  await ev(f=>{CX.ui.stack=[];ui.modal=null;CX.ui.modal=null;eval('('+f+')()');render()},fn.toString());await L.sleep(300);
  ok(await ev(()=>{const h=document.querySelector('#app [data-act="x:ayuda:ctx"]');if(!h)return false;const a=h.getBoundingClientRect();
    return ![...document.querySelectorAll('#app .top button, #app .top a')].filter(b=>b!==h).some(b=>{const c=b.getBoundingClientRect();return !(a.right<=c.left||a.left>=c.right||a.bottom<=c.top||a.top>=c.bottom)})}),'ayuda no tapa botones del encabezado: '+nom);
}
// WhatsApp en la ficha: solo si el teléfono sirve
await ev(()=>{S.patients[0].phone='11 2345 6789';ui.modal=null;CX.ui.modal=null;ui.pid=S.patients[0].id;ui.tab='pac';render()});
ok(await ev(()=>!!document.querySelector('a[href^="https://wa.me/549"]')),'ficha: botón WhatsApp con teléfono válido');
await ev(()=>{S.patients[0].phone='';render()});
ok(await ev(()=>!document.querySelector('a[href^="https://wa.me/"]')),'ficha: sin teléfono no hay botón WhatsApp');

// Panel → Módulos
await ev(async()=>{CX.ui.stack=[];ui.tab='hoy';render();await CX.go('panel:mods')}).catch(()=>{});
const t=await txt();
ok(t.includes('Agenda y pacientes')&&t.includes('Necesita'),'Panel → Módulos muestra la base y las dependencias');
ok(!errs.length,'sin errores de consola');
if(errs.length)console.log(errs.slice(0,5));
await b.close();srv.close&&srv.close();
})();
