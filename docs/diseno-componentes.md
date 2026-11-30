# Diseño de componentes de Stock Core

Este documento es el que defiendo en el proyecto final (RD-01). Dice, para cada pieza del Core y para el módulo de
negocio, qué hace, qué operaciones expone, con quién habla y por qué interfaz, y dónde está su código. No describe
cómo funciona por dentro otra pieza: cada una se puede leer sola.

## 1. El Core y el módulo de negocio

```mermaid
flowchart TB
    subgraph Clientes["Clientes y procesos aparte"]
        WEB["Interfaz web<br/>React · nginx · web/"]
        SWAGGER["Swagger y PowerShell"]
        ENV["Enviador de correos<br/>src/EnviadorCorreos"]
    end

    subgraph API["API · src/Api (controladores delgados, RD-02)"]
        RO["[RequiereOperacion]<br/>autoriza cada endpoint"]
    end

    subgraph CORE["Core · src/Core (no conoce al negocio, RD-03)"]
        direction TB
        subgraph F["Fundación"]
            CA["1. Control de acceso<br/>PoliticasAcceso · ServicioSesion · ServicioUsuarios"]
        end
        subgraph P["Piezas con datos propios"]
            GP["2. Gestión de permisos<br/>ServicioPermisos"]
            DOC["3. Documentos<br/>ServicioDocumentos"]
        end
        subgraph T["Servicios transversales"]
            NOT["4. Notificaciones y cola<br/>INotificador · ColaCorreos"]
            REP["5. Reportes<br/>RangoFechas · ServicioReportesCore"]
            AUD["6. Auditoría<br/>IAuditoria"]
        end
    end

    subgraph NEG["Módulo de negocio · src/Negocio"]
        ORD["Productos, proveedores y órdenes de compra<br/>ServicioCatalogo · ServicioOrdenesCompra"]
    end

    WEB -->|"/api, mismo origen"| API
    SWAGGER --> API
    API --> CORE
    API --> NEG
    ENV -->|"lee y marca CorreosEnCola"| NOT

    ORD -. "① protege sus endpoints con los roles del Core<br/>y consulta el permiso Ordenes.Recibir" .-> CA
    ORD -. "② dispara notificaciones (INotificador)" .-> NOT
    ORD -. "③ alimenta un reporte (RangoFechas)" .-> REP

    GP --> NOT
    GP --> AUD
    DOC --> AUD
    CA --> AUD
    NOT --> NOT2[("CorreosEnCola")]
```

El negocio se conecta al Core por **tres puntos de contacto, no más**:

1. **Protege sus endpoints con los roles del Core.** Sus operaciones (`Productos.*`, `Proveedores.*`, `Ordenes.*`)
   están declaradas en `PoliticasAcceso` como cualquier otra, y la de recibir órdenes es *otorgable*: el negocio le
   pregunta a Gestión de permisos qué permisos tiene el usuario (`ServicioPermisos.PermisosDeUsuarioAsync`).
2. **Dispara notificaciones** por `INotificador`: orden emitida y orden recibida avisan a quien la creó.
3. **Alimenta un reporte**: «compras por proveedor» usa el mismo `RangoFechas` del Core para interpretar el período.

Adjuntar documentos a una orden sería un cuarto punto (RF-NEG-10, opcional); no lo hice.

La dependencia va en un solo sentido (RD-03): `Core.csproj` no referencia ningún proyecto; `Negocio` referencia a
`Core`; `Datos` (EF Core y el cliente HTTP externo) referencia a los dos; la `Api` los une. El Core compila solo, sin
el negocio: `dotnet build src/Core/Core.csproj`.

## 2. Las piezas

### 2.1 Control de acceso (fundación)

- **Qué hace:** registra cuentas con activación por correo, abre y cierra sesiones con una credencial opaca, administra
  roles y estados de los usuarios, y recupera contraseñas con un código de un solo uso. Decide qué rol exige cada
  operación del sistema.
- **Operaciones:** `Auth.Registrar`, `Auth.Activar`, `Auth.ReenviarActivacion`, `Auth.Login`, `Auth.Yo`,
  `Auth.Logout`, `Auth.Recuperar`, `Auth.Restablecer`, `Auth.CambiarPassword`, `Usuarios.Listar` (otorgable),
  `Usuarios.CambiarRol`, `Usuarios.Desactivar`, `Usuarios.Reactivar`, `Usuarios.ForzarRestablecimiento`. Rutas:
  `/api/auth/*` y `/api/usuarios/*`.
