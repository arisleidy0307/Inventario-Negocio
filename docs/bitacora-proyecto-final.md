# Bitácora de delegación: proyecto final

Agente: **Claude Code**. Trabajo del 30 de noviembre de 2026: la interfaz web (fase 9) y la integración final
(fase 10).

## Qué le pedí

Antes de delegar escribí un contexto completo, fuera del repositorio, con todo lo que ya había decidido. Lo esencial:

- **Tecnología y alcance:** React 18 + TypeScript + Vite en `web/`, sin librerías de componentes, con CSS propio. La
  interfaz solo consume la API que ya existe: no se cambian rutas ni respuestas y no se duplica ninguna regla de
  negocio (RD-02). `puede()` es un espejo de `PoliticasAcceso` solo para mostrar u ocultar (RD-06).
- **Pantalla por pantalla:** qué muestra cada una, qué ve cada rol, qué botones tiene la orden en cada estado, cómo se
  muestran los errores (nunca crudos, RD-08) y las fechas (hora de RD con un único formateador, RD-11).
- **Diseño:** una herramienta de trabajo sobria, con un solo color de acento, sin degradados, emojis ni frases de
  relleno.
- **Forma de trabajo:** una rama por cambio, commits pequeños en español, pull requests con la plantilla, comandos para
  PowerShell 5.1, y probar en el navegador el caso bueno y el malo antes de dar algo por terminado.
- **Fase 10:** la interfaz dentro de Docker Compose con nginx, el README, el diseño de componentes, el guion de la
  demo y esta bitácora.

En el chat le pedí que leyera el contexto, `AGENTS.md`, el README y las bitácoras, y que me resumiera el plan antes de
escribir código. Aprobé el plan y le di permiso para fusionar los pull requests sin esperarme.

## Qué devolvió

| PR | Rama | Contenido |
|---|---|---|
| #41 | `build/web-estructura` | Proyecto Vite, cliente de la API, sesión con `/api/auth/yo`, menú según el rol, inicio y cierre de sesión |
| #42 | `feat/web-acceso` | Registro, recuperar y restablecer la contraseña, reenviar la activación, perfil |
| #43 | `feat/web-permisos` | Mis solicitudes, solicitudes pendientes, usuarios |
| #44 | `feat/web-negocio` | Productos, proveedores, órdenes de compra con su ciclo y la cotización |
| #45 | `feat/web-documentos-notificaciones` | Documentos, bandeja de notificaciones y campana |
| #46 | `feat/web-reportes-administracion` | Reportes, cola de correos, auditoría y panel de inicio |
| #47 | `test/web` | 17 pruebas de la interfaz y el trabajo `web` en GitHub Actions |
| #48 | `feat/web-pantalla-acceso` | La pantalla de acceso en dos columnas, después de mi revisión |
| #49 | `build/web-contenedor` | `web/Dockerfile`, `nginx.conf` y el servicio `web` en el puerto 8080 |
| #50 | `docs/proyecto-final` | README, `AGENTS.md`, diseño de componentes, guion de la demo y esta bitácora |

Dos decisiones del agente que acepté:

- **Cambió el orden de dos ramas:** hizo permisos antes que negocio. Así el aviso de la orden («Para recibir órdenes
  necesitas el permiso…») enlaza a una página que ya existía en `main` cuando se fusionó.
- **Agregó `WEB_PUERTO`:** en mi computadora el 8080 lo usa otro proyecto (`practica7-app`). En lugar de tocarlo, el
  servicio publica `${WEB_PUERTO:-8080}`: en un clon limpio sigue siendo el 8080.

## Cómo lo revisé

- **Pruebas:** en cada rama, `dotnet test` (254 pasadas) y, en `web/`, `npm run lint`, `npm test` y `npm run build`.
  GitHub Actions en verde en cada pull request.
