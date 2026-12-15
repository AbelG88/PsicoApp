# Prueba gratis y suscripción (prototipo)

Rama `prueba-y-suscripcion`. Todavía **no cobra nada**: no hay link de pago ni proveedor conectado. Los textos legales son un borrador para revisar con un/a abogado/a.

## Qué es gratis y qué es pago

| | Gratis siempre | Pago (prueba y después suscripción) |
|---|---|---|
| Agenda y pacientes (Hoy, Pacientes) | ✓ | |
| Historia clínica | ✓ (propuesta: es una obligación legal y el paciente tiene derecho a su copia) | |
| Copias de seguridad cifradas | ✓ | |
| Cobros y deudas (`cobros`) | | ✓ |
| Obras sociales y prepagas (`os`) | | ✓ |
| Facturación y reportes (`fac`) | | ✓ |
| Agenda avanzada (`agenda`) | | ✓ |
| Modo online: base de datos y resguardo en la nube (`nube`) | | ✓ |

Para cambiar qué es pago alcanza con poner o sacar `tier:'paid'` en el `CX.def` del módulo.

## Cómo funciona

1. **Prueba:** al primer uso se guarda `S.x.lic.inicio`. Durante `LIC.TRIAL_DIAS` días (hoy 30, a definir) todo funciona. Quien ya usaba la app arranca la prueba el día que le llega esta versión.
2. **Suscripción:** un código firmado `t:'sus'` con `h:'AAAA-MM-DD'` (último día pagado). Se genera con `tools/codigos.html` ("Suscripción (vence en una fecha)") y se valida sin internet con la clave pública. Renovar = otro código con fecha nueva. Los códigos viejos `lic` y `mod` siguen valiendo sin vencimiento.
3. **Gracia:** `LIC.GRACIA_DIAS` (7) días después del vencimiento todo sigue andando, con aviso diario.
4. **Sin prueba ni suscripción** (`LIC.AL_VENCER='lectura'`): los módulos pagos quedan a la vista en **solo lectura**. Se puede navegar, ver, imprimir, copiar textos y exportar (CSV y copia de seguridad); no se cargan datos nuevos en esos módulos (aparece un aviso con el botón para activar el código). Lo que se puede hacer en solo lectura está en `LIC.LECTURA`. Las formas de la base (turnos, pacientes) siguen andando: si un módulo vencido les agrega algo, ese agregado se saltea.
5. **Modo online vencido:** deja de sincronizar. Como la app guarda todo en el dispositivo, no se pierde nada. En un dispositivo vacío se puede entrar con la cuenta para traer los datos. Desconectar y borrar la cuenta siguen disponibles.
6. **Avisos:** 7 días antes del fin de la prueba o de la suscripción, en la gracia y en solo lectura, un aviso por día.

Con `LIC.AL_VENCER='oculto'` vuelve el comportamiento anterior (los módulos vencidos se ocultan; los datos quedan en la copia).

**Limitación:** el control vive en el dispositivo; un usuario técnico puede saltearlo. Es una licencia de confianza. Si hace falta más control, el modo online (Supabase) puede validar la suscripción en el servidor.

## Cobro (a definir)

- **Fase 1, sin integración:** link de pago o de suscripción de Mercado Pago en `LIC.LINK_PAGO` y precio en `LIC.PRECIO`. Al ver el pago, se genera el código con `tools/codigos.html` y se manda por mail o WhatsApp. Cero infraestructura nueva.
- **Fase 2, automática:** suscripción de Mercado Pago (preapproval) + una Edge Function de Supabase que recibe el webhook del pago, firma el código con la clave privada guardada como secreto y lo deja disponible para la cuenta online (o lo manda por mail). Requiere cuenta de vendedor de Mercado Pago y guardar la clave privada en Supabase.

## Decisiones pendientes

1. Días de prueba.
2. Precio y período (mensual, anual o ambos).
3. Medio de pago.
4. Qué pasa al vencer (solo lectura u oculto) y si la historia clínica queda gratis.

## Pruebas hechas

En jsdom (sin Chrome): prueba que arranca hoy, módulos activos en la prueba, solo lectura a los 31 días (ver y exportar sí, cargar no, con aviso), historia clínica y base siguen andando, turno nuevo de la base se guarda, modo online sin sincronizar pero con entrada y borrado, código vencido rechazado, código vigente activa, gracia de 7 días y vuelta a solo lectura, términos nuevos pedidos a quien aceptó los viejos. El modo online real (Supabase) y `tests/` (Chrome) no se corrieron.
