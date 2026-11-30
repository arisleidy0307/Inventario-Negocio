# AGENTS.md: contexto para el agente

Este archivo es lo primero que debes leer antes de tocar el repositorio. Si algo de lo que te pido choca con
estas reglas, **detente y pregúntame**; no decidas por tu cuenta.

## Propósito del proyecto

**Stock Core** es la API de inventario de un negocio pequeño (Programación III, ITLA). Tiene:

- **Core**, reutilizable por cualquier negocio:
  - Control de acceso: registro con activación por correo, sesión, roles Administrador/Estándar y recuperación de contraseña.
  - Gestión de permisos: solicitudes que un Administrador aprueba o rechaza.
  - Manejador de documentos.
  - Una **cola de correos** con un proceso enviador independiente.
  - Motor de notificaciones y reportes con agregación (Práctica 5).
  - Historial de auditoría (Asignación 4).
- **Negocio**: productos, proveedores y órdenes de compra con su máquina de estados
  (Borrador → Emitida → Recibida, y Cancelada). Además, la cotización de órdenes con una API externa de tasas de cambio.

Además, una **interfaz web** (`web/`) que consume la API (sección «Interfaz web», abajo).

La última tarea que delegué fue esa interfaz y la integración final (proyecto final, `docs/bitacora-proyecto-final.md`).
Antes, en la Asignación 4, delegué la **Pieza 6 del Core: el historial de auditoría** (quién cambió qué, cuándo y qué
había antes), con sus criterios en **`docs/criterios-auditoria.md`**; siguen valiendo y yo los compruebo uno por uno.
Las piezas anteriores (notificaciones, cola y reportes) siguen con sus criterios en
`docs/criterios-notificaciones-reportes.md` y no deben romperse.

Lo que espero del diseño de la auditoría:

- **Va en el Core** (`src/Core/Auditoria/`) y no conoce el módulo de negocio (RD-03): recibe la entidad y su
  identificador como datos.
- **El registro se escribe en la misma transacción que el cambio**, en el mismo `SaveChanges` del servicio que hace
  el cambio. No puede quedar un cambio sin su registro ni un registro de un cambio que no se guardó.
- **El historial solo se agrega y se consulta.** Ningún endpoint, servicio ni repositorio lo edita o lo borra.
- **Nunca guarda secretos**: ni contraseñas, ni hashes, ni sales, ni códigos o enlaces de recuperación o activación.

## Lenguaje, framework y herramientas

| Qué | Versión |
|---|---|
| Lenguaje | C# 12 (`<LangVersion>latest</LangVersion>`), `Nullable` e `ImplicitUsings` activados |
| Framework | .NET 8 (`net8.0`), ASP.NET Core Web API con controladores |
| Datos | EF Core 8.0.8 sobre SQL Server. Migraciones en `src/Datos/Migraciones`; la API las aplica sola al arrancar |
| Pruebas | xUnit 2.9 en `tests/Core.Tests`; SQLite en memoria solo para pruebas de integración |
| Contenedores | Docker Compose: servicios `db` (SQL Server), `api`, `enviador` y `web` (nginx con la interfaz) |
| Interfaz web | React 18 + TypeScript + Vite en `web/`; Vitest y Testing Library; ESLint |

## Estructura

```
src/Core/            Control de acceso, Gestión de permisos, Documentos, cola de correos. NO referencia a Negocio
src/Negocio/         Dominio, máquina de estados y servicios del inventario. Referencia solo a Core
src/Datos/           AppDbContext (Core + Negocio), repositorios EF, migraciones y clientes externos
src/Api/             Controladores delgados, autenticación, filtro [RequiereOperacion], manejo de errores
src/EnviadorCorreos/ Proceso independiente que envía la cola
tests/Core.Tests/    Pruebas (una carpeta por pieza)
web/                 Interfaz web: src/api (cliente), src/sesion, src/paginas, src/componentes; Dockerfile y nginx.conf
```

## Cómo correrlo

Con Docker (es como lo revisan):

```powershell
Copy-Item .env.example .env
docker compose up --build
```

La interfaz queda en **http://localhost:8080** (`WEB_PUERTO` en `.env` si ese puerto está ocupado) y la API en
**http://localhost:5001** (Swagger en `/swagger`). Los correos, con `CORREO_MODO=consola`, se
leen con `docker compose logs enviador`. Sin Docker, ver la sección «4. Ejecutar sin Docker» del README.

**Los comandos que me des son para PowerShell 5.1 en Windows**, no para bash: evita comillas dobles dentro de un
argumento para `docker compose exec` (PowerShell las quita) y, si hace falta SQL, mándalo por la entrada estándar.
Ten en cuenta que `docker compose up --build` recrea los contenedores y borra sus logs: si necesito un enlace o un
código del correo, pídemelo después de reconstruir.

## Cómo probarlo

En la raíz:

```powershell
dotnet test
```

