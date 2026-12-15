# Módulos y opciones

Mapa rápido de todo lo que hace la app, ordenado por módulo. Para cada uno: qué resuelve, cómo se prende, qué opciones tiene, de qué depende y qué datos toca.

## Resumen

| Módulo | Id | Tipo | Depende de | Arranca | Tab propia |
|---|---|---|---|---|---|
| Base: agenda + pacientes | (en `index.html`) | Base, gratis, no se apaga | — | Siempre | **Hoy**, **Pacientes** |
| Cobros y deudas | `cobros` | Opcional | base | Prendido | **Plata** |
| Obras sociales y prepagas | `os` | Opcional | cobros | Prendido | (dentro de Plata) |
| Historia clínica | `hc` | Opcional | base | Prendido | — |
| Facturación y reportes | `fac` | Opcional | cobros | Prendido | — |
| Agenda avanzada | `agenda` | Opcional | base | Prendido | — |
| Modo online | `nube` | Opcional | base | **Apagado** | — |
| Panel de control | `panel` | Sistema | — | Siempre | engranaje |
| Legales y privacidad | `legal` | Sistema | — | Siempre | — |
| Licencias | `lic` | Sistema | — | Siempre | — |
| Aportes | `don` | Sistema | — | Siempre | — |
| Ayuda | `ayuda` | Sistema | — | Siempre | botón `?` |

**Cómo se prenden y apagan.** Panel → Módulos. Al elegir la profesión por primera vez también se eligen los módulos. Prender uno prende sus dependencias (por ejemplo, prender Obras sociales prende Cobros); apagar uno apaga los que dependen de él (apagar Cobros apaga Obras sociales y Facturación). **Los datos nunca se borran al apagar un módulo**: solo se ocultan. Al volver a prenderlo reaparece todo.

**Dónde está cada opción.** Hay cuatro lugares:

1. **Ajustes** (engranaje en Hoy): tu nombre, matrícula, CUIT, alias, y las secciones que suman los módulos (cobros, obras sociales).
2. **Panel** (engranaje → Panel): Mis datos, prestaciones, aumento de aranceles, módulos y la configuración propia de cada módulo.
3. **Dentro de cada pantalla**: botones y hojas del propio flujo (por ejemplo, el valor de un turno se cambia al editarlo).
4. **Ayuda** (`?`): manual de uso con buscador.

---

## Base: agenda y pacientes

Siempre disponible, gratis y nunca se bloquea. Está en `index.html`.

**Hoy** (pestaña principal)
- Turnos del día ordenados por hora, con tira semanal (deslizar para cambiar de día) y vista de mes con puntitos de colores según estado.
- Tilde para marcar **asistió** con un toque; tocar el turno abre el detalle para cambiar el estado: Programado, Asistió, Canceló (avisó a tiempo), Canceló tarde, Faltó.
- Turnos pasados sin cerrar (siguen "Programado") se avisan arriba y no se cuentan.
- Botón **+** para un turno nuevo, con paciente, fecha, hora (propone la habitual del paciente) y repetición: no repetir, cada semana 4/8/12/24 veces o todo el año, cada 2 semanas 6/12 veces.
- **Series**: editar o borrar un turno puede aplicarse solo a ese o a toda la serie desde ahí. Las series que terminan se renuevan con un toque ("Por renovar").
- Avisos: copia de seguridad pendiente, turnos sin cerrar, series por renovar.

**Pacientes**
- Lista con buscador (por nombre, obra social o teléfono) y archivo de archivados.
- Ficha con historial, botón de WhatsApp, editar, archivar y eliminar (pide escribir el nombre para confirmar; un paciente con historia clínica no se puede eliminar).
- Alta de paciente desde el turno nuevo si todavía no existe.

