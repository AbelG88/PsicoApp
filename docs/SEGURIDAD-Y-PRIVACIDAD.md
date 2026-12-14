# Seguridad y privacidad

Qué protege la app, cómo, y dónde están sus límites. Los datos de pacientes son **datos personales sensibles** (Ley 25.326) y la historia clínica tiene reglas propias (Ley 26.529).

## 1. Resumen de garantías

| Garantía | Cómo se logra |
|---|---|
| Los datos no están en claro en el dispositivo | Todo se cifra con **AES-GCM de 256 bits** antes de guardarse |
| Sin cuenta ni servidor para usar la app | Funciona 100 % local; la nube es opcional |
| El desarrollador y la nube no pueden leer los datos | **Cifrado de punta a punta**: se cifra en el dispositivo antes de subir; la llave nunca sale |
| Un usuario no ve datos de otro | Row Level Security en Supabase (`auth.uid() = user_id`) |
| Las notas clínicas no se pueden alterar sin que se note | Firma con huella SHA-256 **encadenada** |
| El profesional puede llevarse y borrar sus datos | Copia de seguridad, exportación por paciente, borrado local y borrado de cuenta |

## 2. Cifrado local

| Pieza | Detalle |
|---|---|
| Algoritmo | AES-GCM 256 (`crypto.subtle`, API estándar del navegador, sin librerías) |
| Derivación de la clave | PBKDF2-SHA-256, **250 000 iteraciones**, sal de 16 bytes al azar |
| Compresión | gzip antes de cifrar (marca `z:1`), lo que rinde varias veces más el almacenamiento |
| Integridad | AES-GCM autentica: si el bloque se altera, no se puede abrir |

### Sin clave para entrar, con clave de cifrado

```mermaid
flowchart LR
  DK["Llave AES del dispositivo<br/>no extraíble, en IndexedDB"] --> D1[("núcleo en localStorage")]
  P["Clave de cifrado<br/>(se elige al empezar)"] -->|PBKDF2 + sal| CK["Llave de cifrado<br/>no extraíble, en IndexedDB"]
  CK --> C1[("copias de seguridad")]
  CK --> C2[("fila core del modo online")]
```

- **Al abrir:** la app entra sola con la llave del dispositivo. No hay clave de ingreso ni bloqueo automático.
- **Clave de cifrado:** se elige en la primera pantalla (mínimo 6 caracteres). La llave derivada queda guardada en el dispositivo (no extraíble), así que las copias y la sincronización no la vuelven a pedir. Se cambia en Panel → "Cambiar clave de cifrado".
- **Se pide una sola vez** al abrir datos cifrados con ella en otro dispositivo: una copia restaurada, el consultorio traído de la cuenta online, o datos de la versión anterior que pedía clave para entrar. Después quedan con la llave del dispositivo.
- **Quién puede abrir los datos:** quien use este navegador en este dispositivo. Las copias y la nube, solo quien sepa la clave de cifrado.
- **Si se borran los datos del navegador:** se pierde la llave del dispositivo; sin copia no se recuperan.

### La bóveda

La historia clínica usa **otra llave**: 32 bytes al azar (`S.x.vk`) que se guardan dentro del núcleo ya cifrado. Así abrir la app descifra el núcleo y, con él, la llave de la bóveda; cada nota se cifra y descifra por separado. Un cambio de clave de acceso **no obliga a recifrar la bóveda**.

## 3. Bloqueo y sesión

- Con clave, al volver a la app tras **10 minutos** en segundo plano (`LOCK_MS` en `index.html`) se vuelve a pedir la clave.
- "Bloquear ahora" en el Panel.
- Al bloquear se borran de memoria el estado, la llave, el índice y la pila de pantallas.

## 4. Firma de la historia clínica

```mermaid
flowchart LR
  N1["Nota 1<br/>hash1 = H( '' + datos1 )"] --> N2["Nota 2<br/>hash2 = H( hash1 + datos2 )"] --> N3["Nota 3<br/>hash3 = H( hash2 + datos3 )"]
```

- Cada nota se puede corregir **24 horas**. Cumplido el plazo (o si el profesional la cierra) se **firma**: se registra el momento, el nombre y la matrícula, y la huella encadenada con la nota firmada anterior del mismo paciente.
- Cada vez que se abre la historia se recalculan las huellas. Si una no coincide, la pantalla muestra un aviso: la nota "pudo haberse alterado fuera de la app".
- Una nota firmada **no se modifica ni se borra**; las correcciones se agregan como **aclaraciones**, vinculadas a la nota original.
- Un paciente con historia clínica **no se puede eliminar** (conservación de 10 años); se archiva.

**Alcance honesto.** Es un control de integridad técnico, no una firma digital con validez de la Ley 25.506. Detecta modificaciones accidentales o simples; no impide que quien controla el dispositivo reconstruya toda la cadena. La app lo aclara en la guía de cumplimiento y orienta a quien necesita firma digital certificada.

## 5. Modo online