- **Habla con:** la cola de correos (`ColaCorreos.Encolar`) para los enlaces y códigos, y Auditoría (`IAuditoria`)
  para los cambios de rol, estado y contraseña.
- **Código:** `src/Core/Seguridad/` (`PoliticasAcceso`, `HasherContrasena`, `PoliticaContrasena`, `GeneradorTokens`),
  `src/Core/Servicios/` (`ServicioRegistro`, `ServicioSesion`, `ServicioUsuarios`, `ServicioContrasenas`) y, en la
  API, `RequiereOperacionAttribute` y `AutenticacionSesion`.

### 2.2 Gestión de permisos

- **Qué hace:** un usuario pide una operación que su rol no le da; un Administrador la aprueba o la rechaza con motivo.
  Al aprobar, el permiso se aplica solo. Las transiciones están en una sola tabla (RD-04).
- **Operaciones:** `Permisos.Catalogo`, `Permisos.Solicitar`, `Permisos.MisSolicitudes`, `Permisos.VerSolicitud`,
  `Permisos.ListarPendientes`, `Permisos.Aprobar`, `Permisos.Rechazar`. Rutas: `/api/solicitudes-permiso/*`.
- **Habla con:** `INotificador` (solicitud creada, aprobada, rechazada) y `IAuditoria` (cada resolución). Guarda por
  `IRepositorioPermisos`.
- **Código:** `src/Core/Permisos/` (`SolicitudPermiso`, `TransicionesSolicitudPermiso`, `ServicioPermisos`).

### 2.3 Manejador de documentos

- **Qué hace:** sube, lista, descarga y elimina (lógicamente) archivos. Solo el dueño o un Administrador los ve.
- **Operaciones:** `Documentos.Subir`, `Documentos.Listar`, `Documentos.Ver`, `Documentos.Descargar`,
  `Documentos.Eliminar`. Rutas: `/api/documentos/*`.
- **Habla con:** `IAuditoria` (subida y eliminación). Guarda el registro por `IRepositorioDocumentos` y el archivo por
  `IAlmacenArchivos` (en Docker, el volumen `documentos`).
- **Código:** `src/Core/Documentos/`.

### 2.4 Notificaciones y cola de correos

- **Qué hace:** cada evento deja una notificación en la bandeja del destinatario y, si no apagó el canal, encola un
  correo. La API nunca envía correos: el **Enviador** es un proceso aparte que reclama cada correo, lo envía y
  reintenta hasta `CORREO_MAX_INTENTOS`.
- **Operaciones:** `Notificaciones.Listar`, `Notificaciones.MarcarLeida`, `Notificaciones.Preferencias`,
  `Correos.Listar`. Rutas: `/api/notificaciones/*` y `/api/correos`.
- **Expone a otras piezas:** `INotificador` (`NotificarAsync`, `NotificarAdministradoresAsync`, que excluye a quien
  originó el evento) y `ColaCorreos.Encolar`.
- **Código:** `src/Core/Notificaciones/`, `src/Core/Servicios/ColaCorreos.cs`, `ServicioConsultaCorreos.cs` y
  `src/EnviadorCorreos/ProcesadorCola.cs`.

### 2.5 Reportes con agregación

- **Qué hace:** dos reportes agrupados en la base: solicitudes de permiso por mes y estado (Core) y compras por
  proveedor (negocio). Un Estándar solo cuenta lo suyo.
- **Operaciones:** `Reportes.SolicitudesPermiso`, `Reportes.ComprasPorProveedor`. Rutas: `/api/reportes/*`.
- **Expone a otras piezas:** `RangoFechas`, que interpreta `desde` y `hasta` en hora de RD e inclusivos, igual para los
  reportes y para la auditoría.
- **Código:** `src/Core/Reportes/` y, del negocio, `src/Negocio/Reportes/` con `src/Datos/RepositorioReportesNegocioEf.cs`.

### 2.6 Auditoría

