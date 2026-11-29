using Inventario.Core.Comun;
using Inventario.Core.Datos;
using Inventario.Core.Dominio;
using Inventario.Core.Notificaciones;
using Inventario.Core.Permisos;
using Inventario.Core.Seguridad;
using Inventario.Core.Servicios;
using Inventario.Core.Tests.Practica5;
using Inventario.Datos;
using Inventario.Negocio.Dominio;
using Inventario.Negocio.Servicios;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace Inventario.Core.Tests.Auditoria;

/// <summary>
/// Hallazgo H-08 (revisión después de la Asignación 3): las máquinas de estados validan la transición con el estado
/// que cada petición LEYÓ, no con el que hay en la base al guardar. Si dos peticiones leen el mismo estado al mismo
/// tiempo, las dos pasan la validación: una orden se recibía dos veces, una solicitud aprobada quedaba también
/// rechazada (con el permiso ya otorgado), y dos recepciones de órdenes distintas perdían stock.
/// Cada prueba deja que la segunda petición lea los datos ANTES de que la primera guarde, como pasa con dos
/// peticiones simultáneas.
/// </summary>
public sealed class H08TransicionesSimultaneasTests : IDisposable
{
    private readonly EntornoSqlite _e = new();

    public void Dispose() => _e.Dispose();

    /// <summary>Una petición con su propio contexto, como en la API.</summary>
    private sealed class Peticion
    {
        public AppDbContext Db { get; }
        public ServicioPermisos Permisos { get; }
        public ServicioOrdenesCompra Ordenes { get; }

        public Peticion(EntornoSqlite e)
        {
            Db = e.NuevoContexto();
            var notificaciones = new ServicioNotificaciones(
                new RepositorioNotificacionesEf(Db, new ColaCorreos(Db, e.Reloj)), e.Reloj, new OpcionesCore());
            Permisos = new ServicioPermisos(new RepositorioPermisosEf(Db), e.Reloj, notificaciones);
            Ordenes = new ServicioOrdenesCompra(new RepositorioNegocioEf(Db), Permisos, e.Reloj, notificaciones);
        }

        /// <summary>Lee la orden (con sus productos) como lo hace el servicio, antes de que la otra petición guarde.</summary>
        public Task LeerOrdenAsync(int id) =>
            Db.OrdenesCompra.Include(o => o.Detalles).ThenInclude(d => d.Producto).FirstAsync(o => o.Id == id);

        public Task LeerSolicitudAsync(int id) =>
            Db.SolicitudesPermiso.Include(s => s.Solicitante).FirstAsync(s => s.Id == id);
    }

    [Trait("Hallazgo", "H-08")]
    [Fact]
    public async Task RecibirOrden_DosVecesAlMismoTiempo_LaSegundaSeRechazaYElStockSeSumaUnaVez_H08()
    {
        // Preparar: una orden emitida de 5 unidades
        var admin = await _e.UsuarioAsync("Admin", Rol.Administrador);
        var (proveedor, producto) = await _e.CatalogoAsync();
        var orden = await _e.OrdenAsync(admin.Id, admin.Id, proveedor.Id, producto.Id, 5, 900m, recibir: false);
        var segunda = new Peticion(_e);
        await segunda.LeerOrdenAsync(orden.Id);

        // Actuar
        await new Peticion(_e).Ordenes.RecibirAsync(orden.Id, admin.Id, Rol.Administrador);
        var error = await Record.ExceptionAsync(() => segunda.Ordenes.RecibirAsync(orden.Id, admin.Id, Rol.Administrador));

        // Verificar
        Assert.Equal(409, Assert.IsType<ExcepcionControlada>(error).CodigoEstado);
        await using var db = _e.NuevoContexto();
        Assert.Equal(5, (await db.Productos.SingleAsync(p => p.Id == producto.Id)).Stock);
        Assert.Equal(1, await db.MovimientosStock.CountAsync(m => m.OrdenCompraId == orden.Id));
    }

