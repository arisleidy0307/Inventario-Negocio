using Inventario.Core.Auditoria;
using Inventario.Core.Comun;
using Inventario.Core.Dominio;
using Inventario.Core.Seguridad;
using Xunit;
using static Inventario.Core.Tests.HistorialAuditoria.EntornoAuditoria;

namespace Inventario.Core.Tests.HistorialAuditoria;

/// <summary>
/// Un evento auditado por prueba (RF-AUD-02 a 05, criterios CA-AUD-02 a 05 de docs/criterios-auditoria.md). Cada una
/// verifica los campos del registro (RF-AUD-01), incluidos el valor anterior y el nuevo.
/// </summary>
public sealed class EventosAuditadosTests : IDisposable
{
    private readonly EntornoAuditoria _e = new();

    public void Dispose() => _e.Dispose();

    [Trait("Requisito", "RF-AUD-02")]
    [Fact]
    public async Task AprobarSolicitud_RegistraQuienAproboCuandoYElEstadoAntesYDespues()
    {
        // Preparar
        var admin = await _e.UsuarioAsync("Admin", Rol.Administrador);
        var a = await _e.UsuarioAsync("Almacen", Rol.Estandar);
        var solicitud = await _e.Permisos.CrearSolicitudAsync(a.Id, Operaciones.ListarUsuarios, "Inventario mensual");
        _e.Reloj.UtcNow = Inicio.AddMinutes(10);

        // Actuar
        await _e.Permisos.AprobarAsync(solicitud.Id, admin.Id);

        // Verificar
        var r = Assert.Single(await _e.RegistrosAsync());
        VerificarCompleto(r);
        Assert.Equal(admin.Id, r.UsuarioId);
        Assert.Equal(AccionesAuditoria.AprobarSolicitud, r.Accion);
        Assert.Equal(EntidadesAuditadas.SolicitudPermiso, r.Entidad);
        Assert.Equal(solicitud.Id, r.EntidadId);
        Assert.Equal(Inicio.AddMinutes(10), r.Fecha);
        Assert.Equal("Pendiente", Campo(r.ValorAnterior, "estado"));
        Assert.Equal("Aplicada", Campo(r.ValorNuevo, "estado"));
        Assert.Equal(Operaciones.ListarUsuarios, Campo(r.ValorNuevo, "operacion"));
    }

    [Trait("Requisito", "RF-AUD-02")]
    [Fact]
    public async Task RechazarSolicitud_RegistraQuienRechazoYElMotivo()
    {
        // Preparar
        var admin = await _e.UsuarioAsync("Admin", Rol.Administrador);
        var a = await _e.UsuarioAsync("Almacen", Rol.Estandar);
        var solicitud = await _e.Permisos.CrearSolicitudAsync(a.Id, Operaciones.ListarUsuarios, null);

        // Actuar
        await _e.Permisos.RechazarAsync(solicitud.Id, admin.Id, "No corresponde a tu puesto");

        // Verificar
        var r = Assert.Single(await _e.RegistrosAsync());
        VerificarCompleto(r);
        Assert.Equal(admin.Id, r.UsuarioId);
        Assert.Equal(AccionesAuditoria.RechazarSolicitud, r.Accion);
        Assert.Equal(solicitud.Id, r.EntidadId);
        Assert.Equal("Pendiente", Campo(r.ValorAnterior, "estado"));
        Assert.Equal("Rechazada", Campo(r.ValorNuevo, "estado"));
        Assert.Equal("No corresponde a tu puesto", Campo(r.ValorNuevo, "motivo"));
    }

    [Trait("Requisito", "RF-AUD-02")]
    [Fact]
    public async Task ResolverSolicitud_IntentoRechazado_NoDejaRegistro()
    {
        // Preparar: una solicitud ya aprobada
        var admin = await _e.UsuarioAsync("Admin", Rol.Administrador);
        var a = await _e.UsuarioAsync("Almacen", Rol.Estandar);
        var solicitud = await _e.Permisos.CrearSolicitudAsync(a.Id, Operaciones.ListarUsuarios, null);
        await _e.Permisos.AprobarAsync(solicitud.Id, admin.Id);

        // Actuar: rechazarla ya no está en la tabla de transiciones
        var error = await Record.ExceptionAsync(() => _e.Permisos.RechazarAsync(solicitud.Id, admin.Id, "Tarde"));

        // Verificar: no cambió nada, así que no hay registro nuevo
        Assert.Equal(409, Assert.IsType<ExcepcionControlada>(error).CodigoEstado);
        Assert.Equal(AccionesAuditoria.AprobarSolicitud, Assert.Single(await _e.RegistrosAsync()).Accion);
    }

