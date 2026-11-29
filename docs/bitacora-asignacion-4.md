# Bitácora de delegación: Asignación 4

Agente: Claude (Cowork), el mismo de la Práctica 5 y la Asignación 3. Trabajo del 29 de noviembre de 2026.

## La tarea que delegué: la Pieza 6, historial de auditoría

### Qué le pedí

Seguí el mismo método de la Práctica 5: primero escribí qué tenía que cumplir y después delegué.

1. **Criterios antes del código.** `docs/criterios-auditoria.md` (commit `327ea8e`) tiene un criterio por requisito
   (CA-AUD-01 a 10). Esta vez incluí desde el principio los casos borde que salieron en la Asignación 3: filtros
   inválidos, `hasta=9999-12-31`, peticiones simultáneas (H-08) y la garantía de que un intento rechazado no deja
   registro.
2. **La tarea en `AGENTS.md`** (mismo commit): la Pieza 6 va en el Core sin conocer al negocio (RD-03); el registro se
   escribe en el mismo `SaveChanges` que el cambio; el historial solo se agrega y se consulta; y nunca guarda
   secretos.
3. **En el chat** le pasé el enunciado de la Asignación 4 y le pedí trabajar como en la Práctica 5. Es decir: criterios
   y `AGENTS.md` primero, luego el código y las pruebas, y al final una revisión contra la rúbrica y en vivo,
   corrigiendo lo que fallara.

`git log` lo muestra: `327ea8e` (criterios y `AGENTS.md`) es anterior al primer commit de la auditoría (`067fd3e`).

### Qué me devolvió

| Commit | Qué hace |
|---|---|
| `067fd3e` | `RegistroAuditoria`, `IAuditoria` y `AuditoriaEf`. `CoreDbContext` guarda el cambio y sus registros en una transacción y rechaza modificar o borrar un registro. Migración `HistorialAuditoria` con el trigger `TR_RegistrosAuditoria_SoloAgregar` |
| `6c5f4d7` | Los eventos: aprobar y rechazar solicitudes, subir y eliminar documentos, cambiar rol, desactivar, reactivar y los tres cambios de contraseña |
| `a66b1d8` | `GET /api/auditoria`, solo Administrador, con los filtros `usuarioId`, `entidad`, `desde` y `hasta` |
| `e9a57de` | 26 pruebas: una por evento con todos sus campos, el Estándar rechazado, ninguna operación que edite o borre, filtros, transacción y que la API arma los servicios con el historial conectado |

La suite pasó completa (`total: 251; failed: 0`). Una decisión del agente que acepté fue el `entidadId` de un
documento recién subido: se lee **al guardar**, porque la base asigna el `Id` en ese momento. Por eso `CoreDbContext`
guarda primero el cambio y después el registro, en la misma transacción.

### Cómo lo revisé

Con la API levantada en Docker sobre SQL Server, provoqué cada evento y leí el registro que dejaba. Así quedaron los
primeros nueve (resumidos):

```
 1  h05@stockcore.test   SolicitudPermiso.Aprobar  SolicitudPermiso 8  {"estado":"Pendiente",...} → {"estado":"Aplicada",...,"permisoOtorgado":true}
 2  admin@stockcore.com  Usuario.CambiarRol        Usuario 3           {"rol":"Administrador"} → {"rol":"Estandar"}
 3  admin@stockcore.com  SolicitudPermiso.Rechazar SolicitudPermiso 1004 {"estado":"Pendiente",...} → {"estado":"Rechazada",...,"motivo":"Prueba de auditoría"}
 4  h05@stockcore.test   Documento.Subir           Documento 2         {"existe":false} → {"existe":true,"nombre":"auditado.txt",...}
 5  h05@stockcore.test   Documento.Eliminar        Documento 2         {"nombre":"auditado.txt","eliminado":false} → {...,"eliminado":true}
 6  admin@stockcore.com  Usuario.Desactivar        Usuario 3           {"estado":"Activo"} → {"estado":"Desactivado","sesionesCerradas":4}
 7  admin@stockcore.com  Usuario.Reactivar         Usuario 3           {"estado":"Desactivado"} → {"estado":"Activo"}
 8  h05@stockcore.test   Usuario.CambiarContrasena Usuario 3           {"contrasena":"Vigente"} → {"contrasena":"Nueva","iniciadoPor":"PropioUsuario",...}
 9  admin@stockcore.com  Usuario.ForzarRestablecimiento Usuario 3      {"contrasena":"Vigente"} → {"contrasena":"Anulada por un Administrador","iniciadoPor":"Administrador",...}
```

