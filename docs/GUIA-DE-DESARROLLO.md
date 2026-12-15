# Guía de desarrollo

Cómo trabajar en el código sin romper nada.

## 1. Estructura del repositorio

```
index.html            base: utilidades, cifrado, estado, Hoy, Pacientes, ajustes
modules/              kernel.js y un archivo por módulo
sw.js                 service worker (caché y modo sin conexión)
manifest.webmanifest  datos de instalación como app
icon*.png / icon.svg  íconos
vendor/               cliente de Supabase (MIT)
supabase/schema.sql   tabla y políticas del modo online
tools/codigos.html    generador local de códigos firmados
tests/                pruebas de punta a punta en Chrome sin interfaz
docs/                 esta documentación
```

No hay `package.json` en la raíz ni compilación: **se edita y se publica**. (`tests/` sí tiene su propio `package.json` para las pruebas.)

## 2. Publicar

1. Editar los archivos.
2. Correr las pruebas (sección 5).
3. **Subir la constante `C` de `sw.js`** (`consultorio-vNN`) y agregar a `ASSETS` los archivos nuevos. Sin esto, los usuarios siguen con el caché viejo.
4. `git push` a `main`: GitHub Pages publica solo, en uno o dos minutos.
5. Para verla en una app ya instalada: abrir, cerrar del todo y volver a abrir.

> Varias personas o sesiones pueden estar trabajando sobre el mismo repo: antes de empezar, `git pull --rebase`, y no pisar cambios ajenos.

## 3. Cómo crear un módulo nuevo

**Paso 1.** Crear `modules/mimodulo.js`:

```js
'use strict';
CX.def('mimodulo', {
  name: 'Mi módulo',
  desc: 'Qué hace, en una línea (se ve en Panel → Módulos)',
  deps: ['cobros'],             // opcional: módulos que necesita
  // tier:'paid', price:'ARS 8.000', trial:30,   // opcional: si es de pago
  // defaultOn:false,                            // opcional: arranca apagado
  // core:true,                                  // opcional: de sistema, siempre activo

  tabs:   [{ id:'mm', label:'Mío', order:35, view:() => '<h1>Hola</h1>' }],

  slots: {                                       // piezas que se pegan en pantallas de la base
    'pac.info': p => `Dato de ${esc(p.name)}`,
    'hoy.sub':  (s, p) => '',
  },

  panel: [{ sec:'fun', title:'Mi módulo', p:'mimodulo:cfg', sub:() => 'Resumen' }],

  pages:  { cfg: { load: async a => ({}), view: (a, d) => CX.head('Mi módulo') + '...' } },
  sheets: { algo: m => `<h1 class="sm">Hoja</h1>${CX.btns('Guardar')}` },
  acts:   { hacer: async (d, t, e) => { /* data-act="x:mimodulo:hacer" */ } },
  forms:  { guardar: async (v, f) => { /* data-form="x:mimodulo:guardar" */ await save(); CX.back() } },

  async boot() { /* al abrir los datos */ },
});
CX.listen('ready', async () => { /* cuando la app ya está visible */ });
```

**Paso 2.** Agregar `<script src="modules/mimodulo.js"></script>` en `index.html`, **en el orden correcto** (después de los módulos de los que depende).

**Paso 3.** Agregarlo a `ASSETS` en `sw.js` y subir la constante `C`.

**Paso 4.** Probar prendiendo y apagando el módulo desde Panel → Módulos.

### Contrato de módulo

| Campo | Qué hace |
|---|---|
| `name`, `desc` | Texto en Panel → Módulos |
| `core` | Módulo de sistema: siempre activo y no aparece en la lista |
| `deps` | Ids de módulos requeridos; si falta alguno, este no funciona |
| `tier`, `price`, `trial`, `sku` | Licencia por módulo (ver LICENCIAS-Y-APORTES.md) |
| `defaultOn` | `false` = arranca apagado |
| `tabs` | Pestañas de la barra inferior |
| `slots` | Contenido que se pega en pantallas de la base (lista en ARQUITECTURA.md §6) |
| `panel` | Ítems del Panel. `sec`: `'ayuda'`, `'fun'` (funciones), `'datos'` (datos y seguridad), `'pie'` |
| `pages` | Pantallas completas. `load(args)` opcional, `view(args, data)` |
| `sheets` | Hojas modales |
| `acts` / `forms` / `chg` / `inp` | Manejadores con el prefijo `x:` (ver ARQUITECTURA.md §5) |
| `coreActs`, `coreChg`, `coreForms`, `coreSubmit`, `coreModals` | Tomar acciones, formularios u hojas de la base |
| `gate()` | Puerta previa: devuelve el nombre de una pantalla (`CX.gates.<nombre>`) o `null` |
| `inject(app)` / `injectLock(app)` | Ajustar el DOM tras dibujar / en la pantalla bloqueada |
| `boot()` | Se ejecuta al abrir los datos |

