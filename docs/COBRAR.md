# Cómo cobrar Consultorio (fase 1: links de Mercado Pago)

## 1. Crear los 3 links (una sola vez)

En tu cuenta de Mercado Pago, creá un **link de pago** por cada plan, con monto fijo:

| Link | Monto | Descripción sugerida |
|---|---|---|
| Pago único | $89.000 | Consultorio, pago único: modo local con todos los módulos |
| Suscripción mensual | $9.900 | Consultorio, suscripción modo nube: 1 mes |
| Suscripción anual | $99.000 | Consultorio, suscripción modo nube: 1 año |

Los links están en `modules/lic.js` (`LINK_UNICO`, `LINK_MES`, `LINK_ANIO`, cargados el 15/12/2026). Si cambian, reemplazalos ahí y subí el número de versión en `sw.js`.

Con links de pago, la suscripción no se debita sola: cada mes (o año) el cliente vuelve a pagar y le mandás un código nuevo. La app le avisa 7 días antes del vencimiento y le da 7 días de gracia después.

## 2. Cuando entra un pago

1. Abrí `tools/codigos.html` en tu computadora y cargá tu clave privada (`consultorio-clave-privada.json`).
2. Elegí el tipo:
   - **Pago único** para el link de $89.000.
   - **Suscripción** + "+1 mes desde hoy" para $9.900, o "+1 año desde hoy" para $99.000. Si renueva antes de vencer, poné como fecha el vencimiento anterior más un mes o un año.
3. Escribí el nombre o el mail de quien pagó (lo ves en el detalle del pago en Mercado Pago).
4. "Generar código" y "Copiar mensaje para enviar". Mandalo al mail del pago o por WhatsApp.
5. La persona lo pega en Panel → Prueba, pago único y suscripción.

## 3. Arrepentimiento y bajas

- Si alguien pide la devolución dentro de los 10 días corridos de pagar, devolvé el pago desde Mercado Pago (Ley 24.240, art. 34). El código queda en su app, pero es una licencia de confianza.
- Para dar de baja una suscripción con links de pago no hay nada que cancelar: simplemente no renueva.

## Más adelante

- **Débito automático:** crear planes de suscripción en Mercado Pago (cobran solos cada mes o año).
- **Código automático:** una Edge Function de Supabase que reciba el aviso de pago de Mercado Pago, firme el código y lo mande por mail.

## Prueba del modo nube (sin pago)

Llega como mail "Quiero probar el modo nube de Consultorio". Antes de responder, revisá que el proyecto de Supabase esté activo (si está pausado, reactivalo). En `tools/codigos.html` elegí **Prueba del modo nube**, dejá la fecha (14 días) o cambiala, generá el código y mandá el mensaje que arma la página.
