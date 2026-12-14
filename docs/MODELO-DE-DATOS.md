# Modelo de datos

Los datos están en **tres lugares** con propósitos distintos, y un cuarto opcional en la nube. Entender esta división es la clave para no perderse.

```mermaid
flowchart TB
  subgraph local["En el dispositivo"]
    LS["① localStorage · clave consultorio_v1<br/>NÚCLEO S cifrado como un solo bloque<br/>pacientes, turnos, cobros, obras sociales,<br/>ajustes y S.x (módulos)"]
    IDB["② IndexedDB · consultorio_vault<br/>BÓVEDA: un registro cifrado por nota<br/>historia clínica, fichas, borradores"]
    DK["③ IndexedDB · consultorio_dk<br/>LLAVE del dispositivo (modo sin clave)"]
  end
  subgraph nube["En la nube (solo con modo online)"]
    SB["④ Supabase · tabla records<br/>una fila por bloque cifrado<br/>más la fila 'core' (copia del núcleo)"]
  end
  LS -. "sync" .-> SB
  IDB -. "sync" .-> SB
```

| # | Qué es | Contenido | Cifrado con | Se sincroniza |
|---|---|---|---|---|
| ① | `localStorage["consultorio_v1"]` | Todo `S`: pacientes, turnos, cobros, obras sociales, ajustes y el estado de los módulos (`S.x`) | La llave del dispositivo | Sí, como la fila `core` |
| ② | IndexedDB `consultorio_vault` → almacén `rec` | Notas de historia clínica, fichas, borradores | Una llave propia por cuenta (`S.x.vk`), guardada dentro del núcleo | Sí, una fila por registro |
| ③ | IndexedDB `consultorio_dk` → almacén `k` | La llave AES del dispositivo (`main`) y la llave de la clave de cifrado (`cifra`), las dos no extraíbles | — | No |
| ④ | Supabase `public.records` | Los mismos bloques ya cifrados | Lo que subió el dispositivo | — |
| — | `localStorage["cx_nube"]`, `cx_auth`, `cx_dirty`, `cx_keepvault`, `cx_note` | Estado de la sincronización, sesión de login, banderas | Sin cifrar, sin datos del consultorio | No |

> **Por qué dos almacenes locales.** El núcleo es chico y se guarda entero cada vez. La historia clínica es grande y crece con los años: guardarla aparte, un registro por nota, evita reescribir y recifrar todo en cada guardado y permite sincronizar de a pedazos.

---

## 1. Núcleo `S`

```
S = {
  patients: [ ... ],      // pacientes
  sessions: [ ... ],      // turnos
  payments: [ ... ],      // cobros
  fin:      [ ... ],      // obras sociales y prepagas
  settings: { ... },      // ajustes del consultorio
  x:        { ... }       // todo lo de los módulos (lo agrega el kernel)
}
```

Todos los registros tienen `id` (texto generado con `uid()`: tiempo en base 36 + azar). Cuando el modo online o el kernel los tocan reciben además `_t` (milisegundos de la última modificación), que sirve para unir cambios hechos en dos dispositivos.

### Paciente (`S.patients[]`)

| Campo | Tipo | Quién lo escribe | Significado |
|---|---|---|---|
| `id` | texto | base | |
| `name` | texto | base | Nombre y apellido |
| `phone` | texto | base | Teléfono; se normaliza al armar el link de WhatsApp (`waPhone`) |
| `notes` | texto | base | Notas libres |
| `archived` | bool | base | Archivado: sale de las listas pero conserva todo |
| `rep` | texto `"4x7"` | base | Última repetición usada ("4 veces cada 7 días") |
| `fee` | número | **cobros** | Valor por sesión |
| `fid` | id | **os** | Obra social o prepaga (vacío = particular) |
| `osFee` | número | os | Lo que se le factura a la obra social por sesión |
| `afil` | texto | os | Número de afiliado |
| `dni` | texto | os | DNI |
| `tope` | número | os | Tope mensual de sesiones |

### Turno (`S.sessions[]`)

| Campo | Significado |
|---|---|
| `id`, `pid` | Identificador y paciente |
| `date` (`AAAA-MM-DD`), `time` (`HH:MM`) | Cuándo |
| `status` | `prog` Programado · `asistio` Asistió · `cancelo` Canceló · `cancelo_tarde` Canceló tarde · `falto` Faltó. Un `prog` con fecha pasada se muestra como "Sin cerrar" |
| `fee` | Valor del turno (queda copiado: cambiar el valor del paciente no cambia turnos pasados) |
| `sid`, `step` | Serie: todos los turnos de una repetición comparten `sid`; `step` es el salto en días (7, 14) |
| `fid`, `osAmt`, `osSt`, `auth` | Solo si el paciente tiene obra social: obra social, monto a facturarle, estado (`pend` sin presentar · `pres` presentada · `cobr` cobrada · `deb` débito) y número de autorización |
| `rem` | Fecha en que se avisó por WhatsApp (módulo agenda) |
| `finv` | Id del comprobante de la obra social (módulo fac) |

