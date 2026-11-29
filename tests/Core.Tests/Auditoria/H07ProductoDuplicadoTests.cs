using Inventario.Core.Comun;
using Inventario.Core.Tests.Practica5;
using Inventario.Datos;
using Inventario.Negocio.Dominio;
using Inventario.Negocio.Servicios;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace Inventario.Core.Tests.Auditoria;

/// <summary>
/// Hallazgo H-07 (revisión después de la Asignación 3): la misma causa de H-05 en el módulo de negocio. Crear un
/// producto comprueba con un «if» que el código no exista, pero si dos peticiones con el mismo código llegan a la vez,
/// las dos pasan la comprobación, la base rechaza la segunda por su índice único y la API respondía 500 (RD-07).
/// </summary>
public sealed class H07ProductoDuplicadoTests : IDisposable
{
    private readonly EntornoSqlite _e = new();

    public void Dispose() => _e.Dispose();

    /// <summary>Repositorio real, pero que responde lo que vería la segunda petición: el código todavía no existe.</summary>
    private sealed class VistaSimultanea : IRepositorioNegocio
    {
        private readonly RepositorioNegocioEf _real;
        public VistaSimultanea(RepositorioNegocioEf real) => _real = real;

        public Task<bool> ExisteCodigoProductoAsync(string codigo) => Task.FromResult(false);
        public Task<Producto?> ObtenerProductoAsync(int id) => _real.ObtenerProductoAsync(id);
        public Task<IReadOnlyList<Producto>> ProductosAsync() => _real.ProductosAsync();
        public void AgregarProducto(Producto producto) => _real.AgregarProducto(producto);
        public Task<Proveedor?> ObtenerProveedorAsync(int id) => _real.ObtenerProveedorAsync(id);
        public Task<IReadOnlyList<Proveedor>> ProveedoresAsync() => _real.ProveedoresAsync();
        public void AgregarProveedor(Proveedor proveedor) => _real.AgregarProveedor(proveedor);
        public Task<OrdenCompra?> ObtenerOrdenAsync(int id) => _real.ObtenerOrdenAsync(id);
        public Task<IReadOnlyList<OrdenCompra>> OrdenesAsync(int? creadaPor) => _real.OrdenesAsync(creadaPor);
        public void AgregarOrden(OrdenCompra orden) => _real.AgregarOrden(orden);
        public Task<IReadOnlyList<MovimientoStock>> MovimientosDeProductoAsync(int productoId) =>
            _real.MovimientosDeProductoAsync(productoId);
        public void AgregarMovimiento(MovimientoStock movimiento) => _real.AgregarMovimiento(movimiento);
        public Task GuardarAsync() => _real.GuardarAsync();
    }

    /// <summary>Cada petición tiene su propio contexto, como en la API.</summary>
    private ServicioCatalogo Peticion() => new(new VistaSimultanea(new RepositorioNegocioEf(_e.NuevoContexto())));

    [Trait("Hallazgo", "H-07")]
    [Fact]
    public async Task CrearProducto_DosConElMismoCodigoAlMismoTiempo_LaSegundaSeRechazaConConflicto_H07()
    {
        // Preparar: la primera petición ya guardó el producto
        await Peticion().CrearProductoAsync("P-100", "Arroz 25 lb", 900m);

        // Actuar: la segunda ya pasó la comprobación y ahora guarda
        var segunda = await Record.ExceptionAsync(() => Peticion().CrearProductoAsync("P-100", "Arroz 50 lb", 1700m));

        // Verificar
        var error = Assert.IsType<ExcepcionControlada>(segunda);
        Assert.Equal(409, error.CodigoEstado);
        await using var db = _e.NuevoContexto();
        var producto = Assert.Single(await db.Productos.Where(p => p.Codigo == "P-100").ToListAsync());
        Assert.Equal("Arroz 25 lb", producto.Nombre);
    }
}
