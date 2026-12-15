'use strict';
/* Manual de uso y ayuda dentro de la app.
   - Panel → "Manual de uso y ayuda": temas con buscador y lista de primeros pasos.
   - Botón "?" en cada pantalla: abre la ayuda de lo que estás viendo.
   - Se puede imprimir o guardar como PDF.
   Funciona sin conexión y no guarda datos propios. */
const AY={
  /* Cada tema: id, título, subtítulo, palabras para el buscador y contenido (HTML).
     Se escribe "sesión"; en las profesiones que usan "consulta" la app lo cambia sola. */
  T:[
    {id:'inicio',t:'Primeros pasos',s:'Clave de cifrado, profesión y primeros datos',k:'empezar comenzar clave contraseña instalar pantalla inicio profesión nombre',h:`
      <p>Consultorio guarda todo <b>en este dispositivo</b>, cifrado. No hace falta cuenta ni conexión para usarlo, y para entrar no se pide clave.</p>
      <h3 class="sec">La primera vez</h3>
      <ol class="ayl">
        <li>En la primera pantalla elegí tu <b>clave de cifrado</b> (al menos 6 caracteres) y tocá <b>Empezar</b>. Esa clave cifra tus copias de seguridad y el modo online; para entrar a la app no se pide. <span class="warnt">Si la olvidás no hay forma de recuperarla.</span> Podés cambiarla en Panel.</li>
        <li><b>Elegí tu profesión</b> y cómo querés que figure tu nombre. Eso adapta los nombres (sesión o consulta), las secciones de la historia clínica y las prestaciones de ejemplo.</li>
        <li><b>Prendé los módulos</b> que vas a usar. Después podés cambiarlos en Panel → Módulos.</li>
      </ol>
      <h3 class="sec">Después</h3>
      <ol class="ayl">
        <li>Cargá tu primer paciente en la pestaña <b>Pacientes</b> (botón +).</li>
        <li>Agendá un turno en <b>Hoy</b> (botón +).</li>
        <li>Completá <b>Panel → Mis datos</b>: matrícula, CUIT, alias. Salen en recibos, constancias y mensajes de deuda.</li>
        <li>Hacé tu primera <b>copia de seguridad</b> (Panel → Copia de seguridad). La app te lo recuerda cada semana.</li>
      </ol>
      <h3 class="sec">Usarla como una app</h3>
      <p><b>Android (Chrome):</b> menú ⋮ → "Instalar app" o "Agregar a pantalla principal".<br><b>iPhone (Safari):</b> botón Compartir → "Agregar a pantalla de inicio".</p>
      <p class="mut">Una vez abierta, funciona sin internet.</p>`},

    {id:'turnos',t:'Hoy: agenda y turnos',s:'Agendar, repetir, marcar asistencia',k:'agenda turno agendar repetir serie semanal asistio faltó cancelo cancelar renovar semana mes calendario',h:`
      <p>La pestaña <b>Hoy</b> muestra los turnos del día. Con las flechas pasás de un día a otro, y <b>Ver mes / Ver semana</b> cambia la vista de calendario.</p>
      <h3 class="sec">Agendar un turno</h3>
      <ol class="ayl">
        <li>Tocá el botón <b>+</b> (abajo a la derecha).</li>
        <li>Elegí el paciente, la fecha, la hora y el valor. Los montos que más usás aparecen como botones.</li>
        <li>En <b>Repetir</b> elegí si es un turno suelto o una serie: cada semana (4, 8, 12, 24 veces o todo el año) o cada 2 semanas.</li>
      </ol>
      <p>Si el paciente tiene obra social, también se carga lo que paga la obra social y, si la exige, el número de autorización.</p>
      <h3 class="sec">Marcar cómo salió</h3>
      <ul class="ayl">
        <li>Tocá el <b>círculo ✓</b> del turno para marcarlo como <b>Asistió</b>. Tocalo de nuevo para deshacerlo.</li>
        <li>El círculo de cada turno marca que el paciente <b>vino</b>; no marca el pago (eso se ve en Plata).</li>
        <li>Para <b>Canceló con aviso</b>, <b>Canceló tarde</b> o <b>Faltó sin avisar</b>, tocá el turno y cambiá el estado. Ahí mismo elegís si ese turno <b>se cobra o no</b>; viene marcado según tus Ajustes.</li>
        <li>Un turno pasado que sigue en "Programado" se ve como <b>Sin cerrar</b>: es un recordatorio de que falta marcarlo.</li>
      </ul>
      <h3 class="sec">Cambios en una serie</h3>
      <p>Si cambiás la hora, el valor o la fecha de un turno que es parte de una serie, la app te pregunta si querés aplicarlo también a los turnos siguientes.</p>
      <p>Cuando una serie está por terminar aparece el botón <b>Renovar 4</b>, que agenda 4 turnos más con el mismo ritmo.</p>
      <h3 class="sec">Si te equivocaste</h3>
      <p>Al agendar una serie aparece un aviso con <b>Deshacer</b>. Un turno individual se puede borrar desde su pantalla de edición.</p>`},

    {id:'pacientes',t:'Pacientes',s:'Alta, obra social, archivar',k:'paciente alta nuevo editar archivar archivados eliminar obra social prepaga afiliado dni tope buscar',h:`
      <p>En <b>Pacientes</b> están todos tus pacientes, con un buscador arriba y el saldo que debe cada uno.</p>
      <h3 class="sec">Agregar un paciente</h3>
      <p>Botón <b>+</b>. Nombre, teléfono, valor de la sesión y notas. Si se atiende por obra social o prepaga, elegila en la lista (o agregá una nueva ahí mismo) y completá afiliado, DNI, lo que paga la obra social y, si existe, el tope de sesiones por mes: la app te avisa cuando lo alcanzás.</p>
      <h3 class="sec">En la ficha del paciente</h3>
      <ul class="ayl">
        <li><b>Cobrar</b>: registra un pago (ver el tema "Cobros y deudas").</li>
        <li><b>Historial</b>: turnos y cobros en orden, con lo que falta pagar.</li>
        <li><b>Historia clínica</b> y <b>Contacto y modalidad</b>, si tenés esos módulos prendidos.</li>
        <li><b>Editar</b> y <b>Archivar paciente</b>. Para <b>eliminar</b> un paciente entrá a Editar: está al final y pide escribir su nombre para confirmar. Si tiene historia clínica no se puede eliminar, solo archivar.</li>
      </ul>
      <div class="box"><b>Archivar o eliminar</b><p class="mut" style="margin:.3em 0 0">Archivar oculta al paciente de las listas y de los turnos nuevos, pero conserva su historial y su deuda. Al pie de la lista de Pacientes está <b>Ver archivados</b>, y en la ficha del paciente <b>Reactivar paciente</b> lo vuelve a las listas. Eliminar borra todo lo del paciente: usalo solo si cargaste uno por error.</p></div>`},

    {id:'cobros',t:'Cobros y deudas',s:'Registrar pagos, avisar, reportes',k:'cobro cobrar pago deuda debe saldo transferencia efectivo mercado pago mensaje aviso reclamar monto frecuente plata proyectado',h:`
      <p>La pestaña <b>Plata</b> resume el mes: lo facturado, lo proyectado (facturado más los turnos que todavía faltan) y cuánto te deben los pacientes.</p>
      <h3 class="sec">Registrar un cobro</h3>
      <ol class="ayl">
        <li>Botón <b>+</b> en Plata, o <b>Cobrar</b> en la ficha del paciente.</li>
        <li>Fecha, importe y medio: Transferencia, Efectivo, Mercado Pago u Otro.</li>
      </ol>
      <p>Los pagos se aplican a las sesiones <b>más viejas primero</b>. Si el paciente debe todo lo pendiente, el botón <b>Cobrar $…</b> de la lista de deudas lo registra de una vez con el último medio usado. Para borrar un cobro, tocalo en el historial.</p>
      <h3 class="sec">Avisar una deuda</h3>
      <p>En el <b>Reporte de deudas</b>, cada paciente con teléfono tiene un botón <b>Avisar</b>: abre WhatsApp con el mensaje ya armado, con el detalle de las sesiones pendientes y tu alias (cargalo en Panel → Mis datos). El tono (Amable, Recordatorio o Formal) es <b>automático según la antigüedad de la deuda</b>, y lo podés cambiar. La app anota la fecha del último aviso para que no avises dos veces sin querer. En la ficha del paciente también podés <b>Copiar mensaje</b>.</p>
      <h3 class="sec">Reporte de deudas</h3>
      <p>Lista de quién debe, desde cuándo y cuánto, con filtros y <b>Descargar lista</b> para abrirla en Excel. Se abre desde <b>Plata → Deudas</b>.</p>
      <h3 class="sec">Montos frecuentes</h3>
      <p>La app aprende los valores que más usás y te los ofrece como botones al cargar turnos y cobros. Los administrás en Panel → "Obras sociales, montos y cobro de ausencias".</p>`},

    {id:'os',t:'Obras sociales y prepagas',s:'Presentar, cobrar, débitos y reclamos',k:'obra social prepaga presentar presentado planilla asistencia debito reclamo refacturar codigo plazo autorizacion copago',h:`
      <p>Cargá cada obra social o prepaga en <b>Plata → Obras sociales y prepagas</b>: valor por sesión, copago, código de prestador, día límite para presentar, plazo de pago y si exige autorización.</p>
      <h3 class="sec">El recorrido de cada sesión</h3>
      <ol class="ayl">
        <li><b>Por presentar</b>: sesiones asistidas del mes. Cuando las llevás a la obra social, tocá <b>Marcar presentado</b>.</li>
        <li><b>Presentado, sin cobrar</b>: cuando la obra social paga, tocá <b>Cobrada</b> en cada sesión, o <b>Marcar todo como cobrado</b>.</li>
        <li><b>Débito</b>: si la obra social rechazó o descontó una sesión, marcala como débito y anotá el motivo.</li>
        <li><b>Débitos para reclamar</b>: desde ahí podés <b>Copiar reclamo</b> (texto listo para mandar) o <b>Refacturar</b> para volver a presentarla.</li>
      </ol>
      <h3 class="sec">Planilla de asistencia</h3>
      <p>Genera, por obra social y por mes, la planilla para firmar con el formato que configuraste. <b>Descargar planilla</b> la baja para Excel.</p>
      <p class="mut">Cada obra social tiene su propio modelo y muchas exigen el suyo. Si es tu caso, cargá el link del modelo oficial al editarla. Los requisitos cambian: confirmá fechas y formatos en su instructivo de prestadores.</p>`},

    {id:'hc',t:'Historia clínica',s:'Notas por turno, ficha, firma y consentimientos',k:'historia clinica nota evolucion ficha firma aclaracion consentimiento constancia frases documentos paciente copia',h:`
      <p>Módulo <b>Historia clínica</b> (se prende en Panel → Módulos). Está pensado para cargar una nota en menos de un minuto.</p>
      <h3 class="sec">Cargar una nota</h3>
      <ul class="ayl">
        <li>En cada turno de <b>Hoy</b> aparece <b>+ Nota</b>. Cuando ya tiene una, se ve <b>✓ Nota</b>.</li>
        <li>También desde la ficha del paciente → <b>Historia clínica</b> → <b>+ Nota</b>.</li>
        <li>Las <b>frases rápidas</b> son botones: un toque las inserta donde está el cursor. Las que más usás pasan al principio y el resto queda en "Más frases".</li>
        <li><b>＋ Guardar como frase</b>: escribí algo que repetís, dejá el cursor al final (o seleccionalo) y tocá el botón. Queda guardado como frase tuya. Se editan en "Editar mis frases".</li>
        <li><b>Copiar la anterior</b> trae el texto de la última nota para editarlo.</li>
        <li>Se guarda sola mientras escribís.</li>
      </ul>
      <h3 class="sec">Firma y correcciones</h3>
      <p>Cada nota se puede <b>corregir durante 24 horas</b>. Después queda <b>firmada</b> con tu nombre y ya no se modifica ni se borra: si hay un error se agrega una <b>aclaración</b> vinculada a la nota. Podés adelantar la firma con <b>Firmar ahora</b>.</p>
      <h3 class="sec">Ficha del paciente</h3>
      <p>Motivo de consulta, antecedentes y medicación siempre a la vista. Completala una vez.</p>
      <h3 class="sec">Documentos</h3>
      <ul class="ayl">
        <li><b>Consentimientos</b>: modelos para imprimir y firmar (<b>Imprimir para firmar</b>). Después, <b>Registrar que lo firmó</b>.</li>
        <li><b>Constancia de asistencia</b>.</li>
        <li><b>Copia para el paciente</b>: su historia clínica para entregársela.</li>
      </ul>
      <h3 class="sec">Personalizar</h3>
      <p>Panel → "Historia clínica: secciones y frases": elegí las secciones (con una sola, la nota es un único cuadro de texto, lo más rápido) y tus frases.</p>
      <div class="box"><p class="mut" style="margin:0">La historia clínica debe conservarse al menos 10 años. Los textos de los documentos son modelos generales: adaptalos a tu práctica y a lo que indique tu colegio profesional. No funciona en modo incógnito del navegador.</p></div>`},

    {id:'fac',t:'Facturación y reportes',s:'Facturas para ARCA, recibos, gastos, Excel',k:'factura facturacion arca afip cuit recibo comprobante gasto reporte excel csv monotributo tope punto de venta cae',h:`
      <p>Módulo <b>Facturación y reportes</b>. En la pestaña <b>Plata</b> aparecen tres accesos: Comprobantes, Gastos y Reportes.</p>
      <h3 class="sec">Antes de empezar</h3>
      <p>Cargá tus <b>datos fiscales</b> (Panel → "Facturación: datos fiscales"): condición, CUIT, razón social, punto de venta y, si querés, el tope de tu categoría para que la app te avise cuánto llevás facturado en 12 meses. Los topes cambian: actualizalo en cada recategorización.</p>
      <h3 class="sec">Facturar un cobro</h3>
      <div class="box"><b>Importante:</b> la factura electrónica se emite en ARCA. La app <b>no emite</b>: prepara los datos para que los copies, y guarda el número y el CAE que te da ARCA.</div>
      <ol class="ayl">
        <li>En <b>Comprobantes</b> están los cobros <b>por facturar</b>. Tocá <b>Facturar</b>.</li>
        <li>Seguí los pasos: copiá cada dato en "Comprobantes en línea" de ARCA.</li>
        <li>Cuando ARCA te dé el número y el CAE, <b>Completar emisión</b> o <b>Guardar como emitida</b>.</li>
        <li>Si un cobro no se factura, tocá <b>No facturo</b>. Con <b>Guardar para después</b> queda pendiente.</li>
      </ol>
      <p>Una factura emitida se anula en ARCA con una nota de crédito; acá solo se marca para que los cobros vuelvan a "por facturar".</p>
      <h3 class="sec">Recibos</h3>
      <p>El recibo es una constancia de pago para el paciente (<b>Imprimir</b> o guardar como PDF). <b>No reemplaza a la factura.</b></p>
      <h3 class="sec">Gastos</h3>
      <p>Cargá tus gastos del mes. <b>Repetir los gastos fijos del mes anterior</b> los copia de una vez.</p>
      <h3 class="sec">Reportes</h3>
      <p>Mes por mes, trabajo por origen (particular u obra social), cobros por medio de pago y asistencia. <b>Exportar a Excel</b> baja archivos CSV.</p>
      <p class="mut">Los archivos exportados no están cifrados: cuidá a quién se los mandás.</p>`},

    {id:'agenda',t:'Agenda avanzada',s:'Recordatorios por WhatsApp, vacaciones',k:'recordatorio whatsapp aviso vacaciones feriados superpuesto online videollamada mensaje turno',h:`
      <p>Módulo <b>Agenda avanzada</b>.</p>
      <h3 class="sec">Recordatorios en tanda</h3>
      <p>En <b>Hoy</b> aparece un aviso con los recordatorios que faltan mandar para mañana. Al abrirlo ves un botón <b>Avisar por WhatsApp</b> por paciente: abre WhatsApp con el mensaje listo y solo tenés que enviar. Los pacientes sin teléfono figuran como "Sin WhatsApp cargado".</p>
      <p>El texto se cambia en Panel → "Agenda: recordatorios y vacaciones". Se reemplaza solo: {nombre}, {dia}, {hora}, {link} (videollamada) y {firma}.</p>
      <h3 class="sec">Contacto y modalidad</h3>
      <p>En la ficha del paciente: si se atiende presencial o por videollamada, su mail y quién paga.</p>
      <h3 class="sec">Prestaciones al agendar</h3>
      <p>Al crear un turno aparecen tus prestaciones como botones, que cargan solas duración y valor. Se definen en Panel → <b>Prestaciones y valores</b>.</p>
      <h3 class="sec">Vacaciones y feriados</h3>
      <p>Elegí un período: los turnos de esos días quedan como <b>cancelados con aviso</b> (no se cobran) y las series siguen después. La app también avisa si dos turnos se superponen.</p>`},

    {id:'panel',t:'Panel y módulos',s:'Mis datos, prestaciones, aumentos, funciones',k:'panel ajustes engranaje modulos prestaciones aumento aranceles valores profesion datos',h:`
      <p>El <b>Panel</b> es el engranaje ⚙ de la pantalla principal. Ahí está todo lo que se configura una vez.</p>
      <ul class="ayl">
        <li><b>Mis datos</b>: profesión, nombre, matrícula, CUIT, domicilio, teléfono, mail y alias. Aparecen en recibos, constancias, planillas y mensajes.</li>
        <li><b>Prestaciones y valores</b>: tus tipos de turno con duración y valor.</li>
        <li><b>Aumentar aranceles</b>: subís los valores con un porcentaje (5, 8, 10… o el que quieras) y elegís a cuánto redondear. Marcás qué actualizar: lo que paga cada paciente, las prestaciones, los turnos futuros ya agendados (todos o desde una fecha) y, solo si ya te confirmaron el aumento, lo que pagan las obras sociales. Te muestra ejemplos antes de aplicar y los turnos ya atendidos no cambian.</li>
        <li><b>Módulos</b>: la base (agenda y pacientes) siempre está. Todo lo demás (cobros y deudas, obras sociales, facturación, historia clínica, modo online…) se prende o apaga acá. Algunos necesitan a otros: al prender uno se prende lo que necesita, y al apagarlo se apagan los que dependen de él. <b>Apagar un módulo lo oculta pero no borra sus datos.</b></li>
        <li><b>Registro de actividad</b>: entradas, copias y exportaciones.</li>
      </ul>`},

    {id:'copia',t:'Copia de seguridad y seguridad',s:'Backup, restaurar, clave de cifrado',k:'copia seguridad backup restaurar descargar clave cambiar bloquear perdi celular perdida datos cifrado',h:`
      <div class="banner"><b>Tus datos viven solo en este dispositivo.</b> Si borrás los datos del navegador o perdés el equipo, se pierden. La copia es tu seguro, y la app te la recuerda: por defecto cada semana (podés cambiarlo acá).</div>
      <h3 class="sec">Hacer una copia</h3>
      <p>Panel → <b>Copia de seguridad</b> → <b>Enviar copia</b> (la mandás por mail o la guardás en Drive) o <b>Descargar</b>. El archivo está <b>cifrado</b> con tu clave de cifrado: se abre solo con ella. Incluye pacientes, turnos, cobros, historia clínica y ajustes. Guardala fuera del teléfono. La pantalla muestra hace cuántos días hiciste la última y cuánto espacio usa la app.</p>
      <h3 class="sec">Restaurar</h3>
      <p>Panel → Copia de seguridad → <b>Restaurar una copia</b> y elegí el archivo. Cada copia se abre con la clave de cifrado que tenías cuando la hiciste, y esa pasa a ser tu clave en este dispositivo.</p>
      <h3 class="sec">Clave de cifrado</h3>
      <ul class="ayl">
        <li>La app abre directo, sin clave. La clave de cifrado se usa solo para cifrar las copias y lo que sube al modo online.</li>
        <li><b>Cambiar clave de cifrado</b> (Panel). Después hacé una copia nueva, porque las anteriores se abren con la clave vieja.</li>
        <li><span class="warnt">La clave no se puede recuperar.</span> Anotala en un lugar seguro.</li>
      </ul>
      <h3 class="sec">Cambiás de teléfono</h3>
      <p>En el teléfono viejo: Panel → Copia de seguridad → Enviar copia. En el nuevo: abrí la app y tocá <b>Ya tengo una copia: restaurarla</b>; te pide una sola vez la clave de cifrado de esa copia. Con el modo online, en cambio, alcanza con entrar con tu cuenta.</p>`},

    {id:'online',t:'Modo online',s:'Usar la app en varios dispositivos',k:'online nube cuenta google facebook email sincronizar dispositivos celular tablet computadora supabase',h:`
      <p>Módulo <b>Modo online</b> (usa tu clave de cifrado): guarda una copia <b>cifrada</b> de tus datos en la nube para usar Consultorio en el celular, la tablet y la computadora a la vez.</p>
      <h3 class="sec">Activarlo</h3>
      <ol class="ayl">
        <li>Panel → <b>Modo online</b>.</li>
        <li>Entrá con Google, Facebook o email.</li>
        <li><b>Activar en este dispositivo</b>.</li>
      </ol>
      <h3 class="sec">Sumar otro dispositivo</h3>
      <p>En el dispositivo nuevo, en la pantalla inicial tocá <b>Ya tengo cuenta: traer mi consultorio</b>, entrá con la misma cuenta y escribí una sola vez tu clave de cifrado. Los cambios se unen solos entre dispositivos; también podés tocar <b>Sincronizar ahora</b>.</p>
      <h3 class="sec">Qué tan seguro es</h3>
      <p>Todo se cifra en tu dispositivo con tu clave de cifrado antes de subir. El servidor solo guarda bloques cifrados que nadie más puede leer. <b>Por eso, si olvidás la clave, tampoco se puede recuperar desde la nube.</b> Los datos se guardan en un servidor fuera de Argentina; podés borrarlos cuando quieras con <b>Borrar mi cuenta y mis datos de la nube</b>.</p>
      <h3 class="sec">Si hay datos en los dos lados</h3>
      <p>La app te pregunta cuál usar. Antes de reemplazar uno, <b>descargá una copia</b> del dispositivo.</p>`},

    {id:'licencia',t:'Licencia y aportes',s:'Prueba, licencia, apoyar el proyecto',k:'licencia prueba vencida codigo activar aporte donacion apoyar pago solo lectura',h:`
      <h3 class="sec">Licencias por módulo</h3>
      <p>La base (agenda y pacientes) es gratis y nunca se bloquea. Si un módulo pasa a ser de pago, tiene <b>30 días de prueba</b> y después se oculta hasta activarlo con un código. <b>Tus datos no se borran</b> y siempre podés exportar tu copia.</p>
      <p>Para activar: Panel → <b>Licencias de módulos</b>, pegá tu código (empieza con CX1.) y tocá <b>Activar código</b>. Un código puede habilitar módulos sueltos o todos.</p>
      <h3 class="sec">Aportes</h3>
      <p>Si la app te ahorra tiempo, podés hacer un aporte voluntario desde Panel → <b>Apoyar Consultorio</b>. Con el comprobante recibís un código que desactiva el pedido.</p>
      <p class="mut">Los códigos se validan sin internet y no se pueden inventar.</p>`},

    {id:'legal',t:'Privacidad y legales',s:'Datos personales, consentimiento, derechos',k:'legal privacidad terminos datos personales ley 25326 26529 consentimiento derechos paciente aviso',h:`
      <p>En Panel → <b>Privacidad y legales</b> están los términos, la política de privacidad, la <b>guía de cumplimiento</b> y un <b>aviso de privacidad para entregar a tus pacientes</b>.</p>
      <ul class="ayl">
        <li>Vos sos responsable de los datos de tus pacientes (Ley 25.326) y de tu historia clínica (Ley 26.529).</li>
        <li>En modo sin conexión, nada sale de tu dispositivo.</li>
        <li>En <b>Datos de un paciente</b> generás un documento con sus datos, turnos y pagos para entregárselo si te lo pide. Su historia clínica se entrega aparte, desde su ficha.</li>
      </ul>
      <div class="box"><p class="mut" style="margin:0">Estos textos son modelos generales y no reemplazan el asesoramiento de un abogado ni lo que indique tu colegio profesional.</p></div>`},

    {id:'faq',t:'Problemas frecuentes',s:'Qué hago si…',k:'problema error no puedo olvide clave perdi datos no abre lento instalar incognito actualizar version ayuda contacto',h:`
      <div class="box"><b>Olvidé mi clave de cifrado</b><p class="mut" style="margin:.3em 0 0">No se puede recuperar. La app sigue abriendo en este dispositivo: elegí una nueva en Panel y hacé una copia nueva. Si tenés una copia de seguridad, la clave que se pide al restaurarla es la que usabas cuando la hiciste. Por eso conviene anotarla.</p></div>
      <div class="box"><b>Dice "Clave incorrecta" o "No se pudo abrir"</b><p class="mut" style="margin:.3em 0 0">Revisá mayúsculas y espacios. Si dice que los datos pueden estar dañados, restaurá una copia de seguridad.</p></div>
      <div class="box"><b>Dice que no se pueden abrir los datos de este dispositivo</b><p class="mut" style="margin:.3em 0 0">Pasa cuando se borran los datos del navegador. Usá "Restaurar una copia" con tu última copia de seguridad.</p></div>
      <div class="box"><b>Perdí o cambié el teléfono</b><p class="mut" style="margin:.3em 0 0">Restaurá tu última copia de seguridad (o entrá con tu cuenta si usabas el modo online).</p></div>
      <div class="box"><b>No me deja cargar datos</b><p class="mut" style="margin:.3em 0 0">Si es un módulo de pago y terminó su prueba, se oculta. Activá tu código en Panel → Licencias de módulos. La agenda y los pacientes siempre funcionan.</p></div>
      <div class="box"><b>La historia clínica no guarda</b><p class="mut" style="margin:.3em 0 0">Si usás el modo incógnito del navegador, no puede guardarla. Abrí la app en una ventana normal.</p></div>
      <div class="box"><b>No aparece un módulo (historia clínica, facturación…)</b><p class="mut" style="margin:.3em 0 0">Prendelo en Panel → Módulos.</p></div>
      <div class="box"><b>Se ve una versión vieja</b><p class="mut" style="margin:.3em 0 0">Cerrá la app por completo y abrila de nuevo, con conexión. Se actualiza sola en segundo plano.</p></div>
      <p>¿Sigue la duda? Escribinos a <b>${'${CONTACTO}'}</b>.</p>`}
  ],
  /* qué tema abre el "?" según la pantalla */
  ctx(){
    const pg=CX.page();
    if(pg){
      const m=pg.id.split(':')[0],p=pg.id;
      if(m==='hc')return 'hc';
      if(m==='fac')return 'fac';
      if(m==='agenda')return 'agenda';
      if(m==='nube')return 'online';
      if(m==='legal')return 'legal';
      if(m==='lic'||m==='don')return 'licencia';
      if(p==='panel:copia')return 'copia';
      if(m==='panel')return 'panel';
      if(m==='ayuda')return pg.args&&pg.args.id||'inicio';
      return 'inicio';
    }
    return ui.tab==='pac'?'pacientes':ui.tab==='plata'?'cobros':'turnos';
  },
  get(id){return AY.T.find(x=>x.id===id)},
  body(t){return t.h.replace('${CONTACTO}',esc(LEGAL.CONTACTO))},
  norm:s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,''),
  search(q){
    const w=AY.norm(q).split(/\s+/).filter(Boolean);
    if(!w.length)return AY.T;
    return AY.T.filter(t=>{const hay=AY.norm(t.t+' '+t.s+' '+t.k+' '+t.h.replace(/<[^>]+>/g,' '));return w.every(x=>hay.includes(x))});
  },
  list(items){
    return items.length?items.map(t=>CX.item('x:go',{p:'ayuda:tema',id:t.id},`<b>${esc(t.t)}</b>`,esc(t.s))).join(''):'<div class="empty">No encontramos ese tema. Probá con otra palabra, por ejemplo "cobro", "copia" o "factura".</div>';
  },
  /* pasos de arranque que se tildan solos según lo que ya cargaste */
  steps(){
    const st=S.settings,done=x=>x?'<span class="ok">✓</span>':'<span class="mut">○</span>';
    const a=[
      [!!(st.name&&(st.matricula||st.cuit)),'Completá tus datos','Nombre, matrícula y CUIT','x:go',{p:'panel:datos'}],
      [S.patients.length>0,'Cargá tu primer paciente','Pestaña Pacientes, botón +',null],
      [S.sessions.length>0,'Agendá un turno','Pestaña Hoy, botón +',null],
      [!!st.lastBackup,'Descargá tu primera copia de seguridad','Así tus datos están a salvo','x:go',{p:'panel:copia'}]
    ];
    if(a.every(x=>x[0]))return '';
    return `<h3 class="sec">Para empezar</h3>`+a.map(([ok,t,s,act,d])=>act?CX.item(act,d,`${done(ok)} ${esc(t)}`,esc(s)):`<div class="item" style="cursor:default"><div class="grow"><div>${done(ok)} ${esc(t)}</div><div class="sub">${esc(s)}</div></div></div>`).join('');
  },
  /* ejecuta el botón "?" flotante */
  mount(){
    const app=document.getElementById('app');
    if(!app||ui.locked||!S||!S.x||CX.ui.gate||ui.modal||CX.ui.modal)return;
    const pg=CX.page();if(pg&&pg.id.startsWith('ayuda:'))return;
    if(!app.querySelector('.ayb'))app.classList.remove('hay-ayb');
    if(app.querySelector('.ayb,[data-act="x:ayuda:ctx"]'))return;
    /* en Hoy va en la barra de arriba, junto al engranaje; en el resto, chico y arriba a la derecha */
    const gear=app.querySelector('.top [data-act="aj"]');
    if(gear){
      const mg=gear.parentElement.classList.contains('row')?'':'margin-left:auto;margin-right:6px;';
      gear.insertAdjacentHTML('beforebegin',`<button class="icon" data-act="x:ayuda:ctx" aria-label="Ayuda" style="${mg}font-weight:700;font-size:1.1rem">?</button>`);
    }else{
      /* flotante arriba a la derecha; el encabezado se corre para no taparle sus botones */
      app.classList.add('hay-ayb');
      app.insertAdjacentHTML('beforeend','<button class="ayb" data-act="x:ayuda:ctx" aria-label="Ayuda">?</button>');
    }
  }
};