    [Trait("Requisito", "RF-AUD-03")]
    [Fact]
    public async Task SubirDocumento_RegistraElDocumentoNuevoConSuIdReal()
    {
        // Preparar
        var a = await _e.UsuarioAsync("Almacen", Rol.Estandar);
        using var contenido = new MemoryStream("Factura 001"u8.ToArray());

        // Actuar
        var documento = await _e.Documentos.SubirAsync(a.Id, "factura.pdf", "application/pdf", contenido.Length, contenido);

        // Verificar
        var r = Assert.Single(await _e.RegistrosAsync());
        VerificarCompleto(r);
        Assert.Equal(a.Id, r.UsuarioId);
        Assert.Equal(AccionesAuditoria.SubirDocumento, r.Accion);
        Assert.Equal(EntidadesAuditadas.Documento, r.Entidad);
        Assert.Equal(documento.Id, r.EntidadId);
        Assert.Equal("false", Campo(r.ValorAnterior, "existe"));
        Assert.Equal("true", Campo(r.ValorNuevo, "existe"));
        Assert.Equal("factura.pdf", Campo(r.ValorNuevo, "nombre"));
        Assert.Equal(contenido.Length.ToString(), Campo(r.ValorNuevo, "tamanoBytes"));
        Assert.Equal("false", Campo(r.ValorNuevo, "eliminado"));
    }

    [Trait("Requisito", "RF-AUD-03")]
    [Fact]
    public async Task EliminarDocumento_RegistraQueSeEliminoYQuienLoHizo()
    {
        // Preparar
        var admin = await _e.UsuarioAsync("Admin", Rol.Administrador);
        var a = await _e.UsuarioAsync("Almacen", Rol.Estandar);
        using var contenido = new MemoryStream("Factura 001"u8.ToArray());
        var documento = await _e.Documentos.SubirAsync(a.Id, "factura.pdf", "application/pdf", contenido.Length, contenido);

        // Actuar: lo elimina un Administrador
        await _e.Documentos.EliminarAsync(documento.Id, admin.Id, Rol.Administrador);

        // Verificar
        var r = (await _e.RegistrosAsync()).Last();
        VerificarCompleto(r);
        Assert.Equal(admin.Id, r.UsuarioId);
        Assert.Equal(AccionesAuditoria.EliminarDocumento, r.Accion);
        Assert.Equal(documento.Id, r.EntidadId);
        Assert.Equal("false", Campo(r.ValorAnterior, "eliminado"));
        Assert.Equal("true", Campo(r.ValorNuevo, "eliminado"));
    }

    [Trait("Requisito", "RF-AUD-04")]
    [Fact]
    public async Task CambiarRol_RegistraElRolAnteriorYElNuevo()
    {
        // Preparar
        var admin = await _e.UsuarioAsync("Admin", Rol.Administrador);
        var a = await _e.UsuarioAsync("Almacen", Rol.Estandar);

        // Actuar
        await _e.Usuarios.CambiarRolAsync(admin.Id, a.Id, "Administrador");

        // Verificar
        var r = Assert.Single(await _e.RegistrosAsync());
        VerificarCompleto(r);
        Assert.Equal(admin.Id, r.UsuarioId);
        Assert.Equal(AccionesAuditoria.CambiarRol, r.Accion);
        Assert.Equal(EntidadesAuditadas.Usuario, r.Entidad);
        Assert.Equal(a.Id, r.EntidadId);
        Assert.Equal("Estandar", Campo(r.ValorAnterior, "rol"));
        Assert.Equal("Administrador", Campo(r.ValorNuevo, "rol"));
    }

    [Trait("Requisito", "RF-AUD-04")]
    [Fact]
    public async Task DesactivarYReactivar_RegistranElEstadoAnteriorYElNuevo()
    {
        // Preparar
        var admin = await _e.UsuarioAsync("Admin", Rol.Administrador);
        var a = await _e.UsuarioAsync("Almacen", Rol.Estandar);

        // Actuar
        await _e.Usuarios.DesactivarAsync(admin.Id, a.Id);
        await _e.Usuarios.ReactivarAsync(admin.Id, a.Id);

        // Verificar
        var registros = await _e.RegistrosAsync();
        Assert.Equal(2, registros.Count);
        var (desactivar, reactivar) = (registros[0], registros[1]);
        VerificarCompleto(desactivar);
        VerificarCompleto(reactivar);
        Assert.Equal(AccionesAuditoria.Desactivar, desactivar.Accion);
        Assert.Equal((admin.Id, a.Id), (desactivar.UsuarioId, desactivar.EntidadId));
        Assert.Equal("Activo", Campo(desactivar.ValorAnterior, "estado"));
        Assert.Equal("Desactivado", Campo(desactivar.ValorNuevo, "estado"));
        Assert.Equal(AccionesAuditoria.Reactivar, reactivar.Accion);
        Assert.Equal((admin.Id, a.Id), (reactivar.UsuarioId, reactivar.EntidadId));
        Assert.Equal("Desactivado", Campo(reactivar.ValorAnterior, "estado"));
        Assert.Equal("Activo", Campo(reactivar.ValorNuevo, "estado"));
    }