    [Trait("Hallazgo", "H-08")]
    [Fact]
    public async Task RecibirOrdenesDistintas_ConElMismoProductoAlMismoTiempo_NoSePierdeStock_H08()
    {
        // Preparar: dos órdenes emitidas del mismo producto (5 y 3 unidades)
        var admin = await _e.UsuarioAsync("Admin", Rol.Administrador);
        var (proveedor, producto) = await _e.CatalogoAsync();
        var orden1 = await _e.OrdenAsync(admin.Id, admin.Id, proveedor.Id, producto.Id, 5, 900m, recibir: false);
        var orden2 = await _e.OrdenAsync(admin.Id, admin.Id, proveedor.Id, producto.Id, 3, 900m, recibir: false);
        var segunda = new Peticion(_e);
        await segunda.LeerOrdenAsync(orden2.Id);

        // Actuar: la segunda calcula el stock con el valor que leyó antes de la primera recepción
        await new Peticion(_e).Ordenes.RecibirAsync(orden1.Id, admin.Id, Rol.Administrador);
        var error = await Record.ExceptionAsync(() => segunda.Ordenes.RecibirAsync(orden2.Id, admin.Id, Rol.Administrador));
        await new Peticion(_e).Ordenes.RecibirAsync(orden2.Id, admin.Id, Rol.Administrador); // reintento

        // Verificar: se rechaza en vez de pisar el stock, y al reintentar cuentan las dos
        Assert.Equal(409, Assert.IsType<ExcepcionControlada>(error).CodigoEstado);
        await using var db = _e.NuevoContexto();
        Assert.Equal(8, (await db.Productos.SingleAsync(p => p.Id == producto.Id)).Stock);
    }

    [Trait("Hallazgo", "H-08")]
    [Fact]
    public async Task AprobarYRechazar_AlMismoTiempo_ElRechazoSeRechazaYLaSolicitudQuedaAplicada_H08()
    {
        // Preparar
        var admin1 = await _e.UsuarioAsync("Admin1", Rol.Administrador);
        var admin2 = await _e.UsuarioAsync("Admin2", Rol.Administrador);
        var a = await _e.UsuarioAsync("Almacen", Rol.Estandar);
        var solicitud = await _e.Permisos.CrearSolicitudAsync(a.Id, Operaciones.ListarUsuarios, "Inventario mensual");
        var segunda = new Peticion(_e);
        await segunda.LeerSolicitudAsync(solicitud.Id);

        // Actuar
        await new Peticion(_e).Permisos.AprobarAsync(solicitud.Id, admin1.Id);
        var error = await Record.ExceptionAsync(() => segunda.Permisos.RechazarAsync(solicitud.Id, admin2.Id, "No corresponde"));

        // Verificar
        Assert.Equal(409, Assert.IsType<ExcepcionControlada>(error).CodigoEstado);
        await using var db = _e.NuevoContexto();
        Assert.Equal(EstadoSolicitudPermiso.Aplicada, (await db.SolicitudesPermiso.SingleAsync(s => s.Id == solicitud.Id)).Estado);
        Assert.True(await db.PermisosUsuario.AnyAsync(p => p.UsuarioId == a.Id && p.Operacion == Operaciones.ListarUsuarios));
    }

    [Trait("Hallazgo", "H-08")]
    [Fact]
    public async Task AprobarDosVeces_AlMismoTiempo_LaSegundaSeRechazaYSoloSeAvisaUnaVez_H08()
    {
        // Preparar
        var admin1 = await _e.UsuarioAsync("Admin1", Rol.Administrador);
        var admin2 = await _e.UsuarioAsync("Admin2", Rol.Administrador);
        var a = await _e.UsuarioAsync("Almacen", Rol.Estandar);
        var solicitud = await _e.Permisos.CrearSolicitudAsync(a.Id, Operaciones.ListarUsuarios, "Inventario mensual");
        var segunda = new Peticion(_e);
        await segunda.LeerSolicitudAsync(solicitud.Id);

        // Actuar
        await new Peticion(_e).Permisos.AprobarAsync(solicitud.Id, admin1.Id);
        var error = await Record.ExceptionAsync(() => segunda.Permisos.AprobarAsync(solicitud.Id, admin2.Id));

        // Verificar
        Assert.Equal(409, Assert.IsType<ExcepcionControlada>(error).CodigoEstado);
        var avisos = await _e.NotificacionesDeAsync(a.Id);
        Assert.Single(avisos, n => n.Tipo == TipoNotificacion.SolicitudAprobada);
        await using var db = _e.NuevoContexto();
        Assert.Equal(admin1.Id, (await db.SolicitudesPermiso.SingleAsync(s => s.Id == solicitud.Id)).AprobadaPorId);
    }
}