### Cobro (`S.payments[]`)

`id`, `pid`, `date`, `amount`, `method` (efectivo, transferencia…), `note`. Los módulos de facturación le agregan `inv` (id de la factura) y `rec` (id del recibo).

### Obra social o prepaga (`S.fin[]`)

| Campo | Significado |
|---|---|
| `name`, `codigo`, `notes` | Nombre, código de prestador, notas y requisitos |
| `fee`, `copago` | Valor por sesión y copago |
| `diaLimite`, `plazoPago` | Día del mes límite para presentar (1 a 28) y plazo de pago en días |
| `reqAuth` | Exige autorización por sesión |
| `pFormato`, `pHora`, `pDni`, `pAuth`, `pCodigo` | Cómo se arma la planilla de asistencia (por paciente o por día; qué columnas lleva) |
| `modeloUrl` | Link al modelo oficial de planilla |
| `ok` | El usuario confirmó los requisitos (las prepagas precargadas vienen sin confirmar) |

### Ajustes (`S.settings`)

`name`, `matricula`, `cuit`, `alias` (datos del profesional) · `chargeLate`, `chargeAbsent` (si se cobra el turno cancelado tarde o el ausente) · `montos` (importes frecuentes que la app aprende: `[{v,n}]`) · `lastMethod`, `lastRep` (últimos usados, para proponerlos) · `lastBackup`, `bkEvery`, `bkSnooze`, `bkOff` (recordatorio de copias).

---

## 2. Extensión `S.x` (módulos)

Lo crea `CX.ensure()` al abrir. Es donde cada módulo guarda lo suyo sin tocar las colecciones de la base.

| Campo | Dueño | Contenido |
|---|---|---|
| `v` | kernel | Versión del formato (`1`) |
| `vk` | kernel | Llave de la bóveda (32 bytes al azar, en base 64). **Vive dentro del núcleo cifrado** |
| `prof` | panel | Profesión elegida (`psico`, `psiq`, `med`, `fono`, `kine`, `nutri`, `to`, `psp`, `otro`) |
| `mods` | kernel/panel | Qué módulos prendió o apagó el usuario: `{cobros:true, hc:false…}` |
| `cfg` | todos | Configuración por módulo: `cfg.hc` (secciones y frases), `cfg.fac` (CUIT, punto de venta, categoría, contador de recibos), `cfg.agenda` (mensaje), `cfg.panel` (domicilio, teléfono, mail) |
| `srv` | panel | **Prestaciones**: `{id,name,fee,dur}` (nombre, valor, duración) |
| `inv` | fac | **Comprobantes**: facturas y recibos (ver abajo) |
| `exp` | fac | **Gastos**: `{id,date,cat,amount,note,fijo}` |
| `px` | agenda | Datos extra del paciente, por id: `{email, online, link, resp}` |
| `finx` | fac | Datos fiscales de cada obra social, por id: `{razon, cuit, iva, dom}` |
| `legal` | legal | `{v, at}`: versión de los términos aceptados y cuándo |
| `don` | don | `{first, last, code, name, at}`: aportes voluntarios |
| `lic` | lic | `{codes[], mt{módulo:fecha}, name, at, avisado}`: códigos activados y comienzo de la prueba de cada módulo |
| `log` | kernel | Registro de actividad (entrar, copias, exportaciones), máx. 600 eventos |
| `tomb` | kernel | **Lápidas**: `{idBorrado: momento}` para propagar borrados |
| `rt` | kernel | Momento del último cambio en la parte "suelta" del núcleo |

### Comprobante (`S.x.inv[]`)

- Factura: `id, kind, date, pid | fid, name, total, desc, iva, tipo (A/B/C), pv, num, cae, caeV, st (pend / ok / anul), payIds[], sesIds[]`.
- Recibo (`kind:'rec'`): `id, kind, date, pid, name, total, num, desc, method, st`.

---

## 3. Bóveda (registros cifrados de a uno)

Cada registro de IndexedDB tiene esta forma (`CX.vault`):