**Todas** las pruebas deben pasar antes de que me entregues algo. No necesita Docker, SQL Server ni internet.
Cada comportamiento nuevo lleva su prueba.

## Convenciones de código

- **Todo en español**: clases, métodos, variables, mensajes y comentarios (`ServicioNotificaciones`,
  `MarcarComoLeidaAsync`). PascalCase para tipos y miembros públicos, camelCase para variables y parámetros,
  `_camelCase` para campos privados. Los métodos asíncronos terminan en `Async`.
- **Controladores delgados (RD-02)**: solo traducen HTTP y llaman a un servicio. Las reglas van en los servicios
  o en las entidades.
- **Autorización en un solo lugar**: cada operación nueva se declara en `src/Core/Seguridad/PoliticasAcceso.cs`
  (`Operaciones` + `PorOperacion`) y el endpoint lleva `[RequiereOperacion(...)]`. Las reglas de dueño
  («solo el propio usuario») van en el servicio.
- **Errores previstos** con `ExcepcionControlada` (`Solicitud` 400, `NoAutorizado` 401, `Prohibido` 403,
  `NoEncontrado` 404, `Conflicto` 409, `NoDisponible` 503; el inicio de sesión usa además 423 para la cuenta
  bloqueada). Nunca devolver trazas, excepciones sin manejar ni nombres internos de clases (RD-07, RD-08).
- **Fechas** siempre en UTC con `IReloj` (nada de `DateTime.Now` en servicios), para poder fijar el reloj en
  las pruebas (RD-11).
- **Correos**: la API **nunca** envía correo directamente. Solo los encola (`ColaCorreos` o la tabla
  `CorreosEnCola`) y el `EnviadorCorreos` los envía (RF-NOT-08).
- **Persistencia**: los cambios de modelo van en una **migración nueva** dentro de `src/Datos/Migraciones`.
  La agregación de los reportes se hace en la consulta (`GroupBy`/`Sum`/`Count` traducidos a SQL), no trayendo
  todas las filas para sumarlas en el controlador.
- **Pruebas**: una prueba por comportamiento, con nombre `Operacion_Situacion_Resultado` y las tres fases
  marcadas `// Preparar`, `// Actuar`, `// Verificar`. Cada prueba crea sus propios datos.
- **Commits**: uno por cambio coherente, con el formato `tipo(RF-XX-NN): descripción en español`
  (`feat`, `fix`, `test`, `refactor`, `docs`, `build`). Para un hallazgo, `test(H-NN)` y `fix(H-NN)`. Una rama por
  funcionalidad.

## Interfaz web

- **Dónde vive:** `web/`. El cliente de la API está en `web/src/api/cliente.ts`, la sesión en `web/src/sesion/` y
  cada pantalla en `web/src/paginas/`. En Docker la sirve nginx, que reenvía `/api` al servicio `api`.
