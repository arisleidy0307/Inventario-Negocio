# Guion de la demo final

Recorrido de unos 15 minutos desde la interfaz web, con datos que preparo en el momento. Cada paso dice qué hago,
qué se debe ver y qué requisito demuestra. Los comandos son para PowerShell en Windows.

**Antes de empezar:**

- Dos ventanas del navegador: una normal para el **Administrador** y una de incógnito para el **Estándar** (cada una
  guarda su propia sesión).
- Una terminal de PowerShell en la carpeta del proyecto.
- Correos `@stockcore.test` para los usuarios nuevos; los correos salen en el log del enviador (`CORREO_MODO=consola`).
- Si el puerto 8080 está ocupado en la computadora, pongo `WEB_PUERTO=8081` en `.env` y uso ese puerto.

## 1. Levantar el sistema (1 min)

```powershell
Copy-Item .env.example .env        # solo si no existe
docker compose up --build -d
docker compose ps
```

- **Se ve:** cuatro servicios, `db`, `api`, `enviador` y `web`. La interfaz en http://localhost:8080 y Swagger en
  http://localhost:5001/swagger.
- **Demuestra:** todo integrado con un solo comando; credenciales en `.env` (RD-10).

## 2. Registro, activación e inicio de sesión (2 min)

1. En la ventana de incógnito, «Crear cuenta» con `demo@stockcore.test` y una contraseña como `Demo1234`. Antes,
   intento `abcdefgh`: aparece el mensaje de la política de contraseña.
2. «Cuenta creada. Revisa tu correo para activarla…». Intento iniciar sesión: «La cuenta no está activa…» (403).
3. Busco el enlace en el log del enviador y lo abro en el navegador: «Cuenta activada».

   ```powershell
   docker compose logs enviador | Select-String -Pattern "demo@stockcore.test" -Context 0,12
   ```

4. Inicio sesión: «Hola, …», el menú sin el grupo «Administración» y la insignia «Estándar».

- **Demuestra:** RF-CA-01, 14, 15, 16, 03; el correo sale por la cola (RF-NOT-08, 09).

## 3. Un Estándar intentando una operación de Administrador (1 min)

1. El Estándar no ve «Usuarios», «Auditoría» ni «Nuevo producto». Escribo a mano `http://localhost:8080/auditoria`:
   «No tienes acceso a esta sección».
2. La misma operación forzada contra la API, con su credencial:

   ```powershell
   $base = "http://localhost:5001"
   $est = (Invoke-RestMethod -Method Post "$base/api/auth/login" -ContentType "application/json" -Body '{"correo":"demo@stockcore.test","contrasena":"Demo1234"}').token
   try { Invoke-RestMethod "$base/api/auditoria" -Headers @{ Authorization = "Bearer $est" } } catch { $_.Exception.Response.StatusCode.value__; $_.ErrorDetails.Message }
   ```

- **Se ve:** `403` y «No tienes permiso para realizar esta operación.».
- **Demuestra:** ocultar la opción no basta; el servidor la rechaza igual (RD-06, RF-CA-06).

## 4. Recuperación de contraseña (1 min)

1. Cierro la sesión del Estándar. «¿La olvidaste?» con su correo y con uno que no existe: el mismo mensaje.
2. Copio el código del log del enviador, «Ya tengo un código», y defino `Demo5678`. Vuelve al inicio de sesión con
   «Contraseña actualizada…». La vieja ya no sirve; la nueva sí. El mismo código otra vez da el `400` de la API.

- **Demuestra:** RF-CA-09, 10, 11, 12.

## 5. Gestión de permisos (2 min)

1. El Estándar, en «Mis solicitudes de permiso», pide «Recibir órdenes de compra» con una justificación. Pedirlo otra
   vez: «Ya tienes una solicitud pendiente…» (409).
2. El Administrador ve el número de la campana subir. En «Solicitudes pendientes» la aprueba.
3. El Estándar recibe la notificación «fue aprobada». En «Mis solicitudes de permiso» la ve Aplicada (al entrar ahí se
   vuelven a leer sus permisos) y en «Perfil» aparece «Recibir órdenes de compra».
4. El Estándar pide «Listar usuarios» y el Administrador la **rechaza**: sin motivo no se envía; con motivo, el
   Estándar recibe la notificación con el motivo.
5. Transición fuera de la tabla: aprobar la ya rechazada desde PowerShell con la credencial del Administrador da `409`
   («Transición no permitida…»).

- **Demuestra:** RF-GP-01 a 07, RF-NOT-01 y 02.

