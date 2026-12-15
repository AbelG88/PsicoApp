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

1. **Prueba:** al primer uso se guarda `S.x.lic.inicio`. Durante `LIC.TRIAL_DIAS` (60) días funciona todo, también el modo nube. Quien ya usaba la app arranca la prueba el día que le llega esta versión. La primera vez se muestra una hoja con los dos planes.
2. **Pago único:** código firmado `t:'lic'`, sin vencimiento. Habilita todos los módulos pagos (y los futuros, que se marcan `tier:'paid'`). No habilita el modo nube.
3. **Suscripción:** código firmado `t:'sus'` con `h:'AAAA-MM-DD'` (último día pagado). Habilita modo nube y todos los módulos. Renovar = otro código con fecha nueva. 7 días de gracia (`LIC.GRACIA_DIAS`).
4. Los códigos se generan con `tools/codigos.html` y se validan sin internet con la clave pública. Los `mod` (módulos sueltos) siguen valiendo.
5. **Sin plan** (`LIC.AL_VENCER='lectura'`): los módulos pagos quedan en **solo lectura** (ver, imprimir, copiar, exportar; lista en `LIC.LECTURA`). La base sigue andando. El modo nube deja de sincronizar; los datos ya están en el dispositivo, y en un dispositivo vacío se puede entrar para traerlos. Nada se borra.
6. **Dónde se explica:** Panel → Prueba, pago único y suscripción; la hoja de bienvenida; el aviso de solo lectura; y la pantalla del modo nube.

**Limitación:** el control vive en el dispositivo; un usuario técnico puede saltearlo. Es una licencia de confianza. El modo nube podría validar la suscripción en el servidor si hace falta.

## Cobro (a definir)

- **Fase 1, sin integración:** `LIC.PRECIO_UNICO` / `LIC.LINK_UNICO` y `LIC.PRECIO_SUS` / `LIC.LINK_SUS` con links de Mercado Pago. Al ver el pago se genera el código y se manda por mail o WhatsApp.
- **Fase 2, automática:** suscripción de Mercado Pago (preapproval) + Edge Function de Supabase que recibe el webhook, firma el código con la clave privada guardada como secreto y lo entrega.

## Decisiones pendientes

1. Precios del pago único y de la suscripción, y período.
2. Medio de pago.

## Pruebas hechas

jsdom, 41 controles: prueba de 60 días, hoja con los dos planes, solo lectura al vencer, la base sigue, historia clínica en solo lectura (ver y exportar sí, notas no), turno nuevo se guarda, pago único habilita módulos y no la nube, suscripción habilita las dos cosas, gracia, código vencido rechazado, términos nuevos pedidos. Modo nube real (Supabase) y `tests/` (Chrome) sin correr.
