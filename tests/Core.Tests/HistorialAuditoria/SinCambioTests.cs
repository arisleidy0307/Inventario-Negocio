using Inventario.Core.Auditoria;
using Inventario.Core.Dominio;
using Xunit;

namespace Inventario.Core.Tests.HistorialAuditoria;

/// <summary>
/// Error del agente que encontré al revisar en vivo: reactivar a un usuario que ya estaba activo, o «cambiarle» el rol
/// por el mismo, respondía 200 y dejaba un registro con el valor anterior igual al nuevo. El historial dice que
/// alguien cambió algo que no cambió, y como no se puede borrar (RF-AUD-06), ese ruido queda para siempre.
/// Regla (CA-AUD-02 y CA-AUD-04): si no cambió nada, no hay registro.
/// </summary>
public sealed class SinCambioTests : IDisposable
{
    private readonly EntornoAuditoria _e = new();

    public void Dispose() => _e.Dispose();

    [Trait("Requisito", "RF-AUD-04")]
    [Fact]
    public async Task Reactivar_UsuarioQueYaEstabaActivo_NoDejaRegistro()
    {
        // Preparar
        var admin = await _e.UsuarioAsync("Admin", Rol.Administrador);
        var a = await _e.UsuarioAsync("Almacen", Rol.Estandar);

        // Actuar
        await _e.Usuarios.ReactivarAsync(admin.Id, a.Id);

        // Verificar
        Assert.Empty(await _e.RegistrosAsync());
    }

    [Trait("Requisito", "RF-AUD-04")]
    [Fact]
    public async Task Desactivar_UsuarioQueYaEstabaDesactivado_SoloQuedaElPrimerRegistro()
    {
        // Preparar
        var admin = await _e.UsuarioAsync("Admin", Rol.Administrador);
        var a = await _e.UsuarioAsync("Almacen", Rol.Estandar);
        await _e.Usuarios.DesactivarAsync(admin.Id, a.Id);

        // Actuar
        await _e.Usuarios.DesactivarAsync(admin.Id, a.Id);

        // Verificar
        Assert.Equal(AccionesAuditoria.Desactivar, Assert.Single(await _e.RegistrosAsync()).Accion);
    }

    [Trait("Requisito", "RF-AUD-04")]
    [Fact]
    public async Task CambiarRol_AlMismoRolQueYaTenia_NoDejaRegistro()
    {
        // Preparar
        var admin = await _e.UsuarioAsync("Admin", Rol.Administrador);
        var a = await _e.UsuarioAsync("Almacen", Rol.Estandar);

        // Actuar
        await _e.Usuarios.CambiarRolAsync(admin.Id, a.Id, "Estandar");

        // Verificar
        Assert.Empty(await _e.RegistrosAsync());
    }
}
