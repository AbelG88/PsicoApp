# Licencias por módulo y aportes voluntarios

> La prueba general y la suscripción con vencimiento están en [PRUEBA-Y-SUSCRIPCION.md](PRUEBA-Y-SUSCRIPCION.md). Lo de abajo describe los códigos `lic`, `mod` y `don`, que siguen valiendo.

Hay **dos conceptos distintos** que usan el mismo mecanismo técnico (códigos firmados):

| | Licencia | Aporte |
|---|---|---|
| Para qué | Habilitar módulos de pago | Agradecer y dejar de ver el pedido de colaboración |
| Quién lo recibe | Quien compra | Quien colabora |
| Tipo de código (`t`) | `lic` (todos los módulos) o `mod` (módulos sueltos) | `don` |
| Módulo | `lic` (`modules/lic.js`) | `don` (`modules/don.js`) |
| Dónde se pega | Panel → Licencias | Panel → Apoyar Consultorio |

## 1. Cómo es un código

```
CX1.<datos en base64url>.<firma en base64url>
```

- **Datos**: un JSON como `{"n":"Lic. Ana Pérez","d":"2026-11-18","t":"mod","m":["cobros","os"]}`.
  - `n`: nombre o email de quien lo recibe; `d`: fecha; `t`: tipo; `m`: lista de ids de módulos (solo para `t:"mod"`).
- **Firma**: ECDSA con la curva P-256 y SHA-256, hecha con la **clave privada** del desarrollador.
- **Validación**: la app comprueba la firma **sin internet** con la **clave pública** que está en `DON.PUB` (`modules/don.js`). Sin la clave privada no se puede fabricar un código válido.

```mermaid
sequenceDiagram
  participant C as Cliente
  participant D as Desarrollador
  participant T as tools/codigos.html (local)
  participant A as App del cliente
  C->>D: paga y manda comprobante
  D->>T: carga la clave privada, elige tipo y módulos, pone nombre
  T->>D: CX1.xxxxx.yyyyy (firmado con la clave privada)
  D->>C: le manda el código
  C->>A: Panel → Licencias → pega el código
  A->>A: verifica la firma con la clave pública (sin internet)
  A->>A: guarda el código en S.x.lic.codes y habilita
```

### Generar un código

1. Abrí `tools/codigos.html` en tu computadora (es una página local: no envía nada a ningún lado).
2. Cargá el archivo de la **clave privada** (`consultorio-clave-privada.json`). Opcionalmente "recordarla en este navegador" (solo en tu equipo personal).
3. Elegí el tipo: **Licencia de módulos** (escribís los ids separados por coma, por ejemplo `cobros,os`) o **Aporte voluntario**.
4. Escribí el nombre o email del cliente y generá.
5. "Copiar mensaje para enviar" arma un texto listo para mandar.

> **La clave privada nunca debe subirse al repositorio ni compartirse.** Guardala en un gestor de claves y hacé una copia aparte. Si se pierde, los códigos ya entregados siguen funcionando, pero no podés emitir nuevos sin cambiar la clave pública (y con eso, invalidar los viejos).

## 2. Licencias por módulo

**Reglas**

1. La **base** (agenda y pacientes) es gratis y **nunca se bloquea**.
2. Cada módulo se declara `tier:'free'` o `tier:'paid'` en su `CX.def`. **Hoy todos son `free`.** Para cobrar uno basta cambiarlo a `tier:'paid'` (y opcionalmente `trial` en días y `price`).
3. Un módulo `paid` funciona si tiene:
   - una **prueba vigente** (por defecto 30 días, `LIC.TRIAL_DIAS`) que arranca **la primera vez que el módulo está prendido** (`S.x.lic.mt[módulo] = fecha`), o
   - un **código** que lo habilite (`t:'lic'` los habilita todos; `t:'mod'` los de la lista `m`).
4. Con la prueba vencida y sin código el módulo **queda inactivo**: se oculta, no acepta datos nuevos y la app muestra una hoja ("necesita licencia") con la opción de **exportar la copia** o pegar un código. **No se borra nada**: los datos siguen guardados y salen en la copia de seguridad.
5. Si la prueba está por vencer (7 días, `LIC.AVISO_DIAS`), la app avisa una vez por día.

```mermaid
flowchart TD
  M["¿El módulo es de pago? (tier:'paid')"] -- no --> OK["Incluido: funciona siempre"]
  M -- sí --> C{"¿Tiene código que lo habilite?"}
  C -- sí --> L["Licencia activa"]
  C -- no --> T{"¿Quedan días de prueba?"}
  T -- sí --> P["Prueba: quedan N días"]
  T -- no --> V["Vencida: el módulo se oculta,<br/>los datos se conservan"]
```

**Cómo lo aplica el kernel.** `CX.on(id)` consulta `CX.why(id)`, que devuelve `'bloqueado'` si `CX.ent(id).ok` es falso. `lic.js` define `CX.ent`. Para un módulo del kernel, estar bloqueado es igual a estar apagado: sus pestañas, ganchos y páginas desaparecen.

**Los datos de licencia viven en `S.x.lic`**: `codes[]`, `mt{}` (comienzo de prueba por módulo), `name`, `at`, `avisado`. Como están dentro del núcleo, **se sincronizan y salen en la copia**.

### Cómo agregar un módulo de pago

1. En su `CX.def`: `tier:'paid', price:'ARS 8.000', trial:30`.
2. Cargar `LIC.PRECIO` y `LIC.LINK_PAGO` (en `lic.js`) con el texto de precio y un link de Mercado Pago.
3. Generar códigos `t:'mod'` con el id del módulo.

### Límite asumido

Los datos viven en el dispositivo del usuario, así que alguien técnico puede saltearse el control (editar el estado). Es una **licencia de confianza**, no un candado. Para el público objetivo (profesionales que usan el celular) alcanza; no lo trates como protección fuerte.

## 3. Aportes voluntarios

- `DON.LINKS`: Mercado Pago y Cafecito (desde Argentina), PayPal y Buy Me a Coffee (desde el exterior).
- Quien aporta manda el comprobante; el desarrollador le genera un código `t:'don'` y lo pega en Panel → Apoyar Consultorio, donde queda `S.x.don.code`.
- **Estado actual:** el pedido automático cada `DON.DIAS` = 30 días **está desactivado mientras exista el módulo de licencias**: `DON.due()` devuelve `false` si `LIC` está definido. La pantalla de aportes sigue disponible en el Panel. Para volver al pedido periódico hay que cambiar esa condición.

## 4. Licencia del código fuente

El repositorio es público bajo **PolyForm Noncommercial 1.0.0** (`LICENSE`): se puede usar, copiar y modificar sin fines comerciales. La explotación comercial del producto queda en manos del titular (Abel García). El cliente de Supabase incluido en `vendor/` conserva su licencia MIT.