### Reglas para no romper nada

1. **Los datos no se borran al apagar un módulo.** No borres colecciones en `boot` ni al apagarse.
2. **Prefijá todo con el id del módulo**: acciones, formularios, `cfg`, eventos. Así no se pisan.
3. **Guardá lo tuyo en `S.x`** (o en `S.x.cfg.<id>`) y no inventes campos nuevos en las colecciones de la base si podés evitarlo. Si agregás un campo a un registro de la base (como `fid` en un turno), documentalo en `MODELO-DE-DATOS.md`.
4. **Escapá todo lo del usuario** con `esc()` antes de ponerlo en HTML.
5. **Llamá a `save()` después de cambiar datos.** Si no, el cambio no se persiste ni se sincroniza. Para cambios en la bóveda usá `CX.vault.put`.
6. **No dependas del orden de módulos para datos**: leé `S` y comprobá `CX.on('otro')` antes de usar algo de otro módulo.
7. **Tratá `S.patients`, `S.sessions`, `S.payments`, `S.fin`, `S.x.inv/exp/srv` como colecciones sincronizables**: sus registros llevan `id`, y `CX.stamp()` les pone `_t`. Una colección nueva que deba sincronizarse hay que sumarla a `CX.cols()` y a `NUBE.merge`.
8. **Si el dato es clínico o grande, va a la bóveda**, no al núcleo.

## 4. Convenciones del código

- JavaScript plano en el navegador, sin módulos ES ni transpilación: todo es global (`S`, `CX`, `save`, `render`…).
- Pantallas = funciones que devuelven HTML (plantillas con `${}`), y `render()` las pinta de nuevo completas.
- Texto de pantalla en **español rioplatense**. "Sesión" se escribe así y el kernel lo cambia a "consulta" donde corresponde (`CX.vocab`).
- Estado de pantalla (pestaña, fecha, modal) en `ui` (base) y `CX.ui` (kernel); no se guarda.
- Estado persistente en `S`; se persiste con `save()`.
- Mensajes breves al usuario con `toast(texto, deshacer?)`.

## 5. Pruebas

Corren la app real en Chrome sin interfaz (`/usr/bin/google-chrome`), con `puppeteer-core`.

```bash
cd tests && npm install
CX_PRIV=/ruta/consultorio-clave-privada.json npm run offline   # flujo completo sin conexión
npm run migracion                                              # abrir datos de la versión anterior
CX_EMAIL=... CX_PASS=... npm run online                        # dos dispositivos contra Supabase
```

Además hay `modulos.js`, `sinclave.js` y `ayuda.js` (módulos, modo sin clave y manual). Para una prueba nueva, seguí el estilo de `offline.js`: helpers `click`, `fill`, `submit`, `txt` y `ok(condición, mensaje)`.

La prueba online necesita un usuario de prueba con contraseña, creado a mano en Supabase, y lo borra al terminar. **El proyecto de Supabase debe estar activo** (el plan gratuito lo pausa por inactividad).

**Antes de publicar, deberían pasar todas.** Cada cambio de comportamiento merece un chequeo nuevo.

## 6. Modo online: puesta en marcha

Ver [MODO-ONLINE.md](MODO-ONLINE.md). En resumen: proyecto de Supabase con `schema.sql` aplicado, Site URL y Redirect URL apuntando a `https://orbita-consultorio.pages.dev/`, proveedores Google y Facebook habilitados con sus credenciales, y SMTP propio para el email. Para vender el modo online hay que pasar a **Supabase Pro**.

## 7. Dónde está cada cosa (índice rápido)

| Si querés cambiar… | Mirá… |
|---|---|
| El cifrado, el guardado o el desbloqueo | `index.html` (`deriveKey`, `encryptObj`, `save`, `unlock`) y `kernel.js` (compresión y envoltorios) |
| Cómo se calcula la deuda o lo facturado | `index.html` (`charged`, `billed`, `paid`, `balance`) y `cobros.js` (`debtInfo`, `plataView`) |
| Las pantallas Hoy y Pacientes | `index.html` (`hoyView`, `patientsView`, `patientView`) |
| Alta y edición de turnos | `index.html` (hojas `ses`, handler de `data-form="ses"`) |
| Las profesiones y sus frases | `kernel.js` (`CX.PROFS`) |
| La historia clínica | `hc.js` |
| Los textos legales | `legal.js` (`LEGAL.docs`, versión en `LEGAL.V`) |
| La sincronización | `nube.js` (`sync`, `merge`) |
| Las licencias y los códigos | `lic.js`, `don.js`, `tools/codigos.html` |
| El manual de la app | `ayuda.js` (`AY.T`) |
| El caché y las actualizaciones | `sw.js` |
