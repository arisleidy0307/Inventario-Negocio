# Criterios de aceptación: historial de auditoría (Pieza 6)

Escribí estos criterios **antes** de delegar la pieza al agente (ver `AGENTS.md`), igual que en la Práctica 5.
Con ellos acepto o rechazo lo que entregue. Esta vez incluí desde el principio los casos borde que salieron en la
auditoría de la Asignación 3: entradas inválidas, fechas extremas y peticiones simultáneas.

Convenciones para comprobarlos:

- La API corre con `docker compose up --build` en `http://localhost:5001`.
- «Admin» es un usuario con rol Administrador y «Estándar» uno con rol Estándar, cada uno con su token de
  `POST /api/auth/login`.
- Sin token válido, la consulta responde `401` (RD-06).

## Diseño acordado

**Un registro** tiene estos campos, **todos obligatorios** (RF-AUD-01):

| Campo | Qué guarda |
|---|---|
| `id` | Número del registro |
| `usuarioId` (y su correo en la consulta) | Quién actuó: el Administrador que aprobó, el dueño que subió el documento, el propio usuario que restableció su contraseña... |
| `accion` | Qué hizo, por ejemplo `SolicitudPermiso.Aprobar` |
| `entidad` | Qué tipo de dato cambió: `SolicitudPermiso`, `Documento` o `Usuario` |
| `entidadId` | El identificador de ese dato |
| `fecha` | Cuándo, en UTC con `IReloj`, como el resto del sistema (RD-11) |
| `valorAnterior` y `valorNuevo` | Un objeto JSON con los campos que cambiaron, antes y después. Si el dato no existía (un documento recién subido), el anterior lo dice: `{"existe":false}` |

**Las acciones auditadas:**

| Acción | Entidad | Requisito |
|---|---|---|
| `SolicitudPermiso.Aprobar`, `SolicitudPermiso.Rechazar` | `SolicitudPermiso` | RF-AUD-02 |
| `Documento.Subir`, `Documento.Eliminar` | `Documento` | RF-AUD-03 (RF-DOC-06) |
| `Usuario.CambiarRol`, `Usuario.Desactivar`, `Usuario.Reactivar` | `Usuario` | RF-AUD-04 |
| `Usuario.RestablecerContrasena` (con el código), `Usuario.ForzarRestablecimiento` (Administrador), `Usuario.CambiarContrasena` (con sesión) | `Usuario` | RF-AUD-05 |

**La consulta:** `GET /api/auditoria`, solo Administrador, con filtros opcionales y combinables:

| Filtro | Formato | Ejemplo |
|---|---|---|
| `usuarioId` | Número mayor que cero: quién actuó | `?usuarioId=1` |
| `entidad` | `SolicitudPermiso`, `Documento` o `Usuario` (sin distinguir mayúsculas) | `?entidad=Documento` |
| `desde`, `hasta` | `AAAA-MM-DD` en hora de República Dominicana, **ambas inclusivas**, como los reportes | `?desde=2026-12-01&hasta=2026-12-01` |

El resultado va del más nuevo al más viejo.

---

## 1. Eventos auditados

### CA-AUD-01: todo registro está completo (RF-AUD-01)

- **Dado** cualquier evento de la tabla de acciones,
- **cuando** se consulta su registro,
- **entonces** trae `usuarioId`, `accion`, `entidad`, `entidadId`, `fecha`, `valorAnterior` y `valorNuevo`, ninguno
  vacío ni nulo.
- La base no acepta un registro sin alguno de esos campos (columnas obligatorias).

### CA-AUD-02: resolver una solicitud (RF-AUD-02)

- **Dado** que el Estándar A tiene una solicitud `Pendiente` de `Usuarios.Listar`,
- **cuando** un Admin la aprueba,
- **entonces** hay un registro `SolicitudPermiso.Aprobar` con `usuarioId` del Admin, `entidadId` de la solicitud,
  `valorAnterior` con `"estado":"Pendiente"` y `valorNuevo` con `"estado":"Aplicada"`.
- Con un rechazo, el registro es `SolicitudPermiso.Rechazar` y `valorNuevo` trae `"estado":"Rechazada"` y el motivo.
- Un intento rechazado (`409` por una transición fuera de la tabla, `403` por resolver la propia) **no** deja
  registro: no cambió nada.

### CA-AUD-03: subir y eliminar un documento (RF-AUD-03)