    [Trait("Requisito", "RF-AUD-05")]
    [Fact]
    public async Task RestablecerContrasena_ConElCodigo_LoRegistraComoDelPropioUsuarioSinSecretos()
    {
        // Preparar
        var a = await _e.UsuarioAsync("Almacen", Rol.Estandar);
        await _e.Contrasenas.SolicitarRecuperacionAsync(a.Correo);
        var codigo = await _e.UltimoCodigoRecuperacionAsync(a.Correo);

        // Actuar
        await _e.Contrasenas.RestablecerAsync(codigo, "NuevaClave2026");

        // Verificar
        var r = Assert.Single(await _e.RegistrosAsync());
        VerificarCompleto(r);
        Assert.Equal(a.Id, r.UsuarioId);
        Assert.Equal(a.Id, r.EntidadId);
        Assert.Equal(AccionesAuditoria.RestablecerContrasena, r.Accion);
        Assert.Equal(IniciadoPor.PropioUsuario, Campo(r.ValorNuevo, "iniciadoPor"));
        Assert.Equal("Vigente", Campo(r.ValorAnterior, "contrasena"));
        Assert.Equal("Nueva", Campo(r.ValorNuevo, "contrasena"));
        var texto = r.ValorAnterior + r.ValorNuevo;
        Assert.DoesNotContain(codigo, texto);
        Assert.DoesNotContain("NuevaClave2026", texto);
        Assert.DoesNotContain("Clave1234", texto);
    }

    [Trait("Requisito", "RF-AUD-05")]
    [Fact]
    public async Task ForzarRestablecimiento_LoRegistraComoDelAdministradorSinSecretos()
    {
        // Preparar
        var admin = await _e.UsuarioAsync("Admin", Rol.Administrador);
        var a = await _e.UsuarioAsync("Almacen", Rol.Estandar);
        var hashAnterior = a.ContrasenaHash;

        // Actuar
        await _e.Contrasenas.ForzarRestablecimientoAsync(admin.Id, a.Id);

        // Verificar
        var r = Assert.Single(await _e.RegistrosAsync());
        VerificarCompleto(r);
        Assert.Equal(admin.Id, r.UsuarioId);
        Assert.Equal(a.Id, r.EntidadId);
        Assert.Equal(AccionesAuditoria.ForzarRestablecimiento, r.Accion);
        Assert.Equal(IniciadoPor.Administrador, Campo(r.ValorNuevo, "iniciadoPor"));
        Assert.Equal("Vigente", Campo(r.ValorAnterior, "contrasena"));
        Assert.Equal("Anulada por un Administrador", Campo(r.ValorNuevo, "contrasena"));
        var codigo = await _e.UltimoCodigoRecuperacionAsync(a.Correo);
        var texto = r.ValorAnterior + r.ValorNuevo;
        Assert.DoesNotContain(codigo, texto);
        Assert.DoesNotContain(hashAnterior, texto);
        Assert.DoesNotContain("restablecimiento-forzado", texto);
    }

    [Trait("Requisito", "RF-AUD-05")]
    [Fact]
    public async Task RestablecerTrasElForzado_ElUsuarioLoTerminaYQuedanLosDosRegistros()
    {
        // Preparar: el Administrador lo fuerza y el usuario usa el código del correo
        var admin = await _e.UsuarioAsync("Admin", Rol.Administrador);
        var a = await _e.UsuarioAsync("Almacen", Rol.Estandar);
        await _e.Contrasenas.ForzarRestablecimientoAsync(admin.Id, a.Id);
        var codigo = await _e.UltimoCodigoRecuperacionAsync(a.Correo);

        // Actuar
        await _e.Contrasenas.RestablecerAsync(codigo, "NuevaClave2026");

        // Verificar
        var registros = await _e.RegistrosAsync();
        Assert.Equal(new[] { (admin.Id, IniciadoPor.Administrador), (a.Id, IniciadoPor.PropioUsuario) },
            registros.Select(r => (r.UsuarioId, Campo(r.ValorNuevo, "iniciadoPor")!)));
        Assert.Equal("Anulada por un Administrador", Campo(registros[1].ValorAnterior, "contrasena"));
    }

    [Trait("Requisito", "RF-AUD-05")]
    [Fact]
    public async Task CambiarContrasena_ConSesion_LoRegistraComoDelPropioUsuarioSinSecretos()
    {
        // Preparar
        var a = await _e.UsuarioAsync("Almacen", Rol.Estandar, contrasena: "Clave1234");

        // Actuar
        await _e.Contrasenas.CambiarAsync(a.Id, "Clave1234", "OtraClave99");

        // Verificar
        var r = Assert.Single(await _e.RegistrosAsync());
        VerificarCompleto(r);
        Assert.Equal((a.Id, a.Id), (r.UsuarioId, r.EntidadId));
        Assert.Equal(AccionesAuditoria.CambiarContrasena, r.Accion);
        Assert.Equal(IniciadoPor.PropioUsuario, Campo(r.ValorNuevo, "iniciadoPor"));
        var texto = r.ValorAnterior + r.ValorNuevo;
        Assert.DoesNotContain("Clave1234", texto);
        Assert.DoesNotContain("OtraClave99", texto);
    }
}
