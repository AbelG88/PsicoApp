# Arquitectura

## 1. Visión general

PsicoApp es una **aplicación web estática** (PWA). No hay servidor propio, base de datos propia ni paso de compilación: el navegador descarga `index.html` y unos scripts, y todo corre en el dispositivo del usuario.

```mermaid
flowchart TB
  subgraph Dispositivo["Dispositivo del profesional (navegador / PWA instalada)"]
    direction TB
    UI["Pantallas (HTML generado por JS)"]
    BASE["BASE · index.html<br/>agenda + pacientes + cifrado + guardado"]
    KER["KERNEL · modules/kernel.js<br/>registro de módulos, bóveda, sellos de tiempo, copias"]
    MODS["MÓDULOS · modules/*.js<br/>cobros, os, hc, plata, agenda, nube,<br/>panel, legal, lic, don, ayuda"]
    LS[("localStorage<br/>núcleo cifrado")]
    IDB[("IndexedDB<br/>bóveda cifrada + llave del dispositivo")]
    SW["Service worker<br/>caché, funciona sin conexión"]
    UI --- BASE
    BASE --- KER
    KER --- MODS
    BASE --> LS
    KER --> IDB
  end
  GH["GitHub Pages<br/>sirve los archivos estáticos"] --> SW
  MODS -. "solo si el modo online está activo" .-> SB[("Supabase<br/>tabla records con bloques cifrados<br/>+ login Google / Facebook / email")]
```

Principios que explican casi todas las decisiones:

1. **Los datos son del profesional.** Se guardan en su dispositivo, cifrados. La nube es opcional y solo recibe bloques ilegibles.
2. **Funciona sin internet.** El service worker guarda la app; no hay nada que consultar a un servidor para usarla.
3. **Modular.** La base hace agenda y pacientes. Todo lo demás es un módulo que se enchufa, se apaga y no rompe a los otros.
4. **Apagar un módulo no borra datos.** Solo deja de verse y de funcionar.
5. **Sin compilación.** Se edita un archivo y se publica. Cualquiera puede leer el código tal como corre.

## 2. Las tres capas del código

| Capa | Archivo | Responsabilidad |
|---|---|---|
| **Base** | `index.html` (script inline) | Utilidades, cifrado, estado `S`, guardado, desbloqueo, pantallas **Hoy** y **Pacientes**, turnos y series, ajustes, bloqueo automático, registro del service worker |
| **Kernel** | `modules/kernel.js` | Contrato de módulos (`CX.def`), perfiles por profesión, bóveda, compresión, sellos de tiempo para sincronizar, navegación propia, ganchos, copia de seguridad, impresión |
| **Módulos** | `modules/*.js` | Funciones opcionales. Se enganchan en la base y entre sí mediante el contrato del kernel |

El kernel **no modifica** `index.html`: lo envuelve. Reemplaza las funciones globales `save`, `unlock`, `lock`, `render`, `modalView`, `encryptObj` y `decryptObj` por versiones que llaman a las originales y agregan su parte. Por eso la base funciona sola, aunque falten los módulos, y por eso `index.html` solo conoce a los módulos a través de `TABS()`, `SLOT()` y `SLOTS()`.

## 3. Orden de carga

El orden de los `<script>` al final de `index.html` **importa**: define el orden de `CX.order`, que a su vez decide el orden de los items del Panel, el orden de `boot()` de los módulos y el de los ganchos.

```mermaid
flowchart LR
  A["index.html<br/>(base)"] --> B[kernel.js] --> C[cobros.js] --> D[os.js] --> E[panel.js] --> F[hc.js] --> G[plata.js] --> H[agenda.js] --> I[legal.js] --> J[don.js] --> K[lic.js] --> L[ayuda.js] --> M[nube.js] --> N["autoEnter()"]
```

Cada módulo, al cargarse, llama a `CX.def('id', {...})` y queda registrado. Al final `kernel.js` agenda un `render()` para dibujar cuando ya están todos.