- **En el navegador, contra la API levantada:** el caso bueno y el malo de cada pantalla, como Administrador y como un
  Estándar nuevo (`fase9@stockcore.test`). Por ejemplo, la contraseña débil y el correo repetido en el registro, el 409
  de una solicitud duplicada, aprobar una solicitud que otro Administrador ya resolvió, el ciclo completo de una orden
  hasta ver el stock y el movimiento, la transición prohibida forzada desde PowerShell, y subir documentos de 13 MB y
  de 10,5 MB a través de nginx.
- **Que las pruebas detectan errores:** el agente agregó a mano «Recibir mercancía» a los botones de una orden en
  Borrador y la prueba del detalle de la orden falló; al quitarlo volvió a pasar.
- **Verificación desde un clon limpio:** el agente clonó el repositorio desde GitHub en una carpeta temporal, copió
  `.env.example` a `.env` (solo cambió `WEB_PUERTO=8082`, porque en mi computadora el 8080 está ocupado) y lo levantó
  como un proyecto de Docker aparte, con su propia base vacía. Resultado:
  - `dotnet test` dio 254 pasadas; en `web/`, `npm ci`, lint, 17 pruebas y build sin errores;
  - los seis frentes de la revisión acumulada funcionaron desde la interfaz:
    - la activación por la cola (el enlace usado dos veces da `400`);
    - el inicio y el cierre de sesión;
    - el `403` del Estándar en la interfaz y forzado contra la API;
    - la recuperación (la contraseña vieja da `401`, la nueva `200` y el código reutilizado `400`);
    - las transiciones fuera de la tabla en permisos (`409`);
    - la transición prohibida de la orden (`409`);
  - con la clave de ejemplo, la cotización mostró el `503` como aviso ámbar;
  - después de `docker compose down` y `up` (sin `-v`), el documento siguió en la lista y se descargó igual, el
    usuario entró con su contraseña y la auditoría y el reporte de compras conservaron sus datos;
  - en el historial, ningún `.env`, ninguna marca de IA en los commits y un solo autor.

  Al terminar borró solo los contenedores y volúmenes de esa verificación y volvió a levantar los míos.
- **Yo misma** abrí la interfaz para revisar el diseño. Así encontré el error 1 de abajo, y pedí un rediseño de la
  pantalla de acceso, que se veía vacía en la PC.

## Errores del agente

### Error 1: después de fusionar, la interfaz no dejaba entrar (lo encontré yo)

- **Qué pasó:** después de fusionar los siete pull requests, el agente me pasó las credenciales para revisar la
  interfaz y no pude entrar. Contra la API las dos cuentas respondían `200`, pero en la interfaz el inicio de sesión
  decía «No se encontró lo que buscas.»:

  ```
  POST http://localhost:5173/api/auth/login   → 404
  POST http://localhost:5001/api/auth/login   → 400 (cuerpo vacío: la API sí respondía)
  ```

- **Cómo lo detecté:** le escribí que no me dejaba entrar. El agente comparó la misma petición contra la API y contra
  la interfaz, y vio que el servidor de desarrollo ya no reenviaba `/api`.
- **Por qué pasó:** con el servidor de Vite corriendo, el agente hizo `git switch main` para traer las fusiones. Ese
  `main` local todavía no tenía la carpeta `web/`, así que git borró `vite.config.ts` por un momento. Vite se reinició
  sin configuración, y por tanto sin el proxy de `/api`, y siguió así después del `git pull`. En su log quedó
  «vite.config.ts changed, restarting server...» a la hora del cambio de rama.
- **Corrección:** reiniciar Vite. Después, para actualizar `main` sin mover archivos debajo del servidor, usó
  `git fetch origin main:main` y cambió de rama cuando ya no había diferencias.
- **Qué cambio:** en `AGENTS.md`, no cambiar de rama con el servidor de desarrollo levantado y volver a probar el
  inicio de sesión antes de pasarme la interfaz.

### Error 2: el motivo del rechazo se validaba con el globo del navegador

