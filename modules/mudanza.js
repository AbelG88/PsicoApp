/* ---------- Mudanza: Consultorio se mudó de dirección ----------
   Antes: https://abelg88.github.io/PsicoApp/   Ahora: https://orbita-consultorio.pages.dev/
   Los datos viven en el navegador y quedan atados a la dirección, así que hay que pasarlos.
   - En la dirección vieja: aviso en Hoy + botón "Pasar mis datos". Arma la copia cifrada
     (la misma de "Descargar copia") y se la manda a la dirección nueva por postMessage,
     solo a ese origen. Si no se puede (bloqueo de ventanas, app instalada), queda el camino a mano:
     descargar la copia y restaurarla en la dirección nueva.
   - En la dirección nueva (#mudanza): recibe la copia solo desde la dirección vieja y la restaura.
     Al abrir, pide una sola vez la clave de cifrado.
   - Quien entra a la dirección vieja sin datos va directo a la nueva. */
(function(){
const CFG=window.MUD_CFG||{};
const NUEVA=CFG.nueva||'https://orbita-consultorio.pages.dev';
const VIEJA=CFG.vieja||'https://abelg88.github.io';
const here=CFG.origin||location.origin;
const esVieja=here===VIEJA,esNueva=here===NUEVA;
const hayDatos=()=>!!localStorage.getItem(LS);
const mudado=()=>localStorage.getItem('cx_mudado');
const linkNueva=`<a href="${NUEVA}/" target="_blank" rel="noopener">${NUEVA.replace('https://','')}</a>`;

const MUD=window.MUD={NUEVA,VIEJA,esVieja,esNueva,
  /* dirección vieja: manda la copia a la nueva */
  async pasar(){
    /* la ventana se abre ya, con el toque (si no, el navegador la bloquea); la copia se arma mientras carga */
    const w=window.open(NUEVA+'/#mudanza','_blank');
    if(!w){CX.sheet('mud:manual',{why:'bloqueo'});return}
    let txt=null,listo=false,fin=false;
    const mandar=()=>{if(txt&&listo&&!fin)w.postMessage({t:'copia',txt},NUEVA)};
    const on=e=>{
      if(e.origin!==NUEVA||e.source!==w)return;
      const d=e.data||{};
      if(d.t==='listo'){listo=true;mandar()}
      else if(d.t==='ok'){fin=true;removeEventListener('message',on);localStorage.setItem('cx_mudado',today());CX.ui.modal=null;render()}
      else if(d.t==='no'){fin=true;removeEventListener('message',on);CX.sheet('mud:manual',{why:'no'})}
    };
    addEventListener('message',on);
    try{txt=await CX.backupBlob()}
    catch(e){fin=true;removeEventListener('message',on);try{w.close()}catch(_){}if(!(e&&e.message==='cancel'))alert('No se pudo armar la copia.');return}
    mandar();
    setTimeout(()=>{if(!fin){fin=true;removeEventListener('message',on);CX.sheet('mud:manual',{why:'tiempo'})}},MUD.ESPERA);
  },
  ESPERA:CFG.espera||30000,
  /* dirección nueva: espera la copia de la vieja */
  recibir(){
    const op=window.opener;
    if(!op){MUD.cartel('Abrí la dirección anterior y tocá “Pasar mis datos”, o restaurá una copia con “Ya tengo una copia”.',true);return}
    MUD.cartel('Recibiendo tus datos desde la dirección anterior…');
    let got=false,n=0;
    const on=async e=>{
      if(got||e.origin!==VIEJA||e.source!==op)return;
      const d=e.data||{};if(d.t!=='copia'||typeof d.txt!=='string')return;
      got=true;removeEventListener('message',on);
      const ask=hayDatos();
      if(ask&&!confirm('En esta dirección ya hay datos cargados. ¿Reemplazarlos por los que vienen de la dirección anterior?')){try{op.postMessage({t:'no'},VIEJA)}catch(_){}MUD.cartel('',false);return}
      const ok=await CX.restoreText(d.txt,false);
      try{op.postMessage({t:ok?'ok':'no'},VIEJA)}catch(_){}
      try{history.replaceState(null,'',location.pathname)}catch(_){}
      MUD.cartel(ok?'Tus datos llegaron. Escribí tu clave de cifrado una sola vez para abrirlos.':'',false);
    };
    addEventListener('message',on);
    const tick=setInterval(()=>{
      if(got||++n>40){clearInterval(tick);if(!got)MUD.cartel('No llegaron los datos. Volvé a la dirección anterior y tocá “Pasar mis datos” otra vez, o restaurá una copia.',true);return}
      try{op.postMessage({t:'listo'},VIEJA)}catch(_){}
    },700);
  },
  cartel(txt,keep){
    let el=document.getElementById('mudcartel');
    if(!txt){if(el)el.remove();return}
    if(!el){el=document.createElement('div');el.id='mudcartel';el.style.cssText='position:fixed;left:12px;right:12px;bottom:12px;z-index:60;padding:12px 14px;border-radius:12px;background:#1f3a5f;color:#fff;font-size:.95rem;box-shadow:0 4px 18px rgba(0,0,0,.25)';document.body.appendChild(el)}
    el.textContent=txt;
    if(!keep)setTimeout(()=>{if(el.textContent===txt)el.remove()},12000);
  }
};

CX.def('mud',{
  name:'Mudanza',core:true,order:1,
  slots:{'hoy.top':()=>{
    if(!esVieja)return '';
    return mudado()
      ?`<div class="box" style="margin:10px 0;border-left:4px solid #2e7d32"><b>Ya pasaste tus datos.</b> Usá Consultorio desde ${linkNueva}. Lo que cargues acá no se pasa solo.</div>`
      :`<div class="box" style="margin:10px 0;border-left:4px solid #c26a00"><b>Consultorio se mudó.</b> La nueva dirección es ${linkNueva}. Pasá tus datos ahí: lleva un minuto.
        <div class="xrow"><button class="pill" data-act="x:mud:pasar">Pasar mis datos</button><button class="pill ghost" data-act="x:mud:manual">Hacerlo a mano</button></div></div>`;
  }},
  sheets:{
    manual(m){
      const why=m.why==='bloqueo'?'<p class="err" style="text-align:left">El navegador no dejó abrir la nueva dirección.</p>'
        :m.why==='tiempo'?'<p class="err" style="text-align:left">La nueva dirección no respondió.</p>'
        :m.why==='no'?'<p class="err" style="text-align:left">Los datos no se pasaron.</p>':'';
      return `<h2>Pasar tus datos a mano</h2>${why}
      <ol style="padding-left:20px;text-align:left">
      <li>Tocá <b>Descargar copia</b> y guardala (Descargas, Drive o WhatsApp a vos mismo).</li>
      <li>Abrí ${linkNueva}.</li>
      <li>Tocá <b>Ya tengo una copia: restaurarla</b> y elegí ese archivo.</li>
      <li>Escribí tu clave de cifrado una sola vez.</li></ol>
      <div class="btns"><button type="button" data-act="x:mud:copia">Descargar copia</button><button type="button" class="sec" data-act="x:close">Volver</button></div>`;
    }
  },
  acts:{
    pasar(){MUD.pasar()},
    manual(){CX.sheet('mud:manual',{})},
    copia(){CX.backup(true)}
  }
});

/* dirección vieja sin datos: ir directo a la nueva */
if(esVieja&&!hayDatos()&&!CFG.noRedirect){location.replace(NUEVA+'/');return}
/* dirección nueva abierta para recibir */
if(esNueva&&location.hash==='#mudanza')MUD.recibir();
})();
