# Casos de uso

Lo que hace cada tipo de usuario con la app, paso por paso.

```mermaid
flowchart LR
  subgraph Actores
    PRO(["Profesional de la salud<br/>(usuario principal)"])
    PAC(["Paciente<br/>(no usa la app: recibe mensajes y documentos)"])
    DEV(["Desarrollador / vendedor"])
    OS(["Obra social / prepaga"])
    ARCA(["ARCA"])
  end
  PRO --> A["Agendar y atender"]
  PRO --> B["Cobrar y controlar deudas"]
  PRO --> C["Registrar la historia clínica"]
  PRO --> D["Presentar a obras sociales"]
  PRO --> E["Facturar y ver números"]
  PRO --> F["Proteger y respaldar datos"]
  PRO --> G["Usar en varios dispositivos"]
  A -. recordatorio .-> PAC
  B -. aviso de deuda .-> PAC
  C -. copia / constancia / consentimiento .-> PAC
  D --> OS
  E --> ARCA
  DEV --> H["Emitir licencias y aportes"]
  H --> PRO
```

## Casos del profesional

### CU-01 · Empezar a usar la app
**Módulos:** base, panel, legal.

1. Abre la app (instalada o desde el navegador). Elige su **clave de cifrado** (para las copias y el modo online) y toca **Empezar**. Para entrar no se pide clave.
2. Acepta los términos y la política de privacidad (puerta de **legal**).
3. Elige su profesión y qué módulos quiere (puerta de **panel**). La app siembra prestaciones, secciones de la historia y frases propias de esa profesión.
4. Carga su nombre, matrícula y CUIT en Ajustes.

**Resultado:** consultorio listo, con vocabulario adaptado ("sesión" o "consulta").

### CU-02 · Dar de alta un paciente
1. En **Pacientes** (o desde un turno nuevo), toca **+**.
2. Completa nombre, teléfono y notas. Si **Cobros** está activo, el valor por sesión (propone el último). Si **Obras sociales** está activo, la obra social, afiliado, DNI y tope.

**Variantes:** archivar, editar, eliminar (con confirmación; no si tiene historia clínica).

### CU-03 · Agendar turnos, incluso periódicos
1. En **Hoy**, toca **+**; elige paciente, fecha y hora.
2. En **repetir**, elige por ejemplo "Cada semana · 12 veces".
3. Guarda. Aparecen todos los turnos de la serie, con aviso si alguno se superpone con otro.

**Variantes:** editar un turno o toda la serie; borrar la serie; **renovar** una serie que termina (aviso en Hoy); **cancelar un período** por vacaciones o feriados (agenda avanzada).

### CU-04 · Marcar asistencia y cerrar el día
1. En **Hoy**, tilda cada turno que asistió. Para otro estado, toca el turno: Canceló (avisó a tiempo), Canceló tarde, Faltó.
2. Los turnos pasados sin cerrar aparecen como "Sin cerrar" y un aviso arriba permite revisarlos.

**Regla:** según Ajustes → Cobros, la cancelación tardía y la falta se cobran o no.

### CU-05 · Cobrar una sesión
**Módulo:** cobros.
1. Tilda "asistió". Debajo del turno aparece que el paciente debe un monto.
2. Toca **Cobrar** (o "cobrar todo" en la ficha). Elige medio de pago (recuerda el último).
3. La deuda del paciente baja; los pagos se aplican a las sesiones más viejas primero.

**Deshacer:** el aviso inferior permite revertir el cobro.

### CU-06 · Reclamar una deuda
**Módulo:** cobros.
1. En **Plata → Reporte de deudas**, filtra por antigüedad, monto o obra social.
2. Elige o deja en automático el tono (amable, recordatorio, formal según la antigüedad).
3. Toca el botón de WhatsApp de cada paciente: se abre el chat con el mensaje armado, con tu alias para pagar.

### CU-07 · Recordar los turnos de mañana
**Módulo:** agenda.
1. Abre **Recordatorios**: la lista de turnos del próximo día con turnos.
2. Toca **Avisar** en cada uno: WhatsApp se abre con el texto listo; solo enviar.
3. El turno queda marcado "Avisado" (y se puede reenviar).

### CU-08 · Cargar la historia clínica entre sesiones
**Módulo:** hc.
1. En la ficha o desde el turno, toca **+ Nota**.
2. Escribe en las secciones de tu profesión, apoyándote en las **frases frecuentes** (se ordenan por uso). Si salís de la app, queda un **borrador**.
3. Guarda. Durante 24 horas se puede corregir.
4. Pasado ese plazo la nota se **firma sola**. Si hay que corregir algo, se agrega una **aclaración**.

**Variantes:** completar la **ficha** (motivo, diagnóstico, medicación, alergias), buscar dentro de la historia.