## 6. Negocio: la orden de compra completa (3 min)

1. Administrador: «Nuevo producto» `DEMO-01`, «Arroz 25 lb», 950. Sin precio no se guarda; con el mismo código: 409.
2. Administrador: «Nuevo proveedor» «Distribuidora Demo».
3. Estándar: «Nueva orden» con ese proveedor (nace en Borrador), «Agregar producto» 5 unidades.
4. **Transición prohibida (Borrador → Recibida):** la interfaz no la ofrece; forzada desde PowerShell con la credencial
   del Administrador:

   ```powershell
   $adm = (Invoke-RestMethod -Method Post "$base/api/auth/login" -ContentType "application/json" -Body '{"correo":"admin@stockcore.com","contrasena":"Admin1234"}').token
   try { Invoke-RestMethod -Method Post "$base/api/ordenes-compra/<id>/recibir" -Headers @{ Authorization = "Bearer $adm" } } catch { $_.Exception.Response.StatusCode.value__; $_.ErrorDetails.Message }
   ```

   `409` y la orden sigue en Borrador.
5. «Cotizar» en USD: la tasa y el total convertido. Con la clave de ejemplo del `.env.example`, aparece el aviso ámbar
   del `503` y el resto sigue funcionando.
6. Administrador: «Emitir orden». El Estándar recibe la notificación «fue emitida».
7. Estándar (ya tiene el permiso del paso 5; si la orden no muestra el botón, paso antes por «Mis solicitudes de
   permiso» o vuelvo a iniciar sesión): «Recibir mercancía» → «Se sumarán 5 unidades al stock». En «Productos»
   el stock sube a 5 y «Ver movimientos» muestra la entrada con el enlace a la orden.

- **Demuestra:** RF-NEG-01 a 09, la integración negocio–permisos y RF-NOT-03.

## 7. Documentos y persistencia (2 min)

1. Estándar, «Documentos»: subir un archivo, descargarlo y eliminarlo. Subir otro y dejarlo.
2. Un archivo vacío: «El archivo está vacío.».
3. Persistencia:

   ```powershell
   docker compose down
   docker compose up -d
   ```

   (sin `-v`). El documento sigue en la lista, se descarga igual y los usuarios inician sesión con su contraseña.

- **Demuestra:** RF-DOC-01 a 05, RD-09.

## 8. Notificaciones por los dos canales (1 min)

1. En la bandeja del Estándar, «Marcar como leída»: baja el número de la campana.
2. Los mismos avisos salieron por correo: `docker compose logs enviador`.
3. En «Perfil», apago «Recibir también por correo». El Estándar arma otra orden con un producto y el Administrador la emite: el aviso llega a la bandeja,
   pero no aparece un correo nuevo para él en «Cola de correos».

- **Demuestra:** RF-NOT-04 a 07.

## 9. Cola de correos con un fallo (opcional, 1 min)

En `.env`: `CORREO_MODO=smtp` y `SMTP_HOST=smtp.invalido.local`; `docker compose up -d enviador`. Registro otro usuario
y en unos 30 s el correo queda `Fallido` con 3 intentos en «Cola de correos» (filtro Fallido). Después devuelvo
`CORREO_MODO=consola` y `docker compose up -d enviador`.

- **Demuestra:** RF-NOT-10, 11.

## 10. Reportes con dos rangos (1 min)

1. «Reportes» sin fechas: las solicitudes por mes y estado, y las compras por proveedor con la orden del paso 6.
2. Con desde y hasta en el día de hoy: los mismos datos. Con 2025-01-01 a 2025-12-31: vacíos. Con «desde» posterior a
   «hasta»: el `400`.
3. El Estándar ve «Solo tus datos (usuario Estándar)»; el Administrador, todos.

- **Demuestra:** RF-REP-01 a 05.

## 11. Auditoría (1 min)

1. Administrador, «Auditoría»: los registros de la aprobación, el rechazo, la subida y la eliminación del documento,
   y el cambio de contraseña. «Ver cambio» muestra el antes y el después campo por campo.
2. Filtro por quién actuó (el Estándar), por entidad (Documento) y por el día de hoy.
3. No hay ningún botón para editar ni borrar. El Estándar recibe `403` (paso 3).

- **Demuestra:** RF-AUD-01 a 07.

## 12. Las pruebas (1 min)

```powershell
dotnet test
cd web; npm test -- --run
```

- **Se ve:** `total: 254; failed: 0` en la API y `17 passed` en la interfaz, sin levantar nada (RD-12).
- En GitHub Actions, los trabajos `pruebas` y `web` en verde.