```
{ id, kind, pid, kp, t, dirty?, rev?, del?, iv, ct, z? }
   │    │     │    │   │    │       │      │   └─ iv/ct/z: contenido cifrado (z=1: comprimido con gzip antes de cifrar)
   │    │     │    │   │    │       │      └─ del: lápida (el registro se borró)
   │    │     │    │   │    │       └─ rev: versión en la nube (para sincronizar)
   │    │     │    │   │    └─ dirty: cambió y falta subirlo
   │    │     │    │   └─ t: milisegundos de la última modificación
   │    │     │    └─ kp: "kind|pid" (índice para listar rápido)
   │    │     └─ pid: paciente al que pertenece
   │    └─ kind: tipo de registro
   └─ id
```

**Solo `id`, `kind`, `pid`, `t` y las banderas están en claro**; el contenido va cifrado. Con esos metadatos la app arma el contador "este paciente tiene N notas" (`CX.idx`) sin descifrar nada.

| `kind` | `id` | Contenido descifrado |
|---|---|---|
| `note` | aleatorio | Una **nota de historia clínica** (ver abajo) |
| `draft` | `draft-<id nota>` o `draft-<pid>` | Borrador autoguardado de lo que se está escribiendo |
| `ficha` | `ficha-<pid>` | Ficha del paciente: `f` (nacimiento, DNI, motivo, diagnóstico, medicación, alergias…) e `hist` (historial de cambios de la ficha) |

### Nota de historia clínica

`{ pid, sid, at, date, time, tipo, secs, closed, prev, hash, autor, mat, ref, refDate }`

- `tipo`: `nota` · `acl` (aclaración a una nota firmada, con `ref` a la original) · `cons` (consentimiento informado firmado en papel).
- `secs`: `{ "Evolución": "texto", "Plan": "texto" }`. Los nombres de sección salen del perfil de la profesión.
- `at`: cuándo se creó. Durante **24 horas** (`HC.EDIT_MS`) se puede corregir.
- Pasado ese plazo la nota se **firma**: se completan `closed` (momento de cierre), `autor`, `mat` y la cadena de huellas:
  `hash = SHA-256( prev + JSON([pid, date, time, tipo, secs, at, ref]) )`, donde `prev` es el `hash` de la nota firmada anterior del mismo paciente. Es una cadena: alterar una nota vieja rompe la verificación de las siguientes.
- Una nota firmada **no se modifica ni se borra**: solo admite aclaraciones.

---

## 4. Cómo se guarda (flujo de `save()`)

1. El kernel llama a `CX.stamp()`: compara cada colección contra la foto anterior (`CX.snap`) y le pone `_t = ahora` a lo que cambió. Lo que desapareció se anota en `S.x.tomb`.
2. La base cifra todo `S` con `encryptObj` (kernel: comprime con gzip y después cifra con AES-GCM) y lo escribe en `localStorage`.
3. Se emite `save`: la nube encola una sincronización; la historia clínica firma las notas vencidas.

Los registros de la bóveda se escriben **al momento** (`CX.vault.put`), cada uno por su cuenta, y quedan marcados `dirty` hasta subirse.

### Formato del bloque en `localStorage`

| Modo | Forma |
|---|---|
| Con clave | `{v:1, salt, iv, ct, z?}`: `salt` de 16 bytes para derivar la clave con PBKDF2 (250 000 vueltas) |
| Sin clave (dispositivo) | `{v:2, mode:'device', iv, ct, z?}`: se cifra con la llave guardada en `consultorio_dk` |

---

## 5. Base de datos en la nube (Supabase)

Archivo: `supabase/schema.sql`. **Una sola tabla**, porque el servidor no entiende nada de los datos: solo guarda bloques.

```sql
public.records (
  user_id    uuid    -- dueño; por defecto auth.uid()
  id         text    -- 'core' para el núcleo, o el id del registro de la bóveda
  kind       text    -- 'core', 'note', 'draft', 'ficha'
  pid        text    -- paciente (en claro, solo un identificador al azar)
  rev        bigint  -- número de versión (bloqueo optimista)
  t          bigint  -- momento del cambio en el dispositivo
  del        boolean -- lápida
  body       jsonb   -- {iv, ct, z?}: el contenido cifrado
  updated_at timestamptz  -- lo pone un trigger; sirve de cursor de sincronización
  primary key (user_id, id)
)
```

```mermaid
erDiagram
  AUTH_USERS ||--o{ RECORDS : "user_id (on delete cascade)"
  AUTH_USERS { uuid id }
  RECORDS {
    uuid user_id PK
    text id PK
    text kind
    text pid
    bigint rev
    bigint t
    boolean del
    jsonb body
    timestamptz updated_at
  }
```

