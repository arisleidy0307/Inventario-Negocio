# Bitácora de delegación: Asignación 3

Agente: Claude (Cowork), el mismo con el que hice la Práctica 5. Auditoría del 29 de noviembre de 2026, sobre la
etiqueta `practica-5` (`7b04214`).

## Cómo hice la auditoría

Revisé lo que el agente construyó en la Práctica 5 (notificaciones, cola de correos y reportes) como revisaría el
trabajo de otra persona, contra tres referencias:

- mis criterios (`docs/criterios-notificaciones-reportes.md`) y los RF-NOT y RF-REP;
- los requisitos de diseño RD-02, RD-03, RD-06, RD-07, RD-08, RD-10 y RD-11;
- los casos que mis criterios no cubrían: entradas vacías o fuera de rango, ningún Administrador activo, peticiones
  simultáneas, un rango sin datos y un destinatario inválido.

Levanté el proyecto con `docker compose up --build` sobre una base vacía y provoqué cada caso contra
`http://localhost:5001`. Las salidas de abajo son las que obtuve. Para la cola usé el procesador a mano
(`docker compose run --rm enviador ...`) con el servicio `enviador` detenido.

Le pedí al agente que, antes de corregir nada, escribiera una prueba que reprodujera cada hallazgo. Por eso cada
hallazgo tiene **dos commits**: primero la prueba, que falla sobre el código de `practica-5`, y después la
corrección, con la que pasa. H-01 tiene cuatro, porque su primera corrección rompió la API y necesitó una segunda
ronda con su propia prueba.

## Resumen

| # | Gravedad | Hallazgo | Requisito | Estado |
|---|---|---|---|---|
| H-01 | Media | Unas preferencias sin el campo `correo` apagan el correo sin avisar | RF-NOT-07, RD-07 | Corregido |
| H-02 | Media | `hasta=9999-12-31` hace que los dos reportes respondan `500` | RF-REP-05, RD-07 | Corregido |
| H-03 | Baja | El Administrador recibe la notificación de su propia solicitud | RF-NOT-01 | Corregido |
| H-04 | Media | Al bajar `CORREO_MAX_INTENTOS`, un correo queda `Pendiente` para siempre | RF-NOT-10, RF-NOT-11 | Corregido |
| H-05 | Media | Dos solicitudes iguales al mismo tiempo quedan duplicadas y avisan dos veces | RF-NOT-01, RF-GP-01 | Corregido |
| H-06 | Baja | Un JSON con un tipo inválido devuelve el nombre interno de una clase | RD-08 | Corregido en la revisión final (ver abajo) |
| H-07 | Media | Dos productos con el mismo código al mismo tiempo terminan en `500` | RD-07 | Corregido en la revisión final |
| H-08 | Alta | Dos transiciones simultáneas pasan la máquina de estados: stock y permisos inconsistentes | RF-NEG-04, RF-GP-06 | Corregido en la revisión final |

**La instrucción de corrección que le di al agente** (después de que me mostró los hallazgos con su evidencia):

> «Corrige H-01 a H-05. Para cada uno, primero escribe una prueba que falle sobre el código actual y cite el
> hallazgo; luego corrige la causa, no el síntoma, revisando si la misma regla está en otro lugar, y haz un commit
> propio por hallazgo. No toques las migraciones existentes ni debilites pruebas. Agrega a `AGENTS.md` y a los
> criterios las reglas que faltaban. Deja H-06 documentado sin corregir.»

Revisé cada corrección: corrí su prueba en el commit de la prueba (falla) y en el de la corrección (pasa), corrí la
suite completa y volví a provocar el caso contra la API levantada. Ese último paso fue el que mostró que la primera
corrección de H-01 rompía la API (ver H-01).

---

## H-01: unas preferencias sin el campo `correo` apagan el correo sin avisar (media)

- **Qué se pidió:** CA-NOT-07. `PUT /api/notificaciones/preferencias` con `{ "correo": false }` apaga el canal de
  correo y con `{ "correo": true }` lo enciende.