CX.def('ayuda',{
  name:'Ayuda',core:true,
  panel:[{sec:'ayuda',title:'Manual de uso y ayuda',p:'ayuda:home',sub:()=>'Cómo usar cada parte de la app'}],
  pages:{
    home:{view(){
      return CX.head('Manual de uso y ayuda')+`
      <p class="sub">Elegí un tema o buscá una palabra. Funciona sin internet.</p>
      <input type="search" class="keep" id="ayq" placeholder="Buscar: cobro, copia, factura…" data-xinp="ayuda:q" autocomplete="off">
      <div id="ayres">${AY.list(AY.T)}</div>
      ${AY.steps()}
      <div class="row wrap" style="margin-top:18px"><button class="sec" data-act="x:ayuda:print">Imprimir o guardar como PDF</button></div>
      <p class="mut" style="margin-top:18px">¿No encontrás lo que buscás? Escribinos a ${esc(LEGAL.CONTACTO)}.</p>`;
    }},
    tema:{view(a){
      const t=AY.get(a.id);if(!t)return CX.head('Ayuda')+'<div class="empty">No encontramos ese tema.</div>';
      const i=AY.T.indexOf(t),n=AY.T[i+1],p=AY.T[i-1];
      return CX.head(esc(t.t))+`<p class="sub">${esc(t.s)}</p><div class="ayt">${AY.body(t)}</div>
      <div class="row sp" style="margin-top:24px;gap:10px">
        ${p?`<button class="sec sm" data-act="x:go" data-p="ayuda:tema" data-id="${p.id}">‹ ${esc(p.t)}</button>`:'<span></span>'}
        ${n?`<button class="sec sm" data-act="x:go" data-p="ayuda:tema" data-id="${n.id}">${esc(n.t)} ›</button>`:''}
      </div>
      <div style="margin-top:14px"><button class="lnk" data-act="x:go" data-p="ayuda:home">Ver todos los temas</button></div>`;
    }}
  },
  sheets:{
    ctx(m){
      const t=AY.get(m.id||AY.ctx());
      return `<h1 class="sm">${esc(t.t)}</h1><p class="sub">${esc(t.s)}</p><div class="ayt" style="max-height:52vh;overflow:auto">${AY.body(t)}</div>
      <div class="btns" style="margin-top:14px"><button data-act="x:ayuda:todo" data-id="${t.id}">Ver en el manual</button><button class="sec" data-act="x:close">Cerrar</button></div>`;
    }
  },
  acts:{
    ctx(){CX.sheet('ayuda:ctx',{id:AY.ctx()})},
    todo(d){CX.ui.modal=null;ui.modal=null;return CX.go('ayuda:tema',{id:d.id})},
    print(){
      const body=`<h1>Consultorio · Manual de uso</h1><p class="meta">Versión ${esc(CX.v)}</p>`+AY.T.map(t=>`<h2>${esc(t.t)}</h2><p class="small">${esc(t.s)}</p>${AY.body(t)}`).join('');
      CX.print('Consultorio - Manual de uso',body,'Este manual no contiene datos de pacientes.');
    }
  },
  inp:{
    q(t){const r=document.getElementById('ayres');if(r)r.innerHTML=AY.list(AY.search(t.value))}
  }
});

/* estilos propios (la app los toma del núcleo; acá solo lo que falta) */
(function(){
  const s=document.createElement('style');
  s.textContent=`.ayb{position:fixed;right:14px;top:12px;width:34px;height:34px;border-radius:50%;padding:0;font-size:1.15rem;font-weight:700;background:var(--card);color:var(--pri);border:1.5px solid var(--line);box-shadow:0 4px 12px #0002;z-index:5}
  .ayl{padding-left:1.2em;margin:.4em 0}.ayl li{margin:.55em 0}.ayt p{margin:.6em 0}.ayt .box{background:var(--card);border:1px solid var(--line);border-radius:var(--r);padding:12px 14px;margin:12px 0}
  #app.hay-ayb .top{padding-right:46px}
  @media print{.ayb{display:none!important}}`;
  document.head.appendChild(s);
})();

/* el botón "?" se agrega después de cada dibujo de pantalla */
(function(){
  const _r=render;
  render=function(){_r.apply(this,arguments);try{AY.mount()}catch(e){console.error('[ayuda]',e)}};
})();