**Seguridad en la base:**
- **Row Level Security** activada: cada usuario solo ve, crea, modifica y borra sus propias filas (`auth.uid() = user_id`). El rol anónimo no tiene ningún permiso.
- Límites: `id` hasta 120 caracteres, `kind` 40, `pid` 60, `body` menos de 6 MB.
- `delete_my_account()` (función `SECURITY DEFINER`): borra todas las filas del usuario y su cuenta. Es el derecho de supresión.
- El servidor **no puede leer** `body`: está cifrado con una clave que nunca sale del dispositivo.

### Cómo se unen dos dispositivos

```mermaid
flowchart TD
  S["NUBE.sync()"] --> D["1. Bajar filas nuevas<br/>(updated_at > cursor)"]
  D --> V["Bóveda: por cada fila, gana la de t más nuevo;<br/>si local está dirty y es más nueva, se queda"]
  D --> C{"2. Núcleo: ¿cambió 'core'<br/>desde mi última versión?"}
  C -- no --> U
  C -- sí --> M{"¿Tengo cambios sin subir?"}
  M -- no --> A["Adoptar el núcleo de la nube"]
  M -- sí --> MG["merge(): une registro por registro,<br/>gana el _t más nuevo; las lápidas borran"]
  A --> U
  MG --> U["Subir 'core' con update ... where rev = la que leí"]
  U --> OK{"¿Alguien subió antes?"}
  OK -- sí --> D
  OK -- no --> B["3. Subir registros dirty de la bóveda (de a 50)"]
```

- **Bloqueo optimista**: el `update` exige `rev` igual al leído. Si otro dispositivo subió antes, no actualiza nada y se vuelve a bajar y unir (hasta 4 intentos).
- **Unión por registro** (`NUBE.merge`): pacientes, turnos, cobros, obras sociales, comprobantes, gastos y prestaciones se combinan por `id`; gana el `_t` más nuevo. Lo borrado se propaga con lápidas (se conservan 200 días). El resto de `S.x` y `settings` los toma el dispositivo que cambió esa parte más recientemente (`rt`).
- **Cambio de clave**: si otro dispositivo cambió la clave (cambia el `salt`), este se bloquea y pide la clave nueva.
- La sesión de login y la vinculación a una sola cuenta por dispositivo (`m.uid`) se guardan en `cx_auth` y `cx_nube`.

---

## 6. Perfiles por profesión (`CX.PROFS`)

No son datos del usuario sino **plantillas** que siembra el panel al elegir profesión (`CX.seed`):

| Id | Profesión | Término | Duración | Secciones de la nota |
|---|---|---|---|---|
| `psico` | Psicología | sesión | 50 | Evolución, Plan |
| `psiq` | Psiquiatría | consulta | 30 | Motivo y evolución, Examen psíquico, Diagnóstico, Indicaciones |
| `med` | Medicina | consulta | 20 | Motivo de consulta, Examen físico, Diagnóstico, Indicaciones |
| `fono` | Fonoaudiología | sesión | 40 | Objetivo trabajado, Actividades, Desempeño, Tarea para casa |
| `kine` | Kinesiología | sesión | 45 | Evaluación, Tratamiento realizado, Evolución, Indicaciones |
| `nutri` | Nutrición | consulta | 30 | Motivo y evolución, Mediciones, Plan alimentario, Indicaciones |
| `to` | Terapia ocupacional | sesión | 45 | Objetivo trabajado, Actividades, Desempeño, Indicaciones |
| `psp` | Psicopedagogía | sesión | 45 | Objetivo trabajado, Actividades, Desempeño, Orientaciones |
| `otro` | Otra profesión de la salud | sesión | 45 | Evolución, Indicaciones |

Cada perfil trae además sus **prestaciones** iniciales (nombre y duración) y sus **frases frecuentes** para cargar la historia clínica rápido. Donde el término es "consulta", la app reemplaza "sesión" por "consulta" en todas las pantallas (`CX.vocab`).

---

## 7. Copia de seguridad (`.json`)

```
{ app:'consultorio', v:2, date, core:{...bloque cifrado del núcleo}, vault:[ ...registros de la bóveda tal cual ] }
```

La copia es **el mismo contenido cifrado**: no hay texto legible. Sin clave en el dispositivo, al exportar se pide una clave para esa copia (mínimo 6 caracteres) y con esa se cifra. Al restaurar, reemplaza todo lo que hay y se entra con la clave que tenía la copia. Las copias `v:1` (sin `vault`) de versiones anteriores también se pueden restaurar.