- **Qué hace:** guarda quién cambió qué, cuándo y qué había antes. Solo se agrega y se consulta.
- **Operaciones:** `Auditoria.Consultar` (ninguna para editar ni borrar). Ruta: `GET /api/auditoria`.
- **Expone a otras piezas:** `IAuditoria.Registrar(usuario, acción, entidad, id, anterior, nuevo)`. Recibe la entidad
  como dato, así que el Core no necesita conocer al negocio.
- **Código:** `src/Core/Auditoria/`, `src/Core/Datos/AuditoriaEf.cs` y `CoreDbContext` (guarda el registro en la misma
  transacción que el cambio).

### 2.7 Módulo de negocio: inventario

- **Qué hace:** productos, proveedores y órdenes de compra con su máquina de estados (Borrador → Emitida → Recibida, y
  Cancelada). Recibir una orden suma el stock y deja un movimiento por producto. Una orden se cotiza en otra moneda
  con ExchangeRate-API.
- **Operaciones:** `Productos.Crear`, `Productos.Listar`, `Productos.Movimientos`, `Proveedores.Crear`,
  `Proveedores.Listar`, `Ordenes.Crear`, `Ordenes.AgregarDetalle`, `Ordenes.Listar`, `Ordenes.Ver`, `Ordenes.Emitir`,
  `Ordenes.Recibir` (otorgable), `Ordenes.Cancelar`, `Ordenes.Cotizar`. Rutas: `/api/productos/*`,
  `/api/proveedores`, `/api/ordenes-compra/*`.
- **Habla con:** el Core por los tres puntos de contacto de la sección 1; guarda por `IRepositorioNegocio` y pide la
  tasa por `IProveedorTasaCambio`.
- **Código:** `src/Negocio/` (`Dominio/`, `Estados/TransicionesOrdenCompra.cs`, `Servicios/`, `Reportes/`), y en
  `src/Datos/` sus repositorios y `Externos/ClienteExchangeRateApi.cs`.

### 2.8 Interfaz web

- **Qué hace:** cubre todas las operaciones de la API según el rol. No tiene reglas de negocio (RD-02): solo muestra u
  oculta opciones con `puede()`, un espejo de `PoliticasAcceso`, y presenta lo que responde la API.
- **Habla con:** la API por `/api`, con `fetch` y la credencial en `Authorization`. En Docker, nginx reenvía `/api` al
  servicio `api`.
- **Código:** `web/src/` (`api/cliente.ts`, `sesion/`, `paginas/`), `web/nginx.conf` y `web/Dockerfile`.

## 3. Requisitos de diseño: dónde se cumple cada uno

| ID | Cómo se cumple | Dónde | Prueba |
|---|---|---|---|
| RD-01 | Cada pieza tiene su carpeta, su servicio y sus interfaces; este documento las describe sin entrar en otra | `src/Core/*`, `src/Negocio` | — |
| RD-02 | Los controladores solo traducen HTTP; las reglas están en servicios y entidades. La interfaz web no repite reglas | `src/Api/Controllers/`, `web/src/sesion/permisos.ts` | `DetalleOrden.test.tsx` (solo ofrece lo que la API acepta) |
| RD-03 | `Core.csproj` no referencia nada; el negocio referencia al Core | `src/Core/Core.csproj` | `dotnet build src/Core/Core.csproj` compila sin el negocio |
| RD-04 | Una tabla de transiciones por máquina | `TransicionesOrdenCompra.cs`, `TransicionesSolicitudPermiso.cs` | `MaquinaEstadosOrdenCompraTests`, `SolicitudPermisoTests` |
| RD-05 | PBKDF2-SHA256, 100 000 iteraciones, sal de 16 bytes por usuario | `HasherContrasena.cs` | `SeguridadTests` |
| RD-06 | `[RequiereOperacion]` en cada endpoint, leyendo `PoliticasAcceso`; las reglas de dueño en los servicios | `RequiereOperacionAttribute.cs` | `AutorizacionPermisosTests`, `ConsultaEInmutabilidadTests` |
| RD-07 | Contratos con `[Required]` y tipos anulables (H-01), límites de fechas (H-02), validación en el dominio | `src/Api/Contratos/`, `RangoFechas.cs` | `H01*`, `H02FechasExtremasTests` |
| RD-08 | `ManejoErrores` devuelve `ProblemDetails` sin trazas; mensajes de JSON sin nombres internos (H-06); la interfaz nunca muestra un error crudo | `ManejoErrores.cs`, `ConfiguracionControladores.cs`, `web/src/api/cliente.ts` | `H06MensajesJsonTests`, `cliente.test.ts` |
| RD-09 | SQL Server y los volúmenes `datos-sqlserver` y `documentos` | `docker-compose.yml` | `docker compose down` y `up` en el guion de la demo |
| RD-10 | Todo lo sensible se lee de variables de entorno; `.env` no se versiona | `.env.example`, `docker-compose.yml` | `git log --all -- .env` vacío |
| RD-11 | `IReloj` y fechas en UTC; la conversión a hora de RD solo en `RangoFechas` y en la interfaz (`formato.ts`) | `IReloj.cs`, `ConvertidorFechaUtc.cs`, `web/src/utilidades/formato.ts` | `formato.test.ts`, pruebas con reloj fijo |
| RD-12 | Cada pieza se prueba sin levantar la API (254 pruebas en .NET y 17 en la interfaz) | `tests/Core.Tests/`, `web/src/**/*.test.ts(x)` | `dotnet test`, `npm test` |