**Otros comportamientos de la base**
- **Teléfonos**: acepta formatos argentinos variados (con 0, 15, +54, 9) y arma el link de WhatsApp. Si es un celular sin código de área, avisa que no puede armarlo.
- **Montos frecuentes**: los importes que usás se aprenden solos y aparecen como botones.
- **Sin clave para entrar**: la app abre directo (datos cifrados con una llave del dispositivo). La **clave de cifrado** se elige al empezar y cifra las copias y el modo online; no se recupera si se olvida.
- **Recordatorio de copia de seguridad**: desde el primer paciente.
- Vocabulario: "sesión" o "consulta" según la profesión.

---

## `cobros` · Cobros y deudas

**Resuelve:** cuánto vale cada sesión, qué cobraste y quién te debe.

**Opciones y pantallas**
- **Valor por sesión** en cada paciente y en cada turno (botones de montos frecuentes, "propone el último honorario" al dar de alta).
- **Cobrar**: desde la ficha, desde el turno asistido o con "cobrar todo" un toque; registra monto, medio de pago (recuerda el último) y nota. Cada cobro se puede borrar con deshacer.
- **Deuda**: los pagos se aplican a las sesiones más viejas primero (`debtInfo`), así se sabe qué sesiones siguen sin pagar.
- **Pestaña Plata**: por mes, cobrado, facturado, programado y deudas; navegación entre meses.
- **Reporte de deudas**: filtros por antigüedad, monto mínimo, obra social y orden; mensaje por WhatsApp cuyo tono se elige a mano o queda **automático según la antigüedad de la deuda** (menos de 30 días: amable; de 30 a 59: recordatorio; 60 o más: formal); descarga del reporte.
- **Ajustes → Cobros**: cobrar o no la cancelación tardía y la falta sin aviso; administrar los montos frecuentes.

**Cómo se calculan los números:** facturado del mes = sesiones cobrables (asistió, y según ajustes cancelado tarde y ausente) × su valor + lo que corresponde a obra social; deuda de un paciente = lo facturado menos lo pagado.

**Datos:** `S.patients[].fee`, `S.sessions[].fee`, `S.payments[]`, `S.settings.chargeLate/chargeAbsent/montos/lastMethod`.

**Ganchos que usa:** `hoy.sub`, `hoy.after`, `pac.sub`, `pac.right`, `pac.top`, `pac.info`, `pac.btns`, `pac.after`, `pac.hist`, `pac.foot`, `hist.amt`, `ses.values`, `pat.fields`, `aj.sections`. Toma como propios `coreActs`, `coreChg`, `coreSubmit` y `coreModals` (cobros y sus hojas).

---

## `os` · Obras sociales y prepagas

**Depende de** `cobros`.

**Resuelve:** pacientes con obra social o prepaga: qué se le factura a cada una, presentaciones mensuales, cobros y débitos.

**Opciones y pantallas**
- **Alta de obras sociales** con valor por sesión, copago, código de prestador, día límite de presentación (1 a 28), plazo de pago, si exige autorización y notas con los requisitos. Se pueden cargar a mano o desde **prepagas precargadas** (OSDE, Swiss Medical, Galeno, SanCor Salud, Medicus) **solo con nombre y una nota**: los requisitos se confirman con cada prepaga y la app lo aclara (`ok` queda sin tildar hasta que lo confirmes).
- **Paciente con obra social**: obra social, valor para la obra social, número de afiliado, DNI, tope mensual y autorización por turno.
- **Presentación mensual** por obra social, con el estado de cada sesión: sin presentar, presentada, cobrada, débito.
- **Planilla de asistencia** para imprimir y hacer firmar (formato por paciente o por día; columnas configurables) y versión en CSV.
- **Débitos y reclamos**: marca la sesión debitada y arma el texto del reclamo.
- **"Preguntas para Prestadores"**: un texto listo para copiar y mandar a la obra social con lo que hay que averiguar.

**Datos:** `S.fin[]`, y en pacientes y turnos los campos `fid, osFee, afil, dni, tope, osAmt, osSt, auth`.