## 4. Vida de una sesión de uso

```mermaid
sequenceDiagram
  participant U as Usuario
  participant B as Base (index.html)
  participant K as Kernel
  participant M as Módulos
  U->>B: abre la app
  B->>B: autoEnter() (si no tiene clave, entra solo)
  B->>K: unlock() envuelto
  K->>B: descifra núcleo S
  K->>K: CX.boot(): ensure(S.x), abre bóveda, índice, snapshot
  K->>M: boot() de cada módulo
  K->>M: emit('unlock')
  M->>M: panel.advance(): gates (legal, perfil)
  M->>M: emit('ready') → avisos (licencia, aporte, nube)
  U->>B: toca, escribe, guarda
  B->>K: save() envuelto
  K->>K: stamp(): marca _t de lo que cambió
  K->>B: guarda cifrado en localStorage
  K->>M: emit('save') (la nube encola sync, la HC firma notas vencidas)
```

**Puertas (gates).** Antes de mostrar la app, `CX.advance()` recorre los módulos y muestra la primera pantalla de puerta que quede pendiente: primero **Legal** (aceptar términos de la versión vigente) y después **Inicio** (elegir profesión y módulos). Cuando no queda ninguna se emite `ready`.

**Sin bloqueo.** La app no pide clave para entrar: el núcleo se guarda siempre con la llave del dispositivo. La clave de cifrado (`CKEY`, sal en `SALT` y `cx_cifra`) solo cifra las copias y la fila `core` del modo online.

## 5. Cómo se procesa una acción

Los botones llevan `data-act="..."`, los formularios `data-form="..."`, y hay manejadores globales en fase de captura. El **prefijo `x:`** separa lo que es de los módulos de lo que es de la base.

```mermaid
flowchart TD
  C["click en data-act"] --> P{"¿empieza con x: ?"}
  P -- sí --> X["CX.act(): busca módulo.acts[nombre]"]
  P -- no --> I{"¿CX.intercept?"}
  I -- sí --> IX["tab, aj, export: el kernel se adelanta"]
  I -- no --> CA{"¿algún módulo activo tiene coreActs[acción]?"}
  CA -- sí --> CAX["lo atiende el módulo dueño"]
  CA -- no --> BA["lo atiende la base (index.html)"]
  F["submit de data-form"] --> FP{"¿x: ?"}
  FP -- sí --> G{"CX.guard"} --> FX["módulo.forms[nombre]"]
  FP -- no --> CF{"coreForms puede vetar"} --> CS{"coreSubmit: ¿el módulo lo guarda?"}
  CS -- sí --> CSX["lo guarda el módulo"]
  CS -- no --> BF["lo guarda la base"]
```

Convenciones de nombres (todas con el id del módulo adelante para no pisarse):

| Atributo | Ejemplo | Qué dispara |
|---|---|---|
| `data-act="x:<mod>:<acción>"` | `x:hc:nota` | `módulo.acts.<acción>` |
| `data-form="x:<mod>:<form>"` | `x:fac:cfg` | `módulo.forms.<form>` |
| `data-xchg="<mod>:<nombre>"` | | `módulo.chg.<nombre>` (evento change) |
| `data-xinp="<mod>:<nombre>"` | | `módulo.inp.<nombre>` (evento input) |
| `data-act="x:go" data-p="<mod>:<página>"` | `x:go` + `panel:datos` | navega a `módulo.pages.<página>` |

## 6. Cómo un módulo se mete en la base: los ganchos

La base no sabe qué módulos existen. En los lugares donde puede haber contenido de módulos llama a `SLOT('nombre', ...datos)`, y el kernel junta lo que devuelven los módulos activos.

