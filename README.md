# Clínica del PC · Prototipo mejorado (INACAP)

Abrir la carpeta en VS Code y ejecutar **Live Server** sobre `index.html`.
También funciona con doble clic en `index.html`, con `Abrir-Clinica-del-PC.bat` o, si hay Node.js instalado, con `npm start`. Para generar un ejecutable portable: `npm run dist`.

## Cuentas demo

Clave de prueba `1234`: `admin`, `recepcion`, `tecnico`, `tecnico2`. Es una autenticación simulada en el navegador: las contraseñas se guardan con SHA-256 + sal por usuario, pero **no se debe usar el prototipo con datos reales**.

## Flujo cubierto (Guía de Trabajo Nº 3)

QR → propietario (con o sin autorización) → equipos (varios por propietario) → recepción (RUT validado, ficha y prueba inicial) → atenciones (checklist, observaciones, resguardo legal y prueba final) → entrega (coordinación, intentos, prueba conjunta, retiro por tercero) → encuesta → historial. El administrador puede restaurar los datos de prueba desde el menú.

## Mejoras de esta versión

- **RUT:** verificación del dígito con módulo 11, normalización `12.345.678-5`, validación contra el propietario en recepción y enmascaramiento para recepción (`12.***.678-5`). El técnico ve `Oculto`.
- **Acceso:** el técnico no tiene módulo de propietarios; recepción solo lee datos y no edita ni elimina; cada módulo valida el rol al navegar.
- **Claves:** hash SHA-256 con sal por usuario (con respaldo local si Web Crypto no está disponible); el formulario nunca muestra la contraseña guardada y exige mínimo 8 caracteres para claves nuevas.
- **Auditoría:** módulo *Auditoría* (solo administrador) con inicios de sesión, validación de RUT, cambios de estado, asignaciones, entregas, anonimizaciones y altas/bajas de datos. Se conservan los últimos 500 eventos.
- **No retiro:** se registran intentos de contacto; tras tres intentos y confirmación de la política, el administrador marca la ficha como `No retirado` y puede anonimizar los datos personales conservando el historial técnico.
- **Contenido ilegal:** estado `Resguardo legal`, que bloquea edición, fotos y entrega; solo el administrador puede levantarlo. La ficha guarda fecha y una nota mínima, sin describir ni copiar contenido.
- **Robustez:** lectura/escritura de `localStorage` con manejo de errores, CSP local, límites de longitud en los campos y límite de 10 MB por fotografía (reducidas a 1280 px en IndexedDB `cpc_fotos`).

## Verificación rápida

1. Ingresar como `recepcion` y crear una ficha: el RUT `12.345.678-0` debe ser rechazado y `12.345.678-5` aceptado.
2. Ingresar como `tecnico`: verificar que el RUT aparece `Oculto` y que no existe el menú *Propietarios*.
3. Abrir una ficha en diagnóstico, registrar resguardo legal y comprobar que no se puede entregar ni editar.
4. Como administrador, revisar *Auditoría* y levantar el resguardo.
5. En una ficha pendiente de entrega, registrar tres intentos, marcarla `No retirado` y anonimizar; verificar que el historial técnico permanece.

Esta versión fue verificada en Edge headless recorriendo esos flujos: sin errores de JavaScript en consola.

## Estado frente a la guía

El prototipo cubre los requerimientos funcionales mínimos (a–e) y documenta los sistemas críticos y su protección (f). La nube y los respaldos automáticos siguen siendo propuestas de la sección de despliegue: esta versión funciona sin conexión y con una base por navegador.

## Versión 1.2.0 · Correcciones tras el testeo (Guía N°4)
- H1: sesión con token aleatorio y expiración por 30 minutos de inactividad.
- H2: bloqueo de 5 minutos tras 5 intentos fallidos de inicio de sesión.
- H3: contraseñas con PBKDF2-SHA-256 (100.000 iteraciones, sal aleatoria); los hashes antiguos se actualizan al ingresar.
- H4: si los datos locales están dañados, se respaldan (`cpc_db_v1_respaldo_…`) antes de restaurar.
- H5: la auditoría guarda cada evento de inmediato y registra los accesos denegados.
- H6: un técnico solo puede abrir y modificar sus fichas o las que no tienen técnico asignado.
- H7: RUT de prueba corregido (87.654.321-4).

## Versión 1.3 · Región/comuna y políticas de datos (traspaso desde la versión de Mia)
- **Región y comuna:** el registro QR y la edición de propietarios usan selectores dependientes (16 regiones, 346 comunas en `js/regiones.js`); se valida que la comuna pertenezca a la región. La lista de propietarios muestra ambas columnas.
- **Políticas de uso y tratamiento de datos:** el formulario QR muestra el texto y exige aceptarlo (sin autorización no se puede registrar). Se guarda fecha y hora (`aceptaPol`), se muestra en *Propietarios* y queda anotado en la auditoría. El texto es informativo y no garantiza cumplimiento legal por sí solo.
- **Datos existentes:** al abrir, los propietarios sin región reciben una solo si su comuna es única en el país; si no, se elige al editar. El propietario demo "San Pedro" pasa a San Pedro de la Paz (Biobío).