**Ganchos:** `pat.fields`, `ses.values.extra`, `ses.extra`, `pac.os`, `pac.sub`, `pac.info`, `hoy.sub`, `hist.sub`, `plata.sections`, `aj.sections`.

---

## `hc` · Historia clínica

**Resuelve:** cargar la historia entre sesiones de forma rápida, con firma y control de modificación.

**Opciones y pantallas**
- **Nota por turno** con las secciones de la profesión (Evolución, Plan… según el perfil) y **frases frecuentes** para tocar en vez de tipear. Las frases propias se pueden guardar desde la nota, se ordenan por uso y las menos usadas quedan plegadas.
- **Borrador** autoguardado: si salís o cambiás de app, no se pierde lo escrito.
- **Edición durante 24 horas**; después la nota se **firma sola** con huella SHA-256 encadenada. A partir de ahí solo admite **aclaraciones** vinculadas a la original.
- **Verificación**: al abrir la historia se recalcula la cadena; si alguna nota no coincide con su huella se muestra un aviso ("pudo haberse alterado fuera de la app").
- **Ficha del paciente**: nacimiento, DNI, motivo, diagnóstico, medicación, alergias y su historial de cambios.
- **Documentos**: consentimientos informados (4 modelos: tratamiento, atención a distancia, datos personales, menores de edad) que se imprimen y quedan registrados como nota de tipo `cons`; **constancia de asistencia**; **copia de la historia para el paciente**.
- **Buscador** dentro de la historia de un paciente.
- **Panel → Historia clínica: secciones y frases**: cambiar los nombres de secciones y las frases de la profesión.

**Datos:** bóveda (`note`, `draft`, `ficha`) — ver *Modelo de datos*. No toca turnos ni cobros.

**Reglas que cumple:** conservación de 10 años (el paciente con historia no se puede eliminar), integridad (firma encadenada) y aclaraciones en lugar de borrados.

---

## `fac` · Facturación y reportes

**Depende de** `cobros`.

**Resuelve:** facturar a ARCA, emitir recibos, llevar gastos y ver números.

**Opciones y pantallas**
- **Datos fiscales**: condición (monotributista, responsable inscripto, exento), CUIT, punto de venta, descripción por defecto y tope de la categoría (se muestra el porcentaje usado con alertas desde 75 % y 90 %).
- **Por facturar**: agrupa cobros por paciente y sesiones por obra social. Tocar "Facturar" abre una **factura asistida**: la app prepara todos los datos (tipo A/B/C, concepto, importe, receptor) para copiar a ARCA; después se anota número y CAE. "No facturo" los saca de la lista.
- **Recibos** con numeración propia, imprimibles.
- **Gastos**: por categoría (alquiler, monotributo, matrícula, seguro de mala praxis, supervisión, insumos, servicios, otros), con gastos fijos que se copian de un mes al siguiente.
- **Reportes** por mes y año y **exportación a Excel (CSV)**.
- **Datos fiscales de cada obra social** (razón social, CUIT, condición de IVA, domicilio) para facturarles.
- **Conector**: `FAC.provider` es un gancho. Si más adelante se registra un proveedor de emisión real, aparece "Emitir ahora". Ver [FACTURA-ELECTRONICA.md](FACTURA-ELECTRONICA.md).

**Datos:** `S.x.inv`, `S.x.exp`, `S.x.finx`, `S.x.cfg.fac`, `S.settings.cuit`; y en cobros y turnos las marcas `inv`, `rec`, `finv`.

---

## `agenda` · Agenda avanzada

**Resuelve:** avisar a los pacientes y manejar ausencias del profesional.