| Gancho | Dónde aparece | Quién lo usa |
|---|---|---|
| `hoy.sub` / `hoy.after` | Línea de cada turno en **Hoy** | cobros (monto, deuda), os |
| `pac.sub` / `pac.right` | Lista de **Pacientes** | cobros (deuda), os (obra social) |
| `pac.top` / `pac.info` / `pac.btns` / `pac.after` / `pac.os` / `pac.foot` | **Ficha** del paciente | cobros, os |
| `pac.hist` / `hist.amt` / `hist.sub` | Historial de la ficha (movimientos, importes) | cobros, os |
| `pat.fields` | Alta/edición de paciente | cobros (valor por sesión), os (obra social, afiliado) |
| `ses.values` / `ses.values.extra` / `ses.extra` | Alta/edición de turno | cobros, os |
| `plata.sections` | Pestaña **Plata** | os (presentaciones) |
| `aj.sections` | **Ajustes** generales | cobros, os |

Además de los ganchos de pantalla, un módulo puede **tomar** cosas que en la base son suyas: `coreActs` (acciones), `coreChg` (cambios), `coreForms` (vetar un envío), `coreSubmit` (guardar un formulario) y `coreModals` (hojas). Así Cobros guarda el valor de la sesión y los pagos, y Obras sociales agrega la obra social al paciente, sin que `index.html` tenga código de cobros.

**Pestañas.** La barra inferior es `Hoy`, `Pacientes` y las que aportan los módulos activos (`tabs:[{id,label,order,view}]`). Hoy solo `cobros` aporta una: **Plata**.

## 7. Eventos entre módulos

`CX.listen('evento', fn)` y `CX.emit('evento')`. Los módulos se hablan por eventos y por sus datos, no se llaman entre sí.

| Evento | Cuándo se emite | Quién escucha |
|---|---|---|
| `unlock` | Terminó de abrir los datos | panel (corre las puertas), nube |
| `ready` | Pasaron las puertas, la app ya se ve | don, lic (avisos), nube (primer sync) |
| `save` | Después de cada guardado | hc (firma notas vencidas), nube (encola sync) |
| `lock` | Se bloquea la app | kernel |
| `mods` | El usuario prendió o apagó módulos | lic (arranca pruebas) |
| `wipe` | Se borraron todos los datos | nube |

## 8. Dependencias entre módulos

`deps:[...]` dice qué otros módulos necesita uno. Si falta alguno, el módulo queda inactivo (`CX.why(id)` devuelve el motivo: `apagado`, `falta X`, `bloqueado`). Al prender uno se prenden sus dependencias; al apagar uno se apagan los que dependen de él (`CX.setMod`).

```mermaid
flowchart LR
  base["BASE: agenda + pacientes"]
  cobros["cobros<br/>Cobros y deudas"] --> base
  os["os<br/>Obras sociales"] -->|deps| cobros
  fac["fac<br/>Facturación y reportes"] -->|deps| cobros
  hc["hc<br/>Historia clínica"] --> base
  agenda["agenda<br/>Agenda avanzada"] --> base
  nube["nube<br/>Modo online"] --> base
  sistema["Sistema (siempre activos):<br/>panel, legal, lic, don, ayuda"] --> base
```

## 9. Sin conexión y actualizaciones (service worker)

`sw.js` precarga todos los archivos de la app y responde **caché primero**: devuelve lo guardado al instante y mientras tanto baja la versión nueva en segundo plano. Consecuencia práctica: **una versión nueva se ve recién en la segunda apertura** (abrir, cerrar del todo y volver a abrir).

La constante `C` de `sw.js` (hoy `consultorio-v24`) es el nombre del caché. **Hay que subirla cada vez que se publica algo** y agregar a `ASSETS` cualquier archivo nuevo; si no, los usuarios siguen viendo lo viejo.

## 10. Qué corre dónde

| Pieza | Dónde corre | Qué guarda |
|---|---|---|
| App completa | Navegador del profesional | Todo, cifrado |
| GitHub Pages | Servidores de GitHub | Solo los archivos de la app |
| Supabase (opcional) | Nube (São Paulo) | Cuenta de login y bloques cifrados que no puede leer |
| Herramienta de códigos | Computadora del desarrollador (`tools/codigos.html`) | Nada: firma con la clave privada local |
