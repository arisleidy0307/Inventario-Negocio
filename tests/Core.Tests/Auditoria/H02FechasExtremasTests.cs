using Inventario.Core.Dominio;
using Inventario.Core.Reportes;
using Inventario.Core.Seguridad;
using Inventario.Core.Tests.Practica5;
using Xunit;

namespace Inventario.Core.Tests.Auditoria;

/// <summary>
/// Hallazgo H-02 (Asignación 3): con hasta=9999-12-31 los dos reportes respondían 500, porque el fin exclusivo del
/// rango se calculaba sumando un día a la fecha máxima posible (RF-REP-05, RD-07). La causa está en RangoFechas,
/// que comparten los dos reportes.
/// </summary>
public sealed class H02FechasExtremasTests : IDisposable
{
    private readonly EntornoSqlite _e = new();

    public void Dispose() => _e.Dispose();

    [Trait("Hallazgo", "H-02")]
    [Fact]
    public async Task ReporteSolicitudes_HastaElUltimoDiaPosible_IncluyeTodoSinError_H02()
    {
        // Preparar
        var admin = await _e.UsuarioAsync("Admin", Rol.Administrador);
        var a = await _e.UsuarioAsync("Almacen", Rol.Estandar);
        await _e.Permisos.CrearSolicitudAsync(a.Id, Operaciones.RecibirOrden, null);

        // Actuar
        var r = await _e.ReportesCore.SolicitudesPermisoAsync(admin.Id, Rol.Administrador,
            RangoFechas.Crear("0001-01-01", "9999-12-31"));

        // Verificar
        Assert.Equal(1, r.Total);
    }

    [Trait("Hallazgo", "H-02")]
    [Fact]
    public async Task ReporteCompras_HastaElUltimoDiaPosible_IncluyeTodoSinError_H02()
    {
        // Preparar
        var admin = await _e.UsuarioAsync("Admin", Rol.Administrador);
        var (prov, prod) = await _e.CatalogoAsync();
        await _e.OrdenAsync(admin.Id, admin.Id, prov.Id, prod.Id, 5, 850m, recibir: true);

        // Actuar
        var r = await _e.ReportesNegocio.ComprasPorProveedorAsync(admin.Id, Rol.Administrador,
            RangoFechas.Crear(null, "9999-12-31"));

        // Verificar
        Assert.Equal(4250m, r.MontoTotal);
    }
}
