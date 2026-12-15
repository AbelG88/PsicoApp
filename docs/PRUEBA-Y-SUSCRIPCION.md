# Prueba gratis, pago único y suscripción (prototipo)

Rama `prueba-y-suscripcion`. Todavía **no cobra nada**: no hay links de pago ni proveedor conectado. Los textos legales son un borrador para revisar con un/a abogado/a.

## Los planes

| | Gratis siempre | Prueba (60 días) | Pago único · Modo local | Suscripción · Modo nube |
|---|---|---|---|---|
| Agenda, pacientes, copias | ✓ | ✓ | ✓ | ✓ |
| Historia clínica (sin plan: solo lectura, se ve, imprime y entrega al paciente) | | ✓ | ✓ | ✓ |
| Cobros, obras sociales, facturación, agenda avanzada | | ✓ | ✓ | ✓ |
| Módulos nuevos que salgan | | ✓ | ✓ | ✓ |
| Modo nube: base de datos con resguardo y sincronización | | ✓ | | ✓ |
| Vence | | a los 60 días | nunca | al fin de cada período (+7 días de gracia) |

"Gratis siempre" lo confirmó Abel el 15/12: agenda, pacientes y copias. Para cambiar qué es pago alcanza con poner o sacar `tier:'paid'` en el `CX.def` del módulo.

## Cómo funciona

1. **Prueba:** al primer uso se guarda `S.x.lic.inicio`. Durante `LIC.TRIAL_DIAS` (60) días funcionan todos los módulos. **El modo nube no entra en la prueba.** Quien ya usaba la app arranca la prueba el día que le llega esta versión. La primera vez se muestra una hoja con los dos planes.
2. **Pago único:** código firmado `t:'lic'`, sin vencimiento. Habilita todos los módulos pagos (y los futuros, que se marcan `tier:'paid'`). No habilita el modo nube.
3. **Prueba del modo nube:** se pide desde la app (botón "Pedir una prueba del modo nube", abre un mail a `LEGAL.CONTACTO`). Abel la habilita a mano con un código `t:'nub'` y `h:'AAAA-MM-DD'` (por defecto 14 días, en `tools/codigos.html`). Solo habilita el modo nube; antes de mandarlo, revisar que el proyecto de Supabase esté activo.
3b. **Suscripción:** código firmado `t:'sus'` con `h:'AAAA-MM-DD'` (último día pagado). Habilita modo nube y todos los módulos. Renovar = otro código con fecha nueva. 7 días de gracia (`LIC.GRACIA_DIAS`).
4. Los códigos se generan con `tools/codigos.html` y se validan sin internet con la clave pública. Los `mod` (módulos sueltos) siguen valiendo.
5. **Sin plan** (`LIC.AL_VENCER='lectura'`): los módulos pagos quedan en **solo lectura** (ver, imprimir, copiar, exportar; lista en `LIC.LECTURA`). La base sigue andando. El modo nube deja de sincronizar; los datos ya están en el dispositivo, y en un dispositivo vacío se puede entrar para traerlos. Nada se borra.
6. **Dónde se explica:** Panel → Prueba, pago único y suscripción; la hoja de bienvenida; el aviso de solo lectura; y la pantalla del modo nube.

**Limitación:** el control vive en el dispositivo; un usuario técnico puede saltearlo. Es una licencia de confianza. El modo nube podría validar la suscripción en el servidor si hace falta.

## Cobro (a definir)

- **Fase 1, sin integración:** links de Mercado Pago en `LIC.LINK_UNICO`, `LIC.LINK_MES` y `LIC.LINK_ANIO` (vacíos = se pide por mail). Al ver el pago se genera el código y se manda por mail o WhatsApp.
- **Fase 2, automática:** suscripción de Mercado Pago (preapproval) + Edge Function de Supabase que recibe el webhook, firma el código con la clave privada guardada como secreto y lo entrega.

## Precios (decididos el 15/12/2026)

- Pago único: $89.000.
- Suscripción: $9.900 por mes o $99.000 por año (2 meses gratis). En `tools/codigos.html`, "+1 mes" o "+1 año" arman la fecha de vencimiento.

Referencia (precios por mes revisados en oct. 2026): Turnito Plus $12.000, AgendaPro Individual $13.900, AgendApp $18.000, PsicoAgenda $20.000, MedicAI $31.339.

## Recordatorios por WhatsApp

Ya existen en la agenda avanzada: recordatorios en tanda para el día siguiente, cada uno abre WhatsApp con el mensaje listo y se manda con un toque. Un envío automático sin tocar nada necesitaría la API de WhatsApp Business (Meta), con costo por mensaje y un servidor; quedaría para la suscripción.

## Decisiones pendientes

1. Medio de pago.

## Pruebas hechas

jsdom, 41 controles: prueba de 60 días, hoja con los dos planes, solo lectura al vencer, la base sigue, historia clínica en solo lectura (ver y exportar sí, notas no), turno nuevo se guarda, pago único habilita módulos y no la nube, suscripción habilita las dos cosas, gracia, código vencido rechazado, términos nuevos pedidos. Modo nube real (Supabase) y `tests/` (Chrome) sin correr.