- **Qué entregó el agente:** el contrato era `record PreferenciasNotificacionesRequest(bool Correo)`. Si el campo no
  viene, .NET lo lee como `false`. Lo comprobé contra la API con el Administrador:

  ```
  GET /api/notificaciones/preferencias            → 200 {"correo":true,"bandeja":true}
  PUT /api/notificaciones/preferencias  {}        → 200 {"correo":false,"bandeja":true}
  PUT ... {"correos":true}  (mal escrito)         → 200 {"correo":false,"bandeja":true}
  ```

  Un cuerpo vacío o un error de tipeo apagaba el correo en silencio. Buscando si la causa se repetía, encontré lo
  mismo en `POST /api/productos` sin `precioCosto` y en `POST /api/ordenes-compra/{id}/detalles` sin
  `costoUnitario`: se guardaban con `0`.
- **Por qué pasó:** **criterio ausente**. CA-NOT-07 solo decía qué pasa con `true` y con `false`, nunca con un cuerpo
  vacío o incompleto. El agente hizo justo lo que pedía el criterio y yo lo acepté con las dos pruebas felices.
- **Corrección:** el agente, con la instrucción de arriba. Los campos pasan a `bool?` / `decimal?` con
  `[Required]`, así que si faltan responde `400` y no cambia nada. Llevó dos rondas:
  - Primera ronda: prueba `a6d298f` (`tests/Core.Tests/Auditoria/H01PreferenciasTests.cs`), que falla en 5 casos
    sobre `practica-5`, y corrección `8f56d8c`, que puso `[property: Required]` en los records.
  - **Lo que encontré al verificar:** la prueba pasaba, pero al volver a provocar el caso contra la API levantada,
    los tres endpoints respondían `500`, incluso con `{"correo":true}`. ASP.NET Core lanza una excepción si un
    record posicional tiene atributos de validación en sus propiedades. La prueba no lo vio porque validaba con
    `Validator` de DataAnnotations y no con el validador que usa la API.

    ```
    PUT /api/notificaciones/preferencias  {"correo":true}     → 500
    PUT /api/notificaciones/preferencias  {}                  → 500
    POST /api/productos  {"codigo":"P-SIN","nombre":"..."}    → 500
    ```

    Le di al agente esta instrucción: «La corrección de H-01 rompe los tres endpoints con un 500. Escribe primero
    una prueba que valide los contratos con el validador de modelos de MVC, igual que la API, y que falle ahora;
    después corrige los contratos sin tocar las rutas ni las respuestas».
  - Segunda ronda: prueba `1f5f207` (`tests/Core.Tests/Auditoria/H01ValidacionMvcTests.cs`), que falla en sus
    6 casos con `InvalidOperationException: Record type ... has validation metadata defined on property`, y
    corrección `79bfc71`: los tres contratos pasan de record a clase con propiedades `init`, con los mismos
    nombres y mensajes.
- **Qué cambio:**
  - En `AGENTS.md`, sección «Casos borde que siempre debes cubrir»: entradas vacías o incompletas, con tipos
    anulables y `[Required]` en una clase, y la prueba con el validador de MVC.
  - En `AGENTS.md`, una corrección no se da por buena solo porque su prueba pasa: hay que volver a provocar el caso
    contra la API levantada.
  - En los criterios, el nuevo **CA-NOT-08**.

## H-02: `hasta=9999-12-31` hace que los reportes respondan `500` (media)

- **Qué se pidió:** CA-REP-04. Los dos reportes se filtran con `desde` y `hasta` inclusivos; un formato inválido o
  `desde` posterior a `hasta` da `400`.
- **Qué entregó el agente:** `RangoFechas` calculaba el fin del rango sumándole un día a `hasta`. Con la fecha máxima
  posible no hay día siguiente:

  ```
  GET /api/reportes/solicitudes-permiso?hasta=9999-12-31
    → 500 {"title":"Ocurrió un error inesperado. Intenta de nuevo más tarde.","status":500}
  GET /api/reportes/compras-por-proveedor?desde=2026-01-01&hasta=9999-12-31   → 500 (igual)
  GET /api/reportes/solicitudes-permiso?hasta=9999-12-30                       → 200
  GET /api/reportes/solicitudes-permiso?desde=0001-01-01                       → 200
  ```

  La prueba sobre `practica-5` mostró la causa: `ArgumentOutOfRangeException: Value to add was out of range`.
