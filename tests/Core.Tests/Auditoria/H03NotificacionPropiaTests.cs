using Inventario.Core.Dominio;
using Inventario.Core.Seguridad;
using Inventario.Core.Tests.Practica5;
using Xunit;

namespace Inventario.Core.Tests.Auditoria;

/// <summary>
/// Hallazgo H-03 (Asignación 3): un Administrador que crea una solicitud de permiso recibía la notificación de
/// su propia solicitud. La regla «a nadie se le notifica su propia acción» solo se aplicó a las órdenes de compra.
/// </summary>
public sealed class H03NotificacionPropiaTests : IDisposable
{
    private readonly EntornoSqlite _e = new();

    public void Dispose() => _e.Dispose();

    [Trait("Hallazgo", "H-03")]
    [Fact]
    public async Task CrearSolicitud_ComoAdministrador_NoSeLeNotificaASiMismoYSiALosDemas_H03()
    {
        // Preparar
        var solicitante = await _e.UsuarioAsync("Supervisora", Rol.Administrador);
        var otroAdmin = await _e.UsuarioAsync("Gerente", Rol.Administrador);

        // Actuar
        await _e.Permisos.CrearSolicitudAsync(solicitante.Id, Operaciones.RecibirOrden, "Para pruebas");

        // Verificar
        Assert.Empty(await _e.NotificacionesDeAsync(solicitante.Id));
        Assert.Empty(await _e.CorreosParaAsync(solicitante.Correo));
        Assert.Single(await _e.NotificacionesDeAsync(otroAdmin.Id));
    }
}