## 4. Las decisiones que defiendo

- **Credencial opaca en la base, no JWT.** La sesión es un token aleatorio cuyo hash vive en la tabla `Sesiones`.
  Cerrar sesión, cambiar la contraseña, un restablecimiento forzado o desactivar la cuenta la invalidan en el momento
  (RF-CA-12, RF-CA-20). Con JWT habría que esperar a que venciera o mantener una lista negra.
- **Autorización en un solo lugar.** `PoliticasAcceso` dice qué exige cada operación y `[RequiereOperacion]` lo aplica
  en el servidor. Cambiar quién puede hacer algo es cambiar una línea, y una petición armada a mano se rechaza igual
  (RD-06). La interfaz tiene un espejo solo para mostrar u ocultar.
- **Cola de correos con un proceso aparte y reclamo atómico.** La API encola y responde aunque el SMTP esté caído
  (RF-NOT-08). El Enviador reclama cada fila con un `UPDATE ... WHERE Estado = 'Pendiente'` antes de enviarla, así dos
  ejecuciones nunca mandan el mismo correo (RF-NOT-12), y reintenta un número limitado de veces (RF-NOT-10).
- **Agregación en la base.** Los reportes usan `GroupBy`, `Count` y `Sum` que EF Core traduce a SQL: llegan menos filas
  que registros (RF-REP-03) y no se traen tablas enteras a memoria.
- **Fechas en UTC y hora de RD solo al mostrar o filtrar.** Todo se guarda en UTC con `IReloj`. Los filtros de
  reportes y auditoría interpretan `desde`/`hasta` en hora de RD (UTC−4) e inclusivos, y la interfaz formatea todas las
  fechas con un único `formatearFecha`. Dos registros del mismo instante se ven iguales en todas partes (RD-11).
- **Auditoría en la misma transacción y de solo agregar.** El registro se guarda en el mismo `SaveChanges` que el
  cambio, dentro de una transacción: no hay cambio sin registro ni registro sin cambio. `CoreDbContext` rechaza
  modificarlo o borrarlo y, en SQL Server, el trigger `TR_RegistrosAuditoria_SoloAgregar` también. Un cambio que no
  cambia nada no se audita.
- **Tokens de concurrencia (H-08).** `Estado` de órdenes y solicitudes y `Stock` de productos son tokens de
  concurrencia: si otra petición los cambió entre la lectura y el guardado, la segunda recibe `409` y nada cambia. La
  unicidad («una pendiente por operación», «un código por producto») va en índices únicos de la base, no en un `if`.
- **nginx con proxy en lugar de CORS.** La interfaz y la API se sirven desde el mismo origen (`/api` lo reenvía nginx
  al servicio `api`). No hay que abrir orígenes en la API ni manejar credenciales entre dominios.
- **La interfaz sin reglas de negocio (RD-02).** La máquina de estados, los permisos y las validaciones están en la API.
  La interfaz ofrece solo los botones que tienen sentido para el estado y el rol, pero si la API responde `403` o `409`
  muestra su mensaje y recarga. Cambiar la interfaz no obliga a reescribir ninguna regla.