- **Dado** que A sube un documento,
- **entonces** hay un registro `Documento.Subir` con `usuarioId` de A, `entidadId` del documento,
  `valorAnterior` `{"existe":false}` y `valorNuevo` con nombre, tipo, tamaño y `"eliminado":false`.
- **Cuando** lo elimina, hay un registro `Documento.Eliminar` con `"eliminado":false` antes y `"eliminado":true`
  después.

### CA-AUD-04: cambio de rol, desactivación y reactivación (RF-AUD-04)

- **Cuando** un Admin cambia el rol de A a Administrador, el registro `Usuario.CambiarRol` tiene
  `{"rol":"Estandar"}` antes y `{"rol":"Administrador"}` después.
- **Cuando** lo desactiva y lo reactiva, hay un registro `Usuario.Desactivar` (`"estado":"Activo"` →
  `"estado":"Desactivado"`) y otro `Usuario.Reactivar` (al revés).
- En los tres, `usuarioId` es el Admin y `entidadId` es A.
- **Agregado en la revisión (error del agente, ver `docs/bitacora-asignacion-4.md`):** si no cambia nada, no hay
  registro. Reactivar a un usuario que ya estaba activo, desactivar a uno ya desactivado o asignarle el rol que ya
  tenía responde `200` y el historial no crece. Un registro con el valor anterior igual al nuevo es ruido que, además,
  no se puede borrar.

### CA-AUD-05: restablecimiento de contraseña, sin secretos (RF-AUD-05)

- **Cuando** A restablece su contraseña con el código del correo, el registro `Usuario.RestablecerContrasena` tiene
  `usuarioId` = A y `"iniciadoPor":"PropioUsuario"`.
- **Cuando** un Admin fuerza el restablecimiento de A, el registro `Usuario.ForzarRestablecimiento` tiene
  `usuarioId` del Admin, `entidadId` = A y `"iniciadoPor":"Administrador"`.
- **Cuando** A cambia su contraseña con sesión, el registro `Usuario.CambiarContrasena` tiene
  `"iniciadoPor":"PropioUsuario"`.
- **Ningún** registro contiene la contraseña nueva ni la anterior, su hash, su sal ni el código de recuperación.
  Se comprueba buscando esos textos en `GET /api/auditoria`.

## 2. Inmutabilidad y consulta

### CA-AUD-06: el historial no se edita ni se borra (RF-AUD-06)

- No existe ningún endpoint `PUT`, `PATCH` ni `DELETE` sobre `/api/auditoria` (`405` sobre la ruta, `404` sobre
  `/api/auditoria/{id}`, que no existe), ni ninguna operación en `PoliticasAcceso` para editarlo o borrarlo.
- En el código, el historial solo se agrega y se consulta. Si algo intentara modificar o borrar un registro al
  guardar, la operación falla y no se guarda nada.

### CA-AUD-07: solo el Administrador consulta, con cada filtro (RF-AUD-07, RD-06, RD-07)

- Admin: `GET /api/auditoria` devuelve los registros. Con `?usuarioId=`, `?entidad=` y `?desde=&hasta=` los
  resultados cambian y son correctos; los filtros se combinan.
- Estándar: `403`, también construyendo la petición a mano. Sin token: `401`.
- `?desde=2026-12-01&hasta=2026-12-01` incluye todo ese día en hora de RD, también lo ocurrido a las 23:59.
- Filtros inválidos dan `400` con un mensaje claro: `usuarioId=abc` o `0`, `entidad=Producto`, `desde=01/12/2026`,
  `desde` posterior a `hasta`.
- `hasta=9999-12-31` y `desde=0001-01-01` responden `200`, no `500`.

## 3. Garantías

### CA-AUD-08: no hay cambio sin su registro (decisión de diseño)

- El registro se escribe en la **misma transacción** que el cambio: o se guardan los dos o ninguno.
- Si la operación falla al guardar (por ejemplo, un `409` por dos aprobaciones simultáneas, H-08), tampoco queda
  registro.

### CA-AUD-09: sobrevive a reiniciar (RD-09)

- Después de `docker compose down` (sin `-v`) y `docker compose up -d`, `GET /api/auditoria` devuelve los mismos
  registros.

### CA-AUD-10: el Core no depende del negocio (RD-03)

- El historial vive en el Core y no conoce el módulo de negocio. Recibe la entidad y el identificador como datos;
  el negocio podría auditar sus órdenes con la misma pieza sin que el Core lo referencie.

## 4. Lo que no debe romperse

- `dotnet test` pasa completo y los seis frentes de la revisión acumulada siguen funcionando.
- Las rutas y respuestas existentes no cambian.