También comprobé:

- Estándar `403`, sin token `401` y `PUT /api/auditoria` `405`.
- Los filtros por usuario, entidad y fechas, y los inválidos (`400`).
- Que ningún registro contiene contraseñas ni códigos.
- El restablecimiento con el código del correo, registrado como `"iniciadoPor":"PropioUsuario"`.

Casi todo cumplía. Lo que no, está abajo.

## Errores del agente

### Error 1: auditaba cambios que no cambiaban nada

- **Qué pasó:** reactivar a un usuario que ya estaba activo, o ponerle el rol que ya tenía, respondía `200` y dejaba
  un registro con el valor anterior igual al nuevo:

  ```
  POST /api/usuarios/3/reactivar          (ya estaba activo)  → 200
  PUT  /api/usuarios/3/rol {"rol":"Estandar"} (ya era Estandar) → 200
  GET  /api/auditoria?usuarioId=1&entidad=Usuario&desde=2026-11-29&hasta=2026-11-29
    11  Usuario.CambiarRol  {"rol":"Estandar"} → {"rol":"Estandar"}
    10  Usuario.Reactivar   {"estado":"Activo"} → {"estado":"Activo"}
  ```

  El historial afirma que el Administrador cambió algo que no cambió. Como el historial no se puede borrar (RF-AUD-06),
  esos dos registros siguen en mi base local: los dejé como evidencia.
- **Cómo lo detecté:** al revisar cada evento en vivo, repetí las operaciones de usuario para ver qué pasaba con un
  dato que ya estaba en ese estado.
- **Por qué pasó:**
  - **Criterio incompleto:** CA-AUD-04 decía qué registrar cuando el rol o el estado cambian, pero no qué hacer
    cuando no cambian. Sí lo había escrito para los intentos rechazados (CA-AUD-02), pero no para las operaciones
    que responden bien sin cambiar nada.
  - **Revisión insuficiente de las pruebas:** las 26 pruebas del agente solo usaban cambios reales, y yo las acepté
    porque pasaban.
- **Corrección:** el agente, con la regla de `AGENTS.md` de la Asignación 3: «Toda corrección empieza con una prueba
  que falla».
  - Prueba `9280313` (`tests/Core.Tests/HistorialAuditoria/SinCambioTests.cs`): falla en sus 3 casos (reactivar a un
    activo, desactivar a un desactivado, repetir el rol).
  - Corrección `541198b`: `ServicioUsuarios` sale antes de cambiar y de auditar si el dato ya está así. La respuesta
    sigue siendo `200`.
  - Revisé si la causa se repetía en otro lugar:
    - las solicitudes no pueden resolverse dos veces (`409` por su tabla de transiciones);
    - un documento eliminado ya no se encuentra (`404`);
    - forzar dos veces el restablecimiento sí es un cambio, porque envía un código nuevo e invalida el anterior.
  - En vivo, después de la corrección: las mismas dos peticiones responden `200` y el `total` del historial sigue
    en 11.
- **Qué cambio:**
  - En `AGENTS.md`, la regla «Un cambio que no cambia nada no se audita», con su prueba «sin cambio» para cada evento.
  - En los criterios, CA-AUD-04 lo dice.

### Error 2: dos comandos de verificación que me dio no funcionaron

- **Qué pasó:** para comprobar el trigger en SQL Server me dio este comando:

  ```
  docker compose exec db bash -c '... sqlcmd ... -Q "DELETE FROM RegistrosAuditoria WHERE Id = 1"'
  → Msg 102, Level 15: Incorrect syntax near 'DELETE'.
  ```

  PowerShell 5.1 quita las comillas dobles internas al pasarle el argumento a Docker, así que `sqlcmd` recibía la
  consulta partida. Además me pidió leer el código de recuperación en `docker compose logs enviador` después de un
  `docker compose up --build`, que recreó el contenedor del enviador y borró ese log.
- **Cómo lo detecté:** las salidas no eran las esperadas: un error de sintaxis en lugar del error del trigger, y
  ningún correo en el log.
- **Por qué pasó:** **instrucción incompleta**: no le dije que uso PowerShell 5.1 en Windows, y el agente no previó que
  reconstruir la imagen recrea los contenedores.
