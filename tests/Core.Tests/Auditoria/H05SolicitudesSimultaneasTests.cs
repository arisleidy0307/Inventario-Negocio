using Inventario.Core.Comun;
using Inventario.Core.Datos;
using Inventario.Core.Dominio;
using Inventario.Core.Notificaciones;
using Inventario.Core.Permisos;
using Inventario.Core.Seguridad;
using Inventario.Core.Servicios;
using Inventario.Core.Tests.Practica5;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace Inventario.Core.Tests.Auditoria;

/// <summary>
/// Hallazgo H-05 (Asignación 3): dos solicitudes iguales enviadas al mismo tiempo (un doble clic) pasaban las dos
/// la comprobación «ya tienes una pendiente», porque ninguna estaba guardada todavía. Quedaban dos solicitudes
/// Pendiente duplicadas y cada Administrador recibía dos avisos (RF-NOT-01, RF-GP-01).
/// </summary>
public sealed class H05SolicitudesSimultaneasTests : IDisposable
{
    private readonly EntornoSqlite _e = new();

    public void Dispose() => _e.Dispose();

    /// <summary>
    /// Repositorio real, pero que responde lo que vería una petición simultánea: cuando pregunta, la otra todavía
    /// no guardó su solicitud.
    /// </summary>
    private sealed class VistaSimultanea : IRepositorioPermisos
    {
        private readonly RepositorioPermisosEf _real;
        public VistaSimultanea(RepositorioPermisosEf real) => _real = real;

        public Task<bool> ExisteSolicitudPendienteAsync(int usuarioId, string operacion) => Task.FromResult(false);
        public Task<SolicitudPermiso?> ObtenerSolicitudAsync(int id) => _real.ObtenerSolicitudAsync(id);
        public Task<IReadOnlyList<SolicitudPermiso>> SolicitudesPendientesAsync() => _real.SolicitudesPendientesAsync();
        public Task<IReadOnlyList<SolicitudPermiso>> SolicitudesDeUsuarioAsync(int u) => _real.SolicitudesDeUsuarioAsync(u);
        public Task<bool> TienePermisoAsync(int u, string o) => _real.TienePermisoAsync(u, o);
        public Task<IReadOnlyList<string>> PermisosDeUsuarioAsync(int u) => _real.PermisosDeUsuarioAsync(u);
        public void AgregarSolicitud(SolicitudPermiso s) => _real.AgregarSolicitud(s);
        public void AgregarPermiso(PermisoUsuario p) => _real.AgregarPermiso(p);
        public Task GuardarAsync() => _real.GuardarAsync();
    }

    /// <summary>Cada petición tiene su propio contexto, como en la API.</summary>
    private ServicioPermisos Peticion()
    {
        var db = _e.NuevoContexto();
        var notificaciones = new ServicioNotificaciones(new RepositorioNotificacionesEf(db, new ColaCorreos(db, _e.Reloj)),
            _e.Reloj, new OpcionesCore());
        return new ServicioPermisos(new VistaSimultanea(new RepositorioPermisosEf(db)), _e.Reloj, notificaciones);
    }

    [Trait("Hallazgo", "H-05")]
    [Fact]
    public async Task DosSolicitudesIgualesAlMismoTiempo_SoloQuedaUnaYLaOtraSeRechazaConConflicto_H05()
    {
        // Preparar
        var admin = await _e.UsuarioAsync("Admin", Rol.Administrador);
        var a = await _e.UsuarioAsync("Almacen", Rol.Estandar);

        // Actuar: las dos peticiones ya pasaron la comprobación y ahora guardan
        await Peticion().CrearSolicitudAsync(a.Id, Operaciones.ListarUsuarios, "Doble clic");
        var segunda = await Record.ExceptionAsync(() => Peticion().CrearSolicitudAsync(a.Id, Operaciones.ListarUsuarios, "Doble clic"));

        // Verificar
        var error = Assert.IsType<ExcepcionControlada>(segunda);
        Assert.Equal(409, error.CodigoEstado);
        await using var db = _e.NuevoContexto();
        Assert.Equal(1, await db.SolicitudesPermiso.CountAsync(s => s.SolicitanteId == a.Id));
        Assert.Single(await _e.NotificacionesDeAsync(admin.Id));
    }

    [Trait("Hallazgo", "H-05")]
    [Fact]
    public async Task SolicitudYaResuelta_PermiteVolverAPedirLaMismaOperacion_H05()
    {
        // Preparar: la regla de unicidad solo aplica a las Pendiente
        var admin = await _e.UsuarioAsync("Admin", Rol.Administrador);
        var a = await _e.UsuarioAsync("Almacen", Rol.Estandar);
        var primera = await _e.Permisos.CrearSolicitudAsync(a.Id, Operaciones.ListarUsuarios, null);
        await _e.Permisos.RechazarAsync(primera.Id, admin.Id, "Falta justificación");

        // Actuar
        var otraVez = await Peticion().CrearSolicitudAsync(a.Id, Operaciones.ListarUsuarios, "Ahora con justificación");

        // Verificar
        Assert.Equal(EstadoSolicitudPermiso.Pendiente, otraVez.Estado);
    }
}
