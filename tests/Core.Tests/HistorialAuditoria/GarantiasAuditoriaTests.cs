using Inventario.Core.Auditoria;
using Inventario.Core.Comun;
using Inventario.Core.Datos;
using Inventario.Core.Documentos;
using Inventario.Core.Dominio;
using Inventario.Core.Permisos;
using Inventario.Core.Seguridad;
using Inventario.Core.Servicios;
using Inventario.Datos;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace Inventario.Core.Tests.HistorialAuditoria;

/// <summary>
/// Decisiones de diseño de la Pieza 6 (CA-AUD-08 de docs/criterios-auditoria.md): el registro se guarda en la misma
/// transacción que el cambio, y la API lo arma siempre con el historial conectado.
/// </summary>
public sealed class GarantiasAuditoriaTests : IDisposable
{
    private readonly EntornoAuditoria _e = new();

    public void Dispose() => _e.Dispose();

    [Trait("Requisito", "RF-AUD-01")]
    [Fact]
    public async Task GuardarCambio_SiElRegistroNoSePuedeGuardar_TampocoSeGuardaElCambio()
    {
        // Preparar: un cambio de rol cuyo registro falla en la base (quien actuó no existe)
        var a = await _e.UsuarioAsync("Almacen", Rol.Estandar);
        await using var db = _e.NuevoContexto();
        var usuario = await db.Usuarios.SingleAsync(u => u.Id == a.Id);
        usuario.Rol = Rol.Administrador;
        new AuditoriaEf(db, _e.Reloj).Registrar(9999, AccionesAuditoria.CambiarRol, EntidadesAuditadas.Usuario, a.Id,
            new { rol = "Estandar" }, new { rol = "Administrador" });

        // Actuar
        var error = await Record.ExceptionAsync(() => db.SaveChangesAsync());

        // Verificar: ni el cambio ni el registro
        Assert.IsType<DbUpdateException>(error);
        await using var otro = _e.NuevoContexto();
        Assert.Equal(Rol.Estandar, (await otro.Usuarios.SingleAsync(u => u.Id == a.Id)).Rol);
        Assert.Empty(await _e.RegistrosAsync());
    }

    [Trait("Requisito", "RF-AUD-02")]
    [Fact]
    public async Task AprobarDosVecesAlMismoTiempo_SoloQuedaElRegistroDeLaQueSeGuardo()
    {
        // Preparar: la segunda petición lee la solicitud antes de que la primera guarde (como en H-08)
        var admin1 = await _e.UsuarioAsync("Admin1", Rol.Administrador);
        var admin2 = await _e.UsuarioAsync("Admin2", Rol.Administrador);
        var a = await _e.UsuarioAsync("Almacen", Rol.Estandar);
        var solicitud = await _e.Permisos.CrearSolicitudAsync(a.Id, Operaciones.ListarUsuarios, null);
        await using var db1 = _e.NuevoContexto();
        await using var db2 = _e.NuevoContexto();
        var primera = new ServicioPermisos(new RepositorioPermisosEf(db1), _e.Reloj, auditoria: new AuditoriaEf(db1, _e.Reloj));
        var segunda = new ServicioPermisos(new RepositorioPermisosEf(db2), _e.Reloj, auditoria: new AuditoriaEf(db2, _e.Reloj));
        await db2.SolicitudesPermiso.Include(s => s.Solicitante).FirstAsync(s => s.Id == solicitud.Id);

        // Actuar
        await primera.AprobarAsync(solicitud.Id, admin1.Id);
        var error = await Record.ExceptionAsync(() => segunda.AprobarAsync(solicitud.Id, admin2.Id));

        // Verificar
        Assert.Equal(409, Assert.IsType<ExcepcionControlada>(error).CodigoEstado);
        Assert.Equal(admin1.Id, Assert.Single(await _e.RegistrosAsync()).UsuarioId);
    }

    [Trait("Requisito", "RF-AUD-02")]
    [Fact]
    public async Task ServiciosDeLaApi_SeArmanConElHistorialConectado()
    {
        // Preparar: el mismo registro de servicios que usa la API (AgregarCore), sobre la base de la prueba
        var servicios = new ServiceCollection();
        servicios.AddScoped(_ => _e.NuevoContexto());
        servicios.AddScoped<CoreDbContext>(sp => sp.GetRequiredService<AppDbContext>());
        servicios.AddSingleton<IReloj>(_e.Reloj);
        servicios.AgregarCore(new OpcionesCore
        {
            DocumentosRuta = Path.Combine(Path.GetTempPath(), "stockcore-auditoria-" + Guid.NewGuid().ToString("N"))
        });
        await using var proveedor = servicios.BuildServiceProvider();
        var admin = await _e.UsuarioAsync("Admin", Rol.Administrador);
        var a = await _e.UsuarioAsync("Almacen", Rol.Estandar);
        var solicitud = await _e.Permisos.CrearSolicitudAsync(a.Id, Operaciones.ListarUsuarios, null);

        // Actuar: aprobar y subir un documento con los servicios tal como los arma la API
        using (var alcance = proveedor.CreateScope())
            await alcance.ServiceProvider.GetRequiredService<ServicioPermisos>().AprobarAsync(solicitud.Id, admin.Id);
        using (var alcance = proveedor.CreateScope())
        {
            using var contenido = new MemoryStream("hola"u8.ToArray());
            await alcance.ServiceProvider.GetRequiredService<ServicioDocumentos>()
                .SubirAsync(a.Id, "nota.txt", "text/plain", contenido.Length, contenido);
        }

        // Verificar
        Assert.Equal(new[] { AccionesAuditoria.AprobarSolicitud, AccionesAuditoria.SubirDocumento },
            (await _e.RegistrosAsync()).Select(r => r.Accion));
    }
}