- **Qué pasó:** al probar «Rechazar» con el motivo vacío no apareció el mensaje propio «Escribe el motivo del
  rechazo.». El formulario del diálogo de confirmación no tenía `noValidate`, y el navegador lo frenaba con su globo
  nativo por el `required`. Ese globo no cubre un motivo con solo espacios y sale en el idioma del navegador.
- **Cómo lo detectó:** en la prueba en vivo, la búsqueda del mensaje dentro del diálogo dio `undefined`.
- **Corrección:** `noValidate` en el formulario de `Confirmacion`, igual que en los demás. Con espacios solamente,
  ahora aparece el mensaje y no se envía nada.

### Error 3: con un rango de fechas inválido seguían en pantalla los resultados anteriores

- **Qué pasó:** en «Reportes», al consultar con «desde» posterior a «hasta» aparecía el `400` de la API, pero debajo
  seguían los números de la consulta anterior, que no correspondían al rango escrito. El hook que carga los datos
  conserva los anteriores cuando una carga falla, y la página los pintaba igual. Lo mismo pasaba en «Auditoría».
- **Cómo lo detectó:** leyendo el texto de la página después de la consulta inválida.
- **Corrección:** con un error no se muestran los resultados; queda solo el mensaje.

### Error 4: los hooks no se llamaban como React exige

- **Qué pasó:** siguiendo el ejemplo de mi contexto (`usarSesion()`), escribió los hooks como `usarSesion`,
  `usarUsuario` y `usarEnvio`. `npm run lint` falló con 5 errores:

  ```
  React Hook "useState" is called in function "usarEnvio" that is neither a React function component
  nor a custom React Hook function  react-hooks/rules-of-hooks
  ```

- **Por qué pasó:** React solo reconoce un hook si su nombre empieza con `use`; con otro nombre, el linter deja de
  vigilar las reglas de los hooks. El error venía de mi ejemplo.
- **Corrección:** `useSesion`, `useUsuario`, `useEnvio`. El resto del nombre sigue en español. Desactivar la regla
  habría escondido errores reales.

### Otros errores menores que corrigió antes de entregar

- En el módulo CSS de los avisos usó `.aviso` como clase de la caja y también del tipo «aviso». Con CSS Modules las dos
  reglas caían en la misma clase, y además dejó una regla vacía. Lo vio al releer el archivo.
- Algunos colores estaban escritos a mano en los módulos, contra la regla de usar solo variables.
- La página ofrecía «Solicitar permiso» al Administrador, pero la API siempre le responde «Ya tienes ese permiso»
  porque su rol incluye todas las operaciones. Ahora el Administrador no ve el botón y el modal no ofrece permisos que
  el usuario ya tiene.
- Al probar «Reenviar activación» usó `final@stockcore.test`, un usuario de mi base local, y su enlace anterior dejó de
  servir. No afecta al proyecto, pero lo anoto.

## Qué cambio

En `AGENTS.md` agregué la sección «Interfaz web»:

- dónde vive y cómo se corre;
- la regla de no duplicar lógica (RD-02) y que `puede()` solo muestra u oculta;
- el estilo visual;
- probar en el navegador el caso bueno y el malo antes de entregar;
- no cambiar de rama con el servidor de desarrollo levantado (error 1).

## Qué me llevo

- **La revisión en vivo sigue encontrando lo que las pruebas no.** Las 17 pruebas y las 254 del backend pasaban
  mientras yo no podía iniciar sesión. Como en la Asignación 3 con H-01, el último paso tiene que ser usar el sistema.
- **Mis ejemplos también se ejecutan.** El error de los hooks salió de un nombre que puse yo en el contexto. El agente
  lo siguió al pie de la letra y el linter fue el que lo paró.
- **Revisar el diseño con mis propios ojos.** Todo cumplía lo que pedí, pero la pantalla de acceso no me convencía en
  la PC. Eso no lo dice ninguna prueba.