- **Cómo se corre en desarrollo:** con la API levantada en Docker, `cd web`, `npm install` y `npm run dev`
  (http://localhost:5173; Vite reenvía `/api` a `http://localhost:5001`).
- **Cómo se prueba:** en `web/`, `npm run lint`, `npm test -- --run` y `npm run build`, además de `dotnet test` en la
  raíz. GitHub Actions corre los dos.
- **No dupliques lógica (RD-02).** Las reglas (máquinas de estados, permisos, validaciones, cálculos) están en la API.
  La interfaz solo decide qué mostrar: `puede()` en `web/src/sesion/permisos.ts` es un espejo de `PoliticasAcceso`
  para mostrar u ocultar, y si cambia una exigencia en el backend se cambia ahí también. Si la API responde `403` o
  `409`, se muestra su mensaje; nunca un error crudo, una traza ni un JSON (RD-08).
- **Fechas y montos** solo con `web/src/utilidades/formato.ts` (hora de RD, DOP). Los nombres legibles, en
  `etiquetas.ts`.
- **Estilo visual:** sobrio, como un sistema administrativo. Colores y espacios solo con las variables de
  `web/src/estilos/variables.css`; un CSS Module por componente; sin degradados, emojis, sombras grandes ni frases de
  relleno. Los hooks empiezan con `use` (lo exige React) y el resto del nombre va en español.
- **Antes de entregar, pruébalo en el navegador** contra la API levantada, con el caso bueno y el malo, como
  Administrador y como Estándar. Que las pruebas pasen no basta.
- **No cambies de rama con el servidor de desarrollo levantado.** Si los archivos desaparecen un momento, Vite se
  reinicia sin su configuración y deja de reenviar `/api` (pasó en el proyecto final). Después de cambiar de rama,
  vuelve a probar el inicio de sesión.

## Restricciones

**No puedes tocar** (si crees que hace falta, pregúntame primero):

- Las **migraciones existentes** en `src/Datos/Migraciones`: no se editan ni se borran; solo se agregan nuevas.
- Las **máquinas de estados**: `src/Negocio/Estados/TransicionesOrdenCompra.cs` y
  `src/Core/Permisos/TransicionesSolicitudPermiso.cs`, con sus tablas de transiciones.
- Las **reglas existentes** de Control de acceso, Gestión de permisos, Documentos y Negocio. Puedes llamarlas o
  avisar de sus eventos, pero no cambiar lo que permiten o rechazan.
- Las **pruebas existentes**: no se borran, no se debilitan, no se saltan (`Skip`).
- Las **rutas y respuestas de los endpoints existentes**, el puerto `5001` y los nombres de los servicios y
  volúmenes de `docker-compose.yml`.
- Los **paquetes NuGet**: no agregues dependencias nuevas sin preguntar.

**Secretos (nunca, bajo ninguna circunstancia):**

- **No leas, abras, imprimas ni modifiques el archivo `.env`** ni `scripts/variables.ps1`. Si necesitas saber
  qué variables existen, mira `.env.example` y `scripts/variables.ejemplo.ps1`.
- **No escribas credenciales** (contraseñas, claves de API, usuarios SMTP reales, cadenas de conexión con
  contraseña real) en el código, en `appsettings`, en `Dockerfile`, en `docker-compose.yml`, en la documentación
  ni en los mensajes de commit. Todo valor sensible se lee de una variable de entorno (RD-10).
- En los ejemplos usa valores ficticios evidentes (`tu-correo@gmail.com`, `tu-clave-de-exchangerate-api`).

## Casos borde que siempre debes cubrir

Los agregué después de auditar la Práctica 5 (`docs/bitacora-asignacion-3.md`). Cada uno salió de un defecto real
que mis criterios no cubrían. Antes de entregar, cada operación nueva necesita una prueba para cada caso que aplique:

- **Entradas vacías o incompletas (H-01).** Un campo booleano o numérico que falta en el JSON no puede leerse como
  `false` o `0`. Usa tipos anulables (`bool?`, `decimal?`) con `[Required]`; un cuerpo `{}` o un nombre mal escrito
  debe dar `400` y no cambiar nada. Ese contrato va como **clase con propiedades `init`**, no como record
  posicional: ASP.NET Core responde `500` si un record tiene atributos de validación en sus propiedades. Pruébalo
  con el validador de MVC (`IObjectModelValidator`), no solo con `Validator`.
- **Valores extremos (H-02).** Fechas `0001-01-01` y `9999-12-31`, números enormes, textos larguísimos. Nunca se
  hace aritmética que pueda desbordar sin comprobar el límite; ninguna entrada del usuario puede producir un `500`.
- **Reglas transversales en un solo lugar (H-03).** Si una regla vale para todos los eventos (por ejemplo, «a nadie
  se le notifica su propia acción»), va en el servicio común, no repetida en cada evento. Cuando corrijas una regla,
  busca dónde más se repite.
- **Configuración que cambia con datos en curso (H-04).** Un valor de `.env` (máximos, plazos) puede cambiar con
  registros a medio procesar. Ninguno puede quedar atascado en un estado intermedio para siempre.
- **Peticiones simultáneas (H-05, H-07, H-08).** Una regla de unicidad («solo una pendiente», «un código por
  producto») no se garantiza con un `if` antes de guardar: va como restricción en la base (índice único) y el
  repositorio convierte la violación en `409`. Lo mismo con las transiciones de estado y los saldos como el stock:
  la máquina de estados valida lo que la petición **leyó**, así que `Estado` y `Stock` son tokens de concurrencia
  (`IsConcurrencyToken`) y, si otra petición los cambió antes de guardar, se responde `409`. Pruébalo con dos
  contextos que leen antes de que el otro guarde (ver `tests/Core.Tests/Auditoria/H08TransicionesSimultaneasTests.cs`).
- **Mensajes de error sin detalles internos (H-06).** Ninguna respuesta, ni siquiera un `400` de validación, muestra
  nombres de clases, tipos de .NET o rutas. La configuración de los controladores vive en
  `src/Api/Infraestructura/ConfiguracionControladores.cs` y las pruebas la usan tal cual.
- **Un cambio que no cambia nada no se audita (Asignación 4).** Si una operación deja el dato igual (reactivar a
  un usuario activo, asignar el rol que ya tenía), responde igual que siempre pero no escribe en el historial. Cada
  evento auditado necesita su prueba «sin cambio» además de la del cambio real. El historial no se puede borrar, así
  que un registro de más es para siempre.
- **Toda corrección empieza con una prueba que falla** sobre el código anterior y cita el hallazgo en su nombre o en
  un comentario. Primero el commit de la prueba y después el de la corrección.
- **Una corrección no está terminada porque su prueba pase.** Vuelve a provocar el caso contra la API levantada
  (`docker compose up --build`) con el cuerpo malo y con el correcto antes de darla por buena.

**Git:** trabaja en ramas y deja commits; **no hagas `push`, no crees etiquetas y no fusiones a `main`**. Eso
lo hago yo después de revisar contra los criterios.