**Opciones y pantallas**
- **Recordatorios en tanda**: la lista de turnos del próximo día con turnos (hasta 4 días adelante). Cada botón abre WhatsApp con el mensaje armado; se marca "Avisado" y se puede "Reenviar". Sin teléfono válido ofrece cargarlo.
- **Mensaje editable** con variables `{nombre}`, `{dia}`, `{hora}`, `{link}` (videollamada) y `{firma}`; botón para volver al original.
- **Datos de contacto del paciente**: mail, si es online y su link de videollamada, responsable (menores).
- **Prestaciones al agendar**: botones con las prestaciones del Panel que completan duración y valor.
- **Aviso de superposición**: advierte si el turno pisa a otro.
- **Vacaciones y feriados**: cancela de una vez todos los turnos entre dos fechas.

**Datos:** `S.x.px`, `S.x.cfg.agenda`, `S.sessions[].rem`.

---

## `nube` · Modo online

**Apagado por defecto.** Ver el flujo de sincronización en [MODELO-DE-DATOS.md](MODELO-DE-DATOS.md) y la puesta en marcha en [MODO-ONLINE.md](MODO-ONLINE.md).

**Opciones y pantallas**
- **Activar** (Panel → Modo online): iniciar sesión con Google, Facebook (cuando el proveedor esté habilitado en Supabase) o email.
- **Estado** visible: Sincronizado, Sincronizando, Sin conexión, No se pudo sincronizar.
- **Sincronizar ahora**.
- **Hoja de conflicto** cuando hay que decidir entre versiones.
- **Eliminar cuenta**: borra la cuenta y todos sus bloques en la nube (derecho de supresión).
- Un dispositivo queda vinculado a **una cuenta**.

**Cuándo sincroniza:** al abrir, 2,5 segundos después de cada guardado (solo si hay cambios), y al volver a la app. Sin conexión espera y retoma.

**Importante:** cifrado de punta a punta. Supabase y el desarrollador no pueden leer nada. Requiere **Supabase Pro** para uso comercial (el plan gratuito pausa el proyecto por inactividad).

---

## Módulos de sistema

### `panel` · Panel de control
- **Mis datos**: nombre, matrícula, CUIT, domicilio, teléfono, mail, profesión.
- **Prestaciones y valores**: tipos de turno con duración y valor (se siembran según la profesión).
- **Aumentar aranceles**: sube todos los valores con un porcentaje (con deshacer).
- **Módulos**: interruptores, con sus dependencias.
- **Copia de seguridad**: última copia, recordatorio (cada semana, 2 semanas, mes o no), descargar, enviar, restaurar, espacio usado y guía para cambiar de teléfono.
- **Registro de actividad**: entradas, copias, exportaciones.
- **Puerta de inicio**: elegir profesión y módulos la primera vez.

### `legal` · Legales y privacidad
- **Puerta de términos**: antes de usar la app hay que aceptar la versión vigente (`LEGAL.V`); si cambia la versión, se vuelve a pedir.
- **Términos y condiciones**, **política de privacidad**, **guía de cumplimiento** (qué exige la ley con datos de pacientes).
- **Aviso de privacidad para pacientes** para imprimir.
- **Datos de un paciente**: entregarle una copia de todo lo registrado (derecho de acceso).
- **Zona de riesgo**: borrar todos los datos del dispositivo.

### `lic` · Licencias — ver [LICENCIAS-Y-APORTES.md](LICENCIAS-Y-APORTES.md)

### `don` · Aportes — ver [LICENCIAS-Y-APORTES.md](LICENCIAS-Y-APORTES.md)

### `ayuda` · Ayuda
Manual dentro de la app con buscador. Botón `?` junto al engranaje: abre la ayuda de lo que se está viendo. Se puede imprimir o guardar como PDF. Temas: Primeros pasos, Hoy, Pacientes, Cobros, Obras sociales, Historia clínica, Facturación, Agenda avanzada, Panel y módulos, Copia y seguridad, Modo online, Licencia y aportes, Privacidad y legales, Problemas frecuentes. No guarda datos propios.