- Se activa de forma explícita (Panel → Modo online); apagado por defecto.
- **Inicio de sesión** con Google, Facebook o email (flujo PKCE de Supabase). La sesión vive en `localStorage["cx_auth"]`.
- **Qué recibe Supabase:** el correo o identificador de login, y por cada registro: `id`, `kind`, `pid` (identificador al azar del paciente), `t`, `rev`, `del` y el contenido **cifrado**. No recibe nombres, textos, montos ni fechas legibles.
- **Qué no puede hacer Supabase ni el desarrollador:** descifrar. La llave sale de la clave del usuario o de la llave del dispositivo y nunca viaja.
- **Aislamiento entre usuarios:** RLS en la tabla; el rol anónimo no tiene permisos.
- **Cambio de clave:** si se cambia en un dispositivo, el otro se bloquea y pide la nueva.
- **Derecho de supresión:** "Eliminar cuenta" llama a `delete_my_account()`, que borra todos los bloques del usuario y su cuenta.
- **Un dispositivo, una cuenta:** si otro usuario intenta entrar en un dispositivo vinculado, la sincronización se rechaza.
- **Límite:** quien tiene la clave puede descifrar; quien la pierde pierde la nube también.

## 6. Cabeceras y superficie de ataque

`index.html` incluye una **Content-Security-Policy**: solo scripts y estilos propios (`'self'` más los inline de la app), conexiones solo al propio origen y a `*.supabase.co`, sin formularios que salgan (`form-action 'none'`), sin objetos ni `<base>`.

- Todo texto del usuario que se muestra se pasa por `esc()` (escapa `& < > " '`) para evitar inyección de HTML.
- El único código de terceros es el cliente de Supabase, copiado en `vendor/supabase.js` (licencia MIT en `vendor/supabase.LICENSE`) y cargado solo al usar el modo online.
- La **clave pública** de los códigos y la **clave publicable** de Supabase (`sb_publishable_…`) están en el código **a propósito**: son públicas por diseño. Lo que no está nunca en el repositorio es la **clave privada de firma** de códigos.

## 7. Copias de seguridad

- Es un archivo JSON con el **mismo contenido cifrado**: no hay texto legible.
- Sin clave en el dispositivo, al exportar la app pide una clave para esa copia (mínimo 6 caracteres); es la que se usa para restaurar en cualquier dispositivo. **Si se olvida, la copia no se puede abrir.**
- La app recuerda hacer copias (semanal, quincenal, mensual o nunca) y avisa desde el primer paciente.
- Compartir (`navigator.share`) permite mandarla a Drive, mail o WhatsApp; si no está disponible, se descarga.
- Hay una guía en el Panel para cambiar de teléfono.

## 8. Marco legal que contempla la app

La app trae su propio texto legal (términos, privacidad, guía y aviso para pacientes) en `modules/legal.js`. **No reemplaza asesoramiento legal.** Los puntos que organiza:

| Norma | Qué implica | Cómo ayuda la app |
|---|---|---|
| **Ley 26.529** (derechos del paciente) | Historia clínica obligatoria, conservación por 10 años, acceso del paciente, consentimiento informado | Notas firmadas y no borrables, paciente con HC no eliminable, consentimientos (4 modelos), copia de la historia para el paciente |
| **Ley 25.326** (protección de datos personales) | Deber de informar al paciente, seguridad, derechos de acceso, rectificación y supresión, posible inscripción de la base ante la AAIP | Aviso de privacidad para imprimir, cifrado, exportación por paciente, borrado de datos y de cuenta, guía de cumplimiento |
| **Ley 25.506** (firma digital) | Validez de documentos firmados digitalmente | La app aclara que su firma electrónica no tiene ese alcance |
| **Ley 24.240** (defensa del consumidor) | Relación comercial con el usuario de la app | Citada en los términos |
| **ARCA** (ex AFIP) | Facturación electrónica | Factura asistida; la emisión real se hace en ARCA (ver FACTURA-ELECTRONICA.md) |

**Puntos que quedan para revisión de un profesional del derecho** antes de comercializar:
1. Si el desarrollador, al ofrecer el modo online, debe **inscribir una base de datos** ante la AAIP como responsable o encargado.
2. La **transferencia internacional**: Supabase aloja en Brasil (São Paulo). El cifrado de punta a punta reduce mucho el riesgo, pero conviene que lo valide un abogado.
3. Los textos de términos y privacidad en sí (versión `LEGAL.V`).
4. Reglas de colegios o jurisdicciones locales sobre historia clínica electrónica.

## 9. Qué NO cubre la app (límites asumidos)

- No es un dispositivo médico ni da diagnóstico ni asesoramiento legal o contable.
- No protege contra un dispositivo comprometido (malware, alguien con acceso desbloqueado al teléfono).
- Sin clave, quien tenga acceso físico y desbloqueado al navegador puede abrir los datos.
- La licencia por módulos es de confianza: los datos están en el dispositivo del usuario, así que un técnico podría saltearla. No es un candado.
- Si el navegador borra los datos del sitio (limpiar datos, desinstalar, modo incógnito), se pierde todo lo que no tenga copia.