### CU-09 · Entregar documentos al paciente
**Módulo:** hc y legal.
- **Consentimiento informado** (tratamiento, atención a distancia, datos personales, menores): se imprime para que lo firme el paciente y queda anotado en la historia.
- **Constancia de asistencia**: sin diagnóstico ni motivo.
- **Copia de la historia clínica** o **datos del paciente** (derecho de acceso).
- **Aviso de privacidad** para dejar en el consultorio.

### CU-10 · Atender por obra social o prepaga
**Módulos:** os, cobros.
1. Da de alta la obra social (a mano o desde una prepaga precargada) con valor, día límite de presentación y requisitos.
2. Asigna la obra social al paciente, con afiliado y tope mensual. Cada turno nuevo guarda lo que corresponde facturarle.
3. A fin de mes, en **Plata → la obra social**, revisa las sesiones del mes e imprime la **planilla de asistencia** para hacer firmar.
4. Marca **Presentada** y, cuando paga, **Cobrada**. Si hay débito, **Débito** y genera el texto del **reclamo**.

### CU-11 · Facturar
**Módulo:** fac.
1. Completa los **datos fiscales** una vez (condición, CUIT, punto de venta, tope de categoría).
2. En **Comprobantes → Por facturar**, toca **Facturar** en un paciente: la app prepara todos los datos de la factura.
3. Emite la factura en ARCA siguiendo la guía y vuelve a la app a anotar **número y CAE**.
4. Para un cobro puntual, emite un **recibo** numerado.

### CU-12 · Controlar gastos y números
**Módulo:** fac y cobros.
- **Plata**: lo cobrado, facturado, programado y las deudas del mes.
- **Gastos**: carga por categoría; los fijos se copian de un mes al siguiente.
- **Reportes** mensuales y anuales; **exportación a Excel**.
- Barra de **tope de monotributo** con alertas al acercarse.

### CU-13 · Subir los aranceles
1. **Panel → Aumentar aranceles**, ingresa un porcentaje.
2. La app actualiza prestaciones y valores; se puede **deshacer**.

### CU-14 · Hacer y restaurar una copia de seguridad
1. **Panel → Copia de seguridad → Descargar** o **Enviar copia** (a Drive, mail o WhatsApp).
2. Para restaurar o cambiar de teléfono: instalar la app, **Restaurar una copia** y escribir una sola vez la clave de cifrado de esa copia.

La app recuerda hacerlo con la frecuencia elegida.

### CU-15 · Usar la app en varios dispositivos
**Módulo:** nube (online).
1. **Panel → Modo online → Activar**; iniciar sesión con Google, Facebook o email.
2. En el otro dispositivo, instalar la app, activar el modo online con la misma cuenta y escribir una sola vez la misma clave de cifrado.
3. Los cambios se unen solos; si no hay conexión, se sincroniza al volver.

### CU-16 · Dejar de usar la app y llevarse todo
- **Exportar** la copia completa.
- **Datos de un paciente** para entregarle una copia.
- **Eliminar cuenta** (online) y **Borrar todos los datos de este dispositivo** (zona de riesgo).

### CU-17 · Administrar módulos y licencias
1. **Panel → Módulos**: prender y apagar (se respetan dependencias; los datos no se pierden).
2. **Panel → Licencias**: ver el estado de cada módulo de pago y pegar un código.

## Casos del desarrollador

### CU-20 · Emitir una licencia o un aporte
1. Recibe el pago y el comprobante.
2. Abre `tools/codigos.html`, carga la clave privada, elige tipo y módulos y escribe el nombre del cliente.
3. Copia el mensaje y se lo manda. El cliente lo pega en la app.

### CU-21 · Publicar una versión
1. Cambia el código, corre las pruebas, sube la constante de caché de `sw.js`.
2. Hace *push* a `main`: GitHub Pages publica solo.
3. Los usuarios la ven en su **segunda apertura**.

### CU-22 · Poner un módulo en venta
1. Cambia su `tier` a `'paid'` en `CX.def`; opcional `price` y `trial`.
2. Completa `LIC.PRECIO` y `LIC.LINK_PAGO`.
3. Genera códigos `t:'mod'` para los compradores.

## Casos que el sistema ejecuta solo

| Caso | Disparador | Qué hace |
|---|---|---|
| Firmar notas vencidas | `save` y al abrir una historia | Pasadas 24 h, firma la nota con huella encadenada |
| Autoguardar borrador | Al escribir y al ocultar la app | Guarda lo escrito cifrado |
| Aprender montos | Al guardar un valor | Los frecuentes aparecen como botones |
| Recordar copia de seguridad | Al abrir Hoy | Avisa si pasó el plazo o si nunca se hizo |
| Avisar fin de prueba | `ready` | Un aviso diario en los últimos 7 días |
| Sincronizar | `save`, volver a la app, abrir | Une los cambios con la nube |