- **Corrección:** el agente cambió el comando para enviar la consulta por la entrada estándar
  (`"DELETE ..." | docker compose exec -T db bash -c '... sqlcmd ... -i /dev/stdin'`) y pidió un código de
  recuperación nuevo. Con eso salió lo esperado:

  ```
  Msg 51000, Level 16, State 1, Procedure TR_RegistrosAuditoria_SoloAgregar, Line 6
  El historial de auditoría no se modifica ni se borra.
  ```

  Ese mismo comando quedó en la sección «Auditoría» del README.
- **Qué cambio:** en `AGENTS.md` agregué que los comandos que me dé tienen que funcionar en PowerShell 5.1 de
  Windows y que reconstruir la imagen borra los logs. En el README quedó el comando que funciona.

## Paralelo: un registro de auditoría y un commit

Comparo el registro 2 del historial (un cambio de rol) con el commit `541198b` (la corrección del error 1, que también
toca los cambios de rol):

| Concepto | Registro de auditoría #2 | Commit `541198b` |
|---|---|---|
| **Autor** (quién) | `usuarioId: 1`, `usuario: admin@stockcore.com`: una cuenta de **mi aplicación**, validada por su sesión | `Author: Arisleidy`: nombre y correo de la configuración de git, que cada quien escribe a mano |
| **Mensaje** (qué) | `accion: Usuario.CambiarRol`: un nombre fijo de una lista cerrada, sin texto libre | `fix(RF-AUD-04): no auditar un cambio de rol o de estado que no cambia nada`: texto libre que también explica el porqué |
| **Fecha** (cuándo) | `2026-11-29T19:11:41.6831911Z`: una sola fecha, en UTC, tomada del servidor con `IReloj` | `2026-11-29 15:13:34 -0400`: fecha de autor y fecha de committer, con la zona horaria de mi computadora |
| **Identificador** | `id: 2`: un número consecutivo que asigna la base | `541198b4…`: un hash SHA-1 calculado del contenido, del autor, de la fecha y del commit padre |
| **Diff** (qué cambió) | `valorAnterior {"rol":"Administrador"}` → `valorNuevo {"rol":"Estandar"}`: solo los campos que cambiaron, de **un** dato | `ServicioUsuarios.cs: 9 insertions(+)`, con las líneas agregadas: cambios de texto en **archivos** |
| **Sobre qué** | `entidad: Usuario`, `entidadId: 3`: el dato exacto que cambió | Las rutas de los archivos tocados. No sabe de usuarios ni de solicitudes |

**Lo que guarda uno y el otro no:**

- **Solo el commit:**
  - **Su padre** (`Parent: 92803134…`). Cada commit apunta al anterior y el hash depende de ese padre, así que la
    historia forma una cadena: cambiar un commit viejo cambia todos los hashes siguientes.
  - **El porqué** del cambio, en el mensaje.
  - Una **foto completa** del proyecto en ese punto: se puede volver a ella con `git checkout`.
- **Solo el registro:**
  - **El dato de negocio** que cambió (`entidad` + `entidadId`) y su valor antes y después, en un formato que se
    puede filtrar por usuario, por entidad y por fechas desde la API.
  - Quién actuó, **comprobado por la aplicación** (su sesión). En git, el autor es lo que diga la configuración de
    quien hace el commit.
- **Inmutabilidad, al revés de lo que parece:** en git la historia **sí se puede reescribir** (`rebase`,
  `push --force`). En la Asignación 3 moví la etiqueta `asignacion-3` con `git tag -f`. Lo que git garantiza es que
  se **note**: los hashes cambian. El historial de auditoría no se puede reescribir desde la aplicación: no hay
  operación para hacerlo y la base lo rechaza con un trigger. Pero tampoco tiene una cadena de hashes, así que quien
  tenga acceso directo a SQL Server con permisos para quitar el trigger podría cambiarlo sin que se note. Para eso
  haría falta encadenar cada registro con el anterior, como hace git.

## Qué me llevo

- **Pedir los casos «sin cambio».** Mis criterios cubrían el cambio y el intento rechazado, pero no la operación que
  responde bien sin cambiar nada. En un historial que no se puede borrar, ese caso importa más que en cualquier otra
  pieza.
- **Decir el entorno.** Los comandos que me da el agente tienen que funcionar en PowerShell 5.1 en Windows. Si no se
  lo digo, asume bash.
- **La revisión en vivo sigue encontrando lo que las pruebas no**, como en la Asignación 3 con H-01. Esta vez lo hice
  antes de abrir los pull requests y no después.
