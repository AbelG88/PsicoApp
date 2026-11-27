const L=require('./lib');
(async()=>{
const srv=await L.serve(8124),b=await L.launch(),errs=[];const p=await L.page(b,errs);
const ok=(c,m)=>{console.log((c?'  ok  ':'  FAIL ')+m);if(!c)process.exitCode=1};
const txt=async()=>p.evaluate(()=>document.getElementById('app').innerText);
const has=async x=>(await txt()).toLowerCase().includes(x.toLowerCase());
const click=async(sel,t)=>p.evaluate((sel,t)=>{const els=[...document.querySelectorAll(sel)].filter(e=>!t||e.innerText.trim().includes(t));const e=els[els.length-1];if(!e)return false;e.click();return true},sel,t);
const fill=(sel,v)=>p.evaluate((sel,v)=>{const e=document.querySelector(sel);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},sel,v);
const submit=async sel=>{await p.evaluate(sel=>document.querySelector(sel).requestSubmit(),sel);await L.sleep(700)};
await p.goto('http://localhost:8124/');await L.sleep(500);
ok(!(await p.$('[data-act="x:ayuda:ctx"]')),'sin botón ? con la app bloqueada');
await p.evaluate(()=>{const c=document.querySelector('input[name=legal]');if(c)c.checked=true});
await submit('form[data-form=unlock]');await L.sleep(1000);
ok(!(await p.$('[data-act="x:ayuda:ctx"]')),'sin botón ? durante el alta de profesión');
await click('[data-act="x:panel:prof"]','Medicina');await fill('.gate input[name=name]','Dra. Prueba');
await submit('form[data-form="x:panel:inicio"]');
ok(await has('Hoy')&&!!(await p.$('[data-act="x:ayuda:ctx"]')),'botón ? en Hoy');
// ayuda contextual
await click('[data-act="x:ayuda:ctx"]');await L.sleep(200);
ok(await p.evaluate(()=>!!document.querySelector('.sheet')&&document.querySelector('.sheet').innerText.includes('agenda')||document.querySelector('.sheet').innerText.includes('Agendar')),'ayuda contextual de Hoy');
await click('[data-act="x:ayuda:todo"]');await L.sleep(300);
ok(await has('Hoy: agenda y turnos'),'"Ver en el manual" abre el tema');
// pestañas
await click('nav button','Plata');await L.sleep(200);
await click('[data-act="x:ayuda:ctx"]');await L.sleep(200);
ok(await p.evaluate(()=>document.querySelector('.sheet h1').innerText==='Cobros y deudas'),'? en Plata → Cobros y deudas');
await click('[data-act="x:close"]');
await click('nav button','Pacientes');await click('[data-act="x:ayuda:ctx"]');await L.sleep(200);
ok(await p.evaluate(()=>document.querySelector('.sheet h1').innerText==='Pacientes'),'? en Pacientes');
await click('[data-act="x:close"]');
// panel
await click('nav button','Hoy');await L.sleep(200);await click('[data-act="aj"]');await L.sleep(300);
ok(await has('Manual de uso y ayuda'),'Panel muestra "Manual de uso y ayuda"');
await click('.item','Manual de uso y ayuda');await L.sleep(300);
ok(await p.evaluate(()=>document.querySelectorAll('#ayres .item').length)===14,'14 temas en la lista');
ok(await has('Para empezar'),'lista "Para empezar" visible');
ok(!(await p.$('[data-act="x:ayuda:ctx"]')),'sin ? dentro del manual');
// buscador
await fill('#ayq','factura');
ok(await p.evaluate(()=>[...document.querySelectorAll('#ayres .item')].some(e=>e.innerText.includes('Facturación'))),'buscar "factura" encuentra Facturación');
await fill('#ayq','Cobró');
ok(await p.evaluate(()=>[...document.querySelectorAll('#ayres .item')].some(e=>e.innerText.includes('Cobros'))),'búsqueda sin tildes/mayúsculas');
await fill('#ayq','zzzxx');
ok(await has('No encontramos ese tema'),'sin resultados');
await fill('#ayq','');
// recorrer todos los temas
const ids=await p.evaluate(()=>AY.T.map(t=>t.id));
let bad=[];
for(const id of ids){await p.evaluate(id=>CX.go('ayuda:tema',{id}),id);await L.sleep(60);
  const t=await txt();if(t.includes('${'))bad.push(id+':${');if(t.length<120)bad.push(id+':vacío');}
ok(bad.length===0,'los '+ids.length+' temas se abren sin placeholders sueltos'+(bad.length?' '+bad:''));
await p.evaluate(()=>CX.go('ayuda:tema',{id:'faq'}));await L.sleep(100);
ok(await has('abel.edgardo.garcia.88@gmail.com'),'contacto en problemas frecuentes');
// navegación anterior/siguiente
await click('button','›');await L.sleep(200);
ok(await p.evaluate(()=>CX.page().id==='ayuda:tema'),'siguiente tema navega');
// impresión
const popup=new Promise(r=>b.once('targetcreated',r));
await p.evaluate(()=>CX.go('ayuda:home'));await L.sleep(100);
await click('button','Imprimir o guardar');
const t=await Promise.race([popup,L.sleep(2000)]);
ok(!!t,'imprimir abre el documento');
if(t&&t.page){const pg=await t.page();await L.sleep(300);const h=await pg.evaluate(()=>document.body.innerText);
  ok(h.includes('Manual de uso')&&h.includes('Facturación y reportes')&&h.includes('Problemas frecuentes'),'el manual impreso trae todos los temas');
  ok(!h.includes('Sin cobros')&&!/Dra\. Prueba/.test(h),'sin datos del consultorio en el manual impreso')}
// pasos de arranque se tildan
await p.evaluate(()=>{S.patients.push({id:'x1',name:'Ana',phone:'',fee:100});});
await p.evaluate(()=>CX.go('ayuda:home'));await L.sleep(100);
ok((await txt()).includes('✓ Cargá tu primer paciente'),'paso "primer paciente" se tilda solo');
ok(errs.length===0,'sin errores de consola'+(errs.length?': '+errs.join(' | '):''));
await b.close();srv.close();
})();
