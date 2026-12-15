# Documentación de PsicoApp / Consultorio

Esta carpeta explica cómo está hecha la app y cómo funciona cada parte. Empezá por el primer documento y seguí en orden, o saltá al que necesites.

| Documento | Para qué sirve |
|---|---|
| [ARQUITECTURA.md](ARQUITECTURA.md) | Cómo está armada la app: capas, carga, ciclo de una acción, ganchos entre módulos |
| [MODELO-DE-DATOS.md](MODELO-DE-DATOS.md) | Qué datos guarda, dónde, con qué forma, y la tabla de Supabase |
| [MODULOS.md](MODULOS.md) | Cada módulo: qué hace, sus opciones, de qué depende y qué datos toca |
| [CASOS-DE-USO.md](CASOS-DE-USO.md) | Qué hace el profesional día a día, paso por paso |
| [SEGURIDAD-Y-PRIVACIDAD.md](SEGURIDAD-Y-PRIVACIDAD.md) | Cifrado, claves, copias, bloqueo, firma de notas y marco legal |
| [LICENCIAS-Y-APORTES.md](LICENCIAS-Y-APORTES.md) | Licencias por módulo, códigos firmados, aportes voluntarios |
| [GUIA-DE-DESARROLLO.md](GUIA-DE-DESARROLLO.md) | Cómo agregar un módulo, probar, publicar y no romper nada |
| [MODO-ONLINE.md](MODO-ONLINE.md) | Puesta en marcha del modo online con Supabase (ya existía) |
| [FACTURA-ELECTRONICA.md](FACTURA-ELECTRONICA.md) | Cómo funciona la factura asistida y el conector (ya existía) |

## La app en un párrafo

PsicoApp (nombre en pantalla: **Consultorio**) es una PWA, es decir una página web instalable en el celular, para profesionales de la salud independientes. Organiza turnos, pacientes, cobros, obras sociales, facturación e historia clínica. No tiene servidor propio ni paso de compilación: son archivos estáticos (`index.html` más módulos `.js`) publicados en Cloudflare Pages (orbita-consultorio.pages.dev, se publica solo desde main). Los datos viven cifrados en el dispositivo. Opcionalmente, el **modo online** sincroniza una copia cifrada entre dispositivos usando Supabase.

## Vocabulario que se repite

- **Base**: agenda y pacientes. Está en `index.html`, es gratis y nunca se bloquea.
- **Módulo**: una pieza opcional que se prende o apaga (Cobros, Obras sociales, Historia clínica, etc.). Vive en `modules/<nombre>.js`.
- **Módulo de sistema** (`core:true`): siempre activo y no aparece en la lista (Panel, Legales, Licencias, Aportes, Ayuda).
- **Núcleo** (`S`): el estado principal de la app en memoria, guardado cifrado en `localStorage`.
- **Bóveda**: registros cifrados uno por uno en IndexedDB (historia clínica).
- **Gancho** (*slot*): un lugar de una pantalla donde los módulos activos pueden agregar contenido.
- **Dispositivo** vs **con clave**: dos formas de proteger los datos locales (ver Seguridad).

## Mudanza de dirección (diciembre 2026)

La app pasó de `https://abelg88.github.io/PsicoApp/` a `https://orbita-consultorio.pages.dev/`. Como los datos quedan guardados en el navegador por dirección, `modules/mudanza.js` muestra en la dirección vieja el aviso "Pasar mis datos": arma la copia cifrada y la manda a la nueva por `postMessage` (solo entre esos dos orígenes). La nueva la restaura y pide la clave de cifrado una vez. Quien entra a la dirección vieja sin datos va directo a la nueva. Cuando todos se hayan mudado, el repo pasa a privado y GitHub Pages deja de servir la dirección vieja.
