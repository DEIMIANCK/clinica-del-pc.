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