- **Por qué pasó:**
  - **Criterio ausente**: CA-REP-04 solo pedía formato y orden, no fechas extremas.
  - **Revisión insuficiente**: las pruebas del agente usaban fechas de noviembre de 2026 y yo no probé ningún límite.
- **Corrección:** el agente. Con `hasta=9999-12-31` el rango no tiene límite superior. Está en `RangoFechas`, que
  comparten los dos reportes, así que se corrigió una sola vez para ambos.
  - Prueba: `bb2149b` (`H02FechasExtremasTests.cs`, una prueba por reporte).
  - Corrección: `3207a02`.
- **Qué cambio:**
  - En `AGENTS.md`, «Valores extremos: ninguna entrada del usuario puede producir un `500`».
  - En los criterios, el nuevo **CA-REP-06**.

## H-03: el Administrador recibe la notificación de su propia solicitud (baja)

- **Qué se pidió:** CA-NOT-01 («cada Administrador activo tiene una notificación») y, en CA-NOT-03, «si quien emite o
  recibe es el mismo creador de la orden, no se le notifica su propia acción».
- **Qué entregó el agente:** la regla de no notificar la propia acción quedó solo en las órdenes. Un Administrador
  también puede pedir un permiso, y se avisaba a sí mismo:

  ```
  POST /api/solicitudes-permiso  (como admin@stockcore.com)  → 201
  GET  /api/notificaciones       (como admin@stockcore.com)
    → {"noLeidas":1,"notificaciones":[{"tipo":"SolicitudCreada","titulo":"Nueva solicitud de permiso #1",
       "mensaje":"Administrador (admin@stockcore.com) pidió el permiso Ordenes.Recibir. ..."}]}
  ```

- **Por qué pasó:** **criterio ambiguo**. Escribí la regla de «no notificar la propia acción» dentro del criterio
  de órdenes y no como regla general. En CA-NOT-01 di por hecho que solo los Estándar crean solicitudes. El agente la
  aplicó solo donde yo la escribí.
- **Corrección:** el agente. La regla pasó al servicio común: `NotificarAdministradoresAsync` recibe quién originó el
  evento y lo excluye, igual que ya hacían las órdenes. Revisé las aprobaciones y los rechazos: no les aplica, porque
  RF-GP-07 ya impide resolver la propia solicitud.
  - Prueba: `d2d22c5` (`H03NotificacionPropiaTests.cs`).
  - Corrección: `4fd4d30`.
- **Qué cambio:**
  - En `AGENTS.md`, «Reglas transversales en un solo lugar».
  - En los criterios, el nuevo **CA-NOT-09**, que vale para todos los eventos.

## H-04: al bajar `CORREO_MAX_INTENTOS` un correo queda `Pendiente` para siempre (media)

- **Qué se pidió:** CA-COL-03. Hasta 3 intentos; al tercer fallo, `Fallido`, y no se reintenta indefinidamente ni
  desaparece sin rastro.