## QR de registro funcional
- El módulo *Registro mediante QR* genera un código QR real (librería local `js/qrcode.js`, qrcode-generator de Kazuhiko Arase, licencia MIT; funciona sin internet).
- El QR apunta a la dirección del sistema + `#registro`: al escanearlo se abre directamente el formulario de registro de propietario.
- La dirección es editable y se recuerda en el navegador. Con `file://` o `localhost` solo funciona en el mismo equipo; para escanear con un celular, abrir el sistema con Live Server mediante la IP de la red (ej. `http://192.168.1.20:5500/index.html`) y pegarla en el campo. El celular debe estar en la misma red.
- Los datos del prototipo se guardan en el `localStorage` de cada navegador: un registro hecho desde el celular queda en el celular, no en el equipo de recepción (limitación de no tener servidor).
- Se mantiene el botón **📱 Simular escaneo del QR**.

## Cargos y actividades por rol
El menú, los permisos y el panel salen de una sola definición (`NAV`, `ROLE_DESC` en `js/auth.js`). Cada acción valida el rol con `need()` aunque se invoque desde la consola; los intentos denegados quedan en *Auditoría*.

| Cargo | Qué hace | Menú |
|---|---|---|
| **Recepcionista** | Atiende al propietario: registra propietarios y equipos, valida el QR, crea la ficha con la prueba inicial, asigna técnico, consulta el avance y coordina y registra la entrega. No edita datos personales ni elimina registros, y no hace trabajo técnico. | Ingreso de equipos (QR, Propietarios, Dispositivos, Recepción) · Seguimiento (Seguimiento de fichas, Historial) · Entrega |
| **Técnico** | Diagnostica y repara sus fichas o las sin asignar: checklist, fotografías, pruebas inicial y final, observaciones y resguardo legal. No ve el RUT ni el teléfono del propietario y no gestiona entregas. | Mi trabajo (Mis atenciones) · Consulta (Historial de equipos) |
| **Administrador** | Supervisa: asigna técnicos, edita/elimina propietarios y dispositivos, gestiona usuarios y plantillas, ve encuestas y auditoría, levanta resguardos legales, marca no retirados y anonimiza. | Operación (todo el flujo) · Configuración y control (Plantillas, Encuestas, Usuarios, Auditoría) |

El Panel principal muestra a cada cargo su descripción y sus pendientes con acceso directo. Para el técnico, los contadores consideran solo sus fichas y las sin asignar.

## Sin registro anónimo
Para recibir y entregar un equipo se necesita identificar al propietario, por lo que el registro por QR exige autorizar el uso de datos personales. Si el propietario marca «No autorizo», se muestra un aviso que explica por qué no se puede continuar y el botón se deshabilita. La anonimización posterior por *No retirado* se mantiene como medida de protección de datos; esos registros se muestran como «Datos anonimizados» y no se pueden usar para nuevas fichas.

## RUT con formato automático
Los campos de RUT (registro QR, edición de propietario y validación en recepción) agregan puntos y guion mientras se escribe: basta teclear `123456785` para obtener `12.345.678-5`. Acepta `K` como dígito verificador, ignora caracteres no válidos y respeta la posición del cursor al corregir. El borde se pone verde apenas el RUT es válido y rojo si al salir del campo sigue siendo inválido o incompleto. Se usa el teclado de texto (no el numérico) para poder escribir la K.

## Funciones de usabilidad (v1.3)
- **Consultar estado de mi equipo** (pantalla de ingreso o dirección `#estado`): el propietario escribe el N° de ficha y su RUT y ve una línea de tiempo (Recibido → En diagnóstico → En proceso → Listo para retiro → Entregado). No muestra técnico, observaciones ni datos personales; un resguardo legal solo aparece como «revisión interna». Tras 5 intentos fallidos se bloquea 2 minutos; las consultas quedan en Auditoría.
- **Registro QR por pasos:** Autorización → Datos → Políticas → Equipo, con barra de pasos, botón «Atrás» que conserva lo escrito y errores junto a cada campo.
- **Teléfono con formato automático:** `912345678` pasa a `+56 9 1234 5678` (también fijos, p. ej. `+56 41 234 5678`). Se valida que tenga 9 dígitos nacionales.
- **Recepción busca por RUT:** al escribir el RUT del propietario se selecciona automáticamente y se cargan sus equipos; si no existe, ofrece registrarlo con el RUT ya escrito. Al crear la ficha se muestra el N° para entregar al propietario.
- **Aviso por WhatsApp:** en *Entrega* y al crear una ficha se abre `wa.me` con un mensaje ya escrito y editable. Es un enlace: la clínica envía el mensaje desde su propio WhatsApp; no hay envío automático. Registrar el intento de contacto sigue siendo manual (medio «WhatsApp»).
- **Etiqueta imprimible del equipo:** ID interno, ficha, equipo, serie y un QR con el ID interno, sin datos personales. Disponible en *Dispositivos* y al crear la ficha. El QR contiene el ID, así que un lector de códigos lo escribe directamente en el buscador.
- **Guardado automático:** en la ficha técnica, observaciones, pruebas finales y confirmación de prueba conjunta se guardan 0,8 s después de dejar de escribir (y al cerrar la ficha). No genera eventos de auditoría; «Guardar avance» sigue disponible.
- **Progreso del checklist:** barra fija en la parte superior de la ficha («X de Y tareas · N %») y columna *Avance* en las tablas de fichas.
- **Buscador global (Ctrl+K o botón 🔍):** fichas, equipos y propietarios, con teclado (↑ ↓ Enter). El técnico solo encuentra fichas y equipos dentro de su alcance, sin propietarios.
- **Ayuda por pantalla (❓):** explica qué hacer en cada módulo según el cargo.
