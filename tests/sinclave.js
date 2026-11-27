/* Modo sin clave: entrar directo, persistir, poner/quitar clave, copia portable, recordatorio */
const L=require('./lib');
(async()=>{
const srv=await L.serve(8126),b=await L.launch(),errs=[];const p=await L.page(b,errs);
const ok=(c,m)=>{console.log((c?'  ok  ':'  FAIL ')+m);if(!c)process.exitCode=1};
p._answer='copia-clave-1';
const txt=()=>p.evaluate(()=>document.getElementById('app').innerText);
const sleep=L.sleep;
const submit=async sel=>{await p.evaluate(sel=>document.querySelector(sel).requestSubmit(),sel);await sleep(900)};
const click=(sel,t)=>p.evaluate((sel,t)=>{const e=[...document.querySelectorAll(sel)].filter(e=>!t||e.innerText.includes(t)).pop();if(e)e.click();return !!e},sel,t);
await p.goto('http://localhost:8126/');await sleep(600);
ok((await txt()).includes('Empezar'),'primera pantalla ofrece Empezar');
ok(!!(await p.$('details')),'y ofrece proteger con clave');
await p.evaluate(()=>{const c=document.querySelector('input[name=legal]');if(c)c.checked=true});
await submit('form[data-form=unlock]');await sleep(900);
await p.evaluate(()=>{document.querySelector('.gate input[name=name]').value='Dra. Sin Clave'});
await p.evaluate(()=>{const b=document.querySelector('[data-act="x:panel:prof"]');b&&b.click()});await sleep(200);
await submit('form[data-form="x:panel:inicio"]');
ok((await txt()).includes('Hoy'),'entró sin pedir clave');
const raw=await p.evaluate(()=>JSON.parse(localStorage.getItem('consultorio_v1')));
ok(raw.mode==='device'&&!raw.salt&&!!raw.ct,'se guarda en modo dispositivo (sin sal), cifrado');
ok(!JSON.stringify(raw).includes('Sin Clave'),'el contenido no queda legible');
await p.evaluate(async()=>{S.patients.push({id:'p1',name:'Ana Prueba',fee:1000,phone:''});await save()});
// recarga: entra sola con los datos
await p.reload();await sleep(1200);
ok((await txt()).includes('Hoy')&&await p.evaluate(()=>S&&S.patients.length===1),'al recargar abre directo y conserva los datos');
ok(!(await p.$('input[type=password]')),'no pide clave');
// el bloqueo por inactividad no aplica
ok(await p.evaluate(()=>{hiddenAt=Date.now()-3600e3;document.dispatchEvent(new Event('visibilitychange'));return !ui.locked}),'sin clave no se bloquea por tiempo');
// recordatorio de copia
await p.evaluate(()=>{S.settings.bkSince=addDays(today(),-3);S.settings.lastBackup='';render()});
ok((await txt()).includes('Todavía no hiciste ninguna copia'),'recordatorio de copia (nunca hizo una)');
await click('[data-act="bksnooze"]');await sleep(200);
ok(!(await txt()).includes('Todavía no hiciste ninguna copia'),'"Recordármelo mañana" lo oculta');
await p.evaluate(()=>{S.settings.bkSnooze='';S.settings.lastBackup=addDays(today(),-8);render()});
ok((await txt()).includes('Hace 8 días'),'recordatorio semanal (8 días)');
// copia portable: pide clave de la copia y NO guarda el blob del dispositivo
p._dialogs=[];
const blob=await p.evaluate(async()=>{await CX.go('panel:copia');return await CX.backupBlob()});
ok((p._dialogs||[]).some(m=>m.includes('clave para esta copia')),'la copia pide una clave propia');
const bk=JSON.parse(blob);ok(bk.core.v===1&&!!bk.core.salt,'la copia es portable (con sal)');
// poner clave
await p.evaluate(()=>{ui.modal={t:'pass'};render()});
await p.evaluate(()=>{const f=document.querySelector('form[data-form=pass]');f.p.value='clave-larga-1';f.p2.value='clave-larga-1';f.requestSubmit()});await sleep(1200);
const r2=await p.evaluate(()=>JSON.parse(localStorage.getItem('consultorio_v1')));
ok(r2.v===1&&!!r2.salt,'al poner clave pasa a modo con clave');
await p.reload();await sleep(900);
ok(!!(await p.$('input[type=password]')),'con clave vuelve a pedirla al abrir');
await p.evaluate(()=>{});
await p.type('input[name=p]','clave-larga-1');await submit('form[data-form=unlock]');await sleep(900);
ok(await p.evaluate(()=>!ui.locked&&S.patients.length===1),'entra con la clave y conserva los datos');
// quitar clave
await p.evaluate(()=>{ui.modal={t:'nopass'};render()});
await p.evaluate(()=>{const f=document.querySelector('form[data-form=nopass]');f.p.value='mala-clave-9';f.requestSubmit()});await sleep(600);
ok((await txt()).includes('Clave incorrecta'),'quitar clave exige la clave correcta');
await p.evaluate(()=>{const f=document.querySelector('form[data-form=nopass]');f.p.value='clave-larga-1';f.requestSubmit()});await sleep(1200);
const r3=await p.evaluate(()=>JSON.parse(localStorage.getItem('consultorio_v1')));
ok(r3.mode==='device','quitar clave vuelve al modo dispositivo');
await p.reload();await sleep(1200);
ok(await p.evaluate(()=>!ui.locked&&S.patients.length===1),'y abre directo de nuevo');
// llave borrada: mensaje claro
await p.evaluate(()=>new Promise(r=>{const q=indexedDB.deleteDatabase('consultorio_dk');q.onsuccess=q.onerror=q.onblocked=r}));
await p.reload();await sleep(1200);
ok((await txt()).includes('No se pueden abrir los datos'),'sin la llave muestra cómo recuperarse (restaurar copia)');
ok(errs.filter(e=>!/nokey/.test(e)).length===0,'sin errores de consola'+(errs.length?': '+errs.join(' | '):''));
await b.close();srv.close();
})();