- **Qué entregó el agente:** el enviador solo tomaba los correos `Pendiente` con `intentos < máximo`. Si el máximo
  baja mientras hay correos con intentos acumulados, esos correos ya no se procesan, pero tampoco pasan a `Fallido`.
  Lo provoqué así, con el enviador continuo detenido y un correo recién encolado (#4):

  ```
  docker compose run --rm -e CORREO_MODO=smtp -e SMTP_HOST=smtp.invalido.local enviador ...
    [error]   #4 -> ...+h04@gmail.com: intento 1 de 3, se reintenta. Failure sending mail.
  (otra vez)
    [error]   #4 -> ...+h04@gmail.com: intento 2 de 3, se reintenta. Failure sending mail.
  docker compose run --rm ... -e CORREO_MAX_INTENTOS=1 enviador ...
    Máximo de intentos por correo: 1 (CORREO_MAX_INTENTOS).
    Enviados: 0. Con error (se reintentan): 0. Fallidos (agotaron 1 intentos): 0.

  GET /api/correos            → #4: estado "Pendiente", intentos 2, ultimoError "Failure sending mail."
  GET /api/correos?estado=Fallido → []
  ```

- **Por qué pasó:** **instrucción incompleta**. CA-COL-03 fijaba el máximo en 3 y no contemplaba que la variable
  cambiara con correos a medio procesar. Tampoco lo pedí en `AGENTS.md`.
- **Corrección:** el agente. Al empezar cada pasada, el enviador marca `Fallido` todo correo `Pendiente` que ya llegó
  al máximo vigente. Conserva su último error y lo cuenta en «Fallidos».
  - Prueba: `59b8f46` (`H04MaxIntentosTests.cs`).
  - Corrección: `b6721db`.
- **Qué cambio:**
  - En `AGENTS.md`, «Configuración que cambia con datos en curso».
  - En los criterios, el nuevo **CA-COL-07**.

## H-05: dos solicitudes iguales al mismo tiempo quedan duplicadas y avisan dos veces (media)

- **Qué se pidió:** CA-NOT-01 (cada Administrador tiene **exactamente una** notificación nueva) y la regla de la
  Asignación 2 de no permitir dos solicitudes pendientes para la misma operación.
- **Qué entregó el agente:** el aviso a los Administradores se dispara después de una comprobación «¿ya tienes una
  pendiente?» que es solo un `if` en el servicio. Con dos peticiones a la vez, las dos pasan el `if` antes de que la
  otra guarde. Lo provoqué enviando 4 veces la misma solicitud en paralelo:

  ```
  4 × POST /api/solicitudes-permiso {"operacion":"Usuarios.Listar"}  (a la vez)
    → estados: [201, 409, 201, 409]
  GET /api/solicitudes-permiso/pendientes  → dos Pendiente de Usuarios.Listar: #2 y #3
  GET /api/notificaciones (Administrador)  → "Nueva solicitud de permiso #3", "... #2"  (dos avisos)
  ```

- **Por qué pasó:**
  - **Criterio ausente**: ningún criterio hablaba de peticiones simultáneas.
  - **Revisión insuficiente**: probé las notificaciones una petición a la vez, y el agente reutilizó la comprobación
    de la Asignación 2 sin preguntarse si alcanzaba.
- **Corrección:** el agente. Un índice único **filtrado** en la base garantiza una sola solicitud `Pendiente` por
  usuario y operación. Si la base rechaza la duplicada, el repositorio responde `409` y no se avisa a nadie.
  - La migración nueva `UnaSolicitudPendientePorOperacion` cierra primero las duplicadas que ya hubiera (deja la más
    antigua), para poder aplicarse sobre una base con datos.
  - Prueba: `f80cd7e` (`H05SolicitudesSimultaneasTests.cs`), que simula las dos peticiones con un repositorio que
    responde «no hay pendiente», como vería cada una antes de que la otra guarde.
  - Corrección: `178d25c`.
- **Qué cambio:**
  - En `AGENTS.md`, «Peticiones simultáneas: la unicidad va en la base».
  - En los criterios, el nuevo **CA-NOT-10**.

## H-06: un JSON con un tipo inválido devuelve el nombre interno de una clase (baja)

- **Qué se pidió:** RD-08: ninguna respuesta expone trazas, rutas ni consultas.
- **Qué vi:**

  ```
  PUT /api/notificaciones/preferencias {"correo":null}   (antes de H-01)
    → 400 {"errors":{"$.correo":["The JSON value could not be converted to
           Inventario.Api.Contratos.PreferenciasNotificacionesRequest. Path: $.correo | ..."]}}
  ```

  No hay traza, ni ruta de archivos, ni consulta, pero sí el nombre interno del tipo y la ruta dentro del JSON. Con
  H-01 ya corregido, sigue pasando con otro tipo interno:

  ```
  PUT /api/notificaciones/preferencias {"correo":"hola"}
    → 400 {"errors":{"req":["The req field is required."],
           "$.correo":["The JSON value could not be converted to System.Nullable`1[System.Boolean]. ..."]}}
  ```
- **Por qué pasó:** es el comportamiento por defecto de ASP.NET Core con JSON mal formado y afecta a **todos** los
  endpoints desde la Práctica 1, no solo a lo delegado. Mi revisión de RD-08 solo miraba los errores `500`.
- **Por qué no lo corregí en la primera ronda:**
  - Es de gravedad baja: no expone datos ni la estructura del servidor.
  - Pensé que probarlo bien necesitaba un servidor de prueba, y con él un paquete nuevo que `AGENTS.md` no permite
    sin aprobarlo.
- **Corrección (en la revisión final):** el agente. Me equivoqué en lo del paquete: la prueba puede leer el
  cuerpo con el mismo lector JSON de la API y armar el `400` con la misma fábrica de MVC, sin levantar nada.
  - Primero un commit sin cambio de comportamiento, `9db6844`: la configuración de los controladores pasa a
    `ConfiguracionControladores.AgregarControladores()`, que usan la API y las pruebas.
  - Prueba `8a0b9ce` (`H06MensajesJsonTests.cs`), que falla porque el mensaje trae
    `` System.Nullable`1[System.Boolean] ``, y corrección `6eb97d0`: `AllowInputFormatterExceptionMessages = false` y, en
    lugar del mensaje interno, «El valor no tiene el tipo esperado para este campo.».
  - Al provocarlo contra la API vi que el `400` también decía «The req field is required.», con el nombre del
    parámetro del controlador. Prueba `e698f3d` y corrección `c7f94ed`: si el error ya está en un campo, ese
    segundo error se quita.
- **Qué cambio:**
  - En `AGENTS.md`, «Mensajes de error sin detalles internos», y la lista de códigos de `ExcepcionControlada`
    completa (faltaban 401 y 423).
  - En los criterios, **CA-NOT-08** también cubre un tipo inválido.

## Casos revisados sin hallazgo

| Caso | Qué hice | Resultado |
|---|---|---|
| Notificación de otro usuario cambiando el id (RF-NOT-04, 05; RD-06) | `POST /api/notificaciones/{id}/leer` con el token de otro Estándar | `403` y la notificación sigue sin leer |
| Servidor de correo caído (RF-NOT-08) | Registro con `SMTP_HOST=smtp.invalido.local` | `201` en 0.4 s; el correo queda en la cola |
| Reintentos y duplicados (RF-NOT-10, 12) | Enviador con SMTP inválido y luego el procesador dos veces seguidas | 3 intentos y `Fallido`; la segunda ejecución da `Enviados: 0` |
| Correo apagado (RF-NOT-07) | `{"correo":false}` y luego un rechazo | Llega a la bandeja y no se encola correo |
| Agregación en la base y último día (RF-REP-03, 05) | Lectura de las consultas y `hasta` = hoy en hora de RD | `GROUP BY` en SQL; el último día cuenta completo |
| Reporte de un Estándar (RF-REP-04) | Los dos reportes con dos Estándar | Cada uno solo cuenta lo suyo |
| Rango sin datos | `compras-por-proveedor?desde=2020-01-01&hasta=2020-01-31` | `200`, `totalOrdenes: 0`, `filas: []` |
| Destinatario inválido | La API valida el correo al registrar, así que no se puede encolar uno inválido. En SMTP, `MailMessage` falla al construirse | Cuenta como fallo de envío: 3 intentos y `Fallido`, con su error |
| Ningún Administrador activo | Lectura de `NotificarAdministradoresAsync` | La solicitud se crea y no se notifica a nadie; no incumple RF-NOT-01 («nadie más la recibe») |
| RD-02, RD-03, RD-10, RD-11 | Lectura de los controladores, las referencias entre proyectos, el historial y las fechas | Controladores delgados; Core no referencia Negocio; sin credenciales; fechas en UTC con `IReloj` y la conversión a UTC−4 solo en los reportes, como está declarado |

## Verificación contra la API corregida

Después de las correcciones volví a levantar el proyecto con `docker compose up --build` sobre la misma base (con
los datos de la auditoría) y repetí cada caso:

| Hallazgo | Qué ejecuté | Resultado |
|---|---|---|
| H-01 | `PUT /api/notificaciones/preferencias` con `{}` y con `{"correos":true}` | `400` con «Indica «correo»: true para recibir...»; `GET` sigue en `{"correo":true}` |
| H-01 | El mismo `PUT` con `{"correo":false}` y con `{"correo":true}` | `200` |
| H-01 | `POST /api/productos` sin `precioCosto`; detalle sin `costoUnitario` | `400` «El precio de costo es obligatorio.»; `400` |
| H-01 | Producto y detalle con todos sus campos | `201`; `200` |
| H-02 | Los dos reportes con `hasta=9999-12-31` | `200` y `200` |
| H-03 | Con un segundo Administrador, el primero crea una solicitud (#8) | `201`; quien la crea recibe 0 notificaciones y el otro Administrador, una («Nueva solicitud de permiso #8») |
| H-04 | Con el enviador detenido, un correo nuevo (#11): dos pasadas con `SMTP_HOST=smtp.invalido.local` y una tercera con `CORREO_MAX_INTENTOS=1` | Intentos 1 y 2 de 3; la tercera pasada muestra `[fallido] 1 correo(s) pendientes ya tenían 1 intento(s) o más.` y `GET /api/correos` da #11 `Fallido`, 2 intentos, «Failure sending mail.» |
| H-05 | Las duplicadas que ya había (#2 y #3), al aplicar la migración | #2 sigue `Pendiente`; #3 `Rechazada` con «Solicitud duplicada: se creó al mismo tiempo que otra igual.» |
| H-05 | Un Estándar nuevo envía 4 veces a la vez la misma solicitud | `[201, 409, 409, 409]`, una sola pendiente y el Administrador recibe una sola notificación |
| H-06 | `PUT /api/notificaciones/preferencias` con `{"correo":"hola"}` | `400` con `"$.correo": ["El valor no tiene el tipo esperado para este campo."]` y nada más |
| H-07 | 4 `POST /api/productos` con el mismo código a la vez | `[409, 201, 409, 409]` |
| H-08 | 4 `recibir` de la misma orden a la vez | Una `200` y tres `409` («Otra operación cambió esta orden...»), 1 movimiento, stock 5 |
| H-08 | Dos órdenes del mismo producto (3 y 2 unidades) recibidas a la vez, y reintento de la rechazada | `[409, 200]`; con el reintento, el stock pasa de 5 a 10 |
| H-08 | Aprobar y rechazar a la vez la misma solicitud | Rechazar `200` y aprobar `409` («Otro Administrador resolvió esta solicitud...»); queda `Rechazada` y sin permiso |

También repasé los frentes de la revisión acumulada que tocan estos cambios:

- registro con activación por la cola;
- inicio y cierre de sesión (el token da `401` después del cierre);
- recuperación de contraseña con el código del correo (`200`; la contraseña anterior da `401` y el código no se puede reusar);
- `403` a un Estándar en una operación de Administrador;
- aprobar una solicitud (`200`), aprobarla o rechazarla otra vez (`409`) y rechazar otra con motivo (`200`);
- la transición prohibida de las órdenes (recibir en `Borrador` da `409`);
- un documento subido antes de `docker compose down` (sin `-v`) se descarga igual después de `up`.

## Revisión final antes de entregar

Con H-01 a H-05 ya fusionados (`6c95202`), y antes de entregar, revisé todo el proyecto otra vez, no solo lo delegado en la Práctica 5, buscando
la misma clase de defectos que salieron en la auditoría. Le pedí al agente:

> «Revisa todo el proyecto con las reglas nuevas de `AGENTS.md`, sobre todo la de peticiones simultáneas: busca dónde
> más se comprueba algo con un `if` antes de guardar. Para cada defecto, primero una prueba que falle y la evidencia
> contra la API levantada; luego la corrección. Corrige también H-06 y lo que esté desactualizado en el README.»

Las dos salidas de abajo las obtuve contra la API en `6c95202`, antes de corregir.

### H-07: dos productos con el mismo código al mismo tiempo terminan en `500` (media)

- **Qué se pidió:** RF-NEG-02 (un código por producto, `409` si se repite) y RD-07 (ningún `500` por una entrada del
  usuario).
- **Qué hacía el código:** `ServicioCatalogo` comprobaba con un `if` que el código no existiera. El índice único de la
  base sí rechazaba el duplicado, pero nadie convertía ese rechazo en `409`:

  ```
  4 × POST /api/productos {"codigo":"P-H07-42696",...}  (a la vez)
    → estados: [500, 201, 500, 500]
  ```

- **Por qué pasó:** **revisión insuficiente**. Con H-05 agregué la regla de peticiones simultáneas a `AGENTS.md`, pero
  solo la apliqué a las solicitudes de permiso y no busqué dónde más se repetía la misma comprobación.
- **Corrección:** el agente. `RepositorioNegocioEf.GuardarAsync` convierte el rechazo del índice único de un producto
  nuevo en `409` «Ya existe un producto con ese código.», igual que H-05 en Gestión de permisos.
  - Prueba: `c61780d` (`H07ProductoDuplicadoTests.cs`).
  - Corrección: `26e178e`.
- **Qué cambio:** en `AGENTS.md`, la regla de peticiones simultáneas ahora nombra también los códigos de producto y
  dice que el repositorio convierte la violación en `409`.

### H-08: dos transiciones simultáneas pasan la máquina de estados (alta)

- **Qué se pidió:** RF-NEG-04 y RF-GP-06: una transición fuera de la tabla se rechaza y el estado no cambia. Recibir
  una orden suma su stock una sola vez.
- **Qué hacía el código:** la máquina de estados valida con el estado que la petición **leyó**. Si dos peticiones leen
  `Emitida` al mismo tiempo, las dos pasan:

  ```
  4 × POST /api/ordenes-compra/2/recibir  (a la vez, orden de 5 unidades)
    → estados: [200, 200, 200, 200]
  GET /api/productos/6/movimientos → 4 entradas de 5 unidades
  GET /api/productos               → stock: 5   (no coincide con los movimientos)
  ```

  Con las pruebas encontré otras dos caras del mismo defecto:
  - aprobar y rechazar a la vez la misma solicitud la dejaba `Rechazada` con el permiso ya otorgado;
  - dos órdenes distintas del mismo producto recibidas a la vez perdían stock (5 + 3 dejaba 3).
- **Por qué pasó:** **criterio ausente** y **revisión insuficiente**. Mis criterios y las pruebas de la máquina de
  estados siempre usaban una petición a la vez. La auditoría encontró H-05, pero no pensé en las transiciones.
- **Corrección:** el agente. `Estado` de órdenes y solicitudes y `Stock` de productos pasan a ser tokens de
  concurrencia: EF Core guarda el cambio solo si la fila sigue como se leyó. Si no, los repositorios responden
  `409` y nada cambia. Las máquinas de estados no se tocaron. La migración `EstadosConControlDeConcurrencia` no
  cambia tablas: solo deja al día la instantánea del modelo.
  - Prueba: `391feb3` (`H08TransicionesSimultaneasTests.cs`, cuatro casos).
  - Corrección: `625587b`.
- **Qué cambio:** en `AGENTS.md`, la regla de peticiones simultáneas cubre las transiciones de estado y los saldos,
  con la forma de probarlo (dos contextos que leen antes de que el otro guarde).

### Lo que estaba desactualizado

- El README decía `git checkout practica-4` en «Contenedor» y `git checkout practica-3` en «Ejecutar sin Docker».
- El README nombraba un archivo de pruebas que ya no existe (`TransicionesOrdenCompraTests.cs`).
- `scripts/variables.ejemplo.ps1` no tenía `CORREO_MODO`, `CORREO_MAX_INTENTOS`, `EXCHANGE_API_KEY` ni las variables
  de documentos.
- `docs/pruebas.http` llegaba solo hasta la Asignación 2.

## Cómo verificar cada hallazgo

Para cada uno, la prueba falla en el commit de la prueba y pasa en el de la corrección:

```powershell
git checkout a6d298f; dotnet test --filter "Hallazgo=H-01"   # falla
git checkout 8f56d8c; dotnet test --filter "Hallazgo=H-01"   # pasa la primera ronda
git checkout 1f5f207; dotnet test --filter "Hallazgo=H-01"   # falla (el 500 que vi en la API)
git checkout 79bfc71; dotnet test --filter "Hallazgo=H-01"   # pasa
# igual con H-02 (bb2149b / 3207a02), H-03 (d2d22c5 / 4fd4d30),
# H-04 (59b8f46 / b6721db) y H-05 (f80cd7e / 178d25c)
# Revisión final: H-06 (8a0b9ce / 6eb97d0 y e698f3d / c7f94ed),
# H-07 (c61780d / 26e178e) y H-08 (391feb3 / 625587b)
git checkout asignacion-3; dotnet test                       # toda la suite pasa
```
