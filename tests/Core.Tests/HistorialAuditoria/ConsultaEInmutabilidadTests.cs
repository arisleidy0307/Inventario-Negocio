using System.Reflection;
using System.Security.Claims;
using Inventario.Api.Controllers;
using Inventario.Api.Infraestructura;
using Inventario.Core.Auditoria;
using Inventario.Core.Comun;
using Inventario.Core.Datos;
using Inventario.Core.Dominio;
using Inventario.Core.Seguridad;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Abstractions;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.AspNetCore.Mvc.Routing;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace Inventario.Core.Tests.HistorialAuditoria;

/// <summary>Quién consulta el historial y con qué filtros (RF-AUD-07), y que nadie lo edite ni lo borre (RF-AUD-06).</summary>
public sealed class ConsultaEInmutabilidadTests : IDisposable
{
    private readonly EntornoAuditoria _e = new();

    public void Dispose() => _e.Dispose();

    /// <summary>Ejecuta el mismo filtro [RequiereOperacion] que tiene el endpoint de consulta, con el usuario dado.</summary>
    private static IActionResult? AutorizarConsulta(Rol? rol)
    {
        var filtro = typeof(AuditoriaController).GetMethod(nameof(AuditoriaController.Consultar))!
            .GetCustomAttribute<RequiereOperacionAttribute>()!;
        var claims = rol is null ? new List<Claim>() : new List<Claim> { new(ClaimTypes.Role, rol.ToString()!) };
        var http = new DefaultHttpContext
        {
            User = new ClaimsPrincipal(new ClaimsIdentity(claims, rol is null ? null : AutenticacionSesion.Esquema))
        };
        var contexto = new AuthorizationFilterContext(
            new ActionContext(http, new RouteData(), new ActionDescriptor()), new List<IFilterMetadata>());

        filtro.OnAuthorization(contexto);
        return contexto.Result;
    }

    [Trait("Requisito", "RF-AUD-07")]
    [Fact]
    public void ConsultarHistorial_UsuarioEstandar_SeRechazaConError403()
    {
        // Preparar: un Estándar con sesión, construyendo la petición a mano (RD-06)

        // Actuar
        var resultado = AutorizarConsulta(Rol.Estandar);

        // Verificar
        Assert.IsType<ForbidResult>(resultado);
        Assert.False(PoliticasAcceso.EsOtorgable(Operaciones.ConsultarAuditoria));
    }

    [Trait("Requisito", "RF-AUD-07")]
    [Fact]
    public void ConsultarHistorial_SinSesion_SeRechazaConError401_YElAdministradorPasa()
    {
        // Preparar

        // Actuar
        var sinSesion = AutorizarConsulta(null);
        var administrador = AutorizarConsulta(Rol.Administrador);

        // Verificar
        Assert.IsType<ChallengeResult>(sinSesion);
        Assert.Null(administrador);
    }

    [Trait("Requisito", "RF-AUD-06")]
    [Fact]
    public void Historial_NingunaOperacionExpuestaLoModificaOBorra()
    {
        // Preparar: todos los endpoints de la API y todas las operaciones declaradas
        var acciones = typeof(AuditoriaController).Assembly.GetTypes()
            .Where(t => typeof(ControllerBase).IsAssignableFrom(t))
            .SelectMany(t => t.GetMethods(BindingFlags.Public | BindingFlags.Instance | BindingFlags.DeclaredOnly)
                .Select(m => (Ruta: t.GetCustomAttribute<RouteAttribute>()?.Template ?? "", Metodo: m)))
            .ToList();

        // Actuar
        var sobreElHistorial = acciones.Where(a => a.Ruta.Contains("auditoria")).ToList();
        var verbos = sobreElHistorial.SelectMany(a => a.Metodo.GetCustomAttributes<HttpMethodAttribute>())
            .SelectMany(h => h.HttpMethods).Distinct().ToList();
        var operaciones = PoliticasAcceso.PorOperacion.Keys.Where(k => k.StartsWith("Auditoria.")).ToList();

        // Verificar: solo GET, y la única operación es consultar
        Assert.NotEmpty(sobreElHistorial);
        Assert.Equal(new[] { "GET" }, verbos);
        Assert.Equal(new[] { Operaciones.ConsultarAuditoria }, operaciones);
        Assert.All(typeof(RegistroAuditoria).GetProperties(), p => Assert.False(p.SetMethod?.IsPublic ?? false,
            $"{p.Name} no debería poder cambiarse desde fuera"));
        Assert.DoesNotContain(typeof(ServicioAuditoria).GetMethods(BindingFlags.Public | BindingFlags.Instance | BindingFlags.DeclaredOnly),
            m => m.Name != nameof(ServicioAuditoria.ConsultarAsync));
    }

    [Trait("Requisito", "RF-AUD-06")]
    [Fact]
    public async Task Historial_IntentarModificarOBorrarUnRegistro_NoSeGuardaNada()
    {
        // Preparar: un registro real
        var admin = await _e.UsuarioAsync("Admin", Rol.Administrador);
        var a = await _e.UsuarioAsync("Almacen", Rol.Estandar);
        await _e.Usuarios.CambiarRolAsync(admin.Id, a.Id, "Administrador");
        await using var db = _e.NuevoContexto();
        var registro = await db.RegistrosAuditoria.SingleAsync();

        // Actuar: alguien intenta cambiarlo y, en otro intento, borrarlo
        db.Entry(registro).Property(r => r.ValorNuevo).CurrentValue = """{"rol":"Estandar"}""";
        var alModificar = await Record.ExceptionAsync(() => db.SaveChangesAsync());
        db.Entry(registro).State = EntityState.Unchanged;
        db.RegistrosAuditoria.Remove(registro);
        var alBorrar = await Record.ExceptionAsync(() => db.SaveChangesAsync());

        // Verificar
        Assert.IsType<InvalidOperationException>(alModificar);
        Assert.IsType<InvalidOperationException>(alBorrar);
        var guardado = Assert.Single(await _e.RegistrosAsync());
        Assert.Equal("Administrador", EntornoAuditoria.Campo(guardado.ValorNuevo, "rol"));
    }

    [Trait("Requisito", "RF-AUD-07")]
    [Fact]
    public async Task ConsultarHistorial_PorUsuarioPorEntidadYCombinados_DaResultadosDistintosYCorrectos()
    {
        // Preparar: dos Administradores que actúan sobre distintas entidades
        var admin1 = await _e.UsuarioAsync("Admin1", Rol.Administrador);
        var admin2 = await _e.UsuarioAsync("Admin2", Rol.Administrador);
        var a = await _e.UsuarioAsync("Almacen", Rol.Estandar);
        await _e.Usuarios.DesactivarAsync(admin1.Id, a.Id);
        await _e.Usuarios.ReactivarAsync(admin2.Id, a.Id);
        var solicitud = await _e.Permisos.CrearSolicitudAsync(a.Id, Operaciones.ListarUsuarios, null);
        await _e.Permisos.AprobarAsync(solicitud.Id, admin1.Id);

        // Actuar
        var todos = await _e.ConsultarAsync();
        var deAdmin1 = await _e.ConsultarAsync(usuarioId: admin1.Id.ToString());
        var deUsuarios = await _e.ConsultarAsync(entidad: "usuario");
        var combinados = await _e.ConsultarAsync(usuarioId: admin1.Id.ToString(), entidad: "Usuario");

        // Verificar
        Assert.Equal(3, todos.Total);
        Assert.Equal(new[] { AccionesAuditoria.AprobarSolicitud, AccionesAuditoria.Desactivar },
            deAdmin1.Registros.Select(r => r.Accion));
        Assert.All(deAdmin1.Registros, r => Assert.Equal("admin1@stockcore.test", r.Usuario));
        Assert.Equal(new[] { AccionesAuditoria.Reactivar, AccionesAuditoria.Desactivar }, deUsuarios.Registros.Select(r => r.Accion));
        Assert.Equal(AccionesAuditoria.Desactivar, Assert.Single(combinados.Registros).Accion);
    }

    [Trait("Requisito", "RF-AUD-07")]
    [Fact]
    public async Task ConsultarHistorial_PorRangoDeFechas_IncluyeElUltimoDiaCompletoEnHoraDeRD()
    {
        // Preparar: el 1 de diciembre a las 23:59 de RD (03:59 UTC del día 2) y el 2 de diciembre a las 00:01 de RD
        var admin = await _e.UsuarioAsync("Admin", Rol.Administrador);
        var a = await _e.UsuarioAsync("Almacen", Rol.Estandar);
        _e.Reloj.UtcNow = new DateTime(2026, 12, 2, 3, 59, 0, DateTimeKind.Utc);
        await _e.Usuarios.DesactivarAsync(admin.Id, a.Id);
        _e.Reloj.UtcNow = new DateTime(2026, 12, 2, 4, 1, 0, DateTimeKind.Utc);
        await _e.Usuarios.ReactivarAsync(admin.Id, a.Id);

        // Actuar
        var primero = await _e.ConsultarAsync(desde: "2026-12-01", hasta: "2026-12-01");
        var segundo = await _e.ConsultarAsync(desde: "2026-12-02", hasta: "2026-12-02");
        var hastaElFinal = await _e.ConsultarAsync(desde: "0001-01-01", hasta: "9999-12-31");

        // Verificar
        Assert.Equal(AccionesAuditoria.Desactivar, Assert.Single(primero.Registros).Accion);
        Assert.Equal(AccionesAuditoria.Reactivar, Assert.Single(segundo.Registros).Accion);
        Assert.Equal(2, hastaElFinal.Total);
    }

    [Trait("Requisito", "RF-AUD-07")]
    [Theory]
    [InlineData("abc", null, null, null)]
    [InlineData("0", null, null, null)]
    [InlineData("-3", null, null, null)]
    [InlineData(null, "Producto", null, null)]
    [InlineData(null, null, "01/12/2026", null)]
    [InlineData(null, null, "2026-12-05", "2026-12-01")]
    public async Task ConsultarHistorial_FiltroInvalido_SeRechazaConError400(string? usuarioId, string? entidad,
        string? desde, string? hasta)
    {
        // Preparar: un filtro mal escrito (RD-07)

        // Actuar
        var error = await Record.ExceptionAsync(() => _e.ConsultarAsync(usuarioId, entidad, desde, hasta));

        // Verificar
        Assert.Equal(400, Assert.IsType<ExcepcionControlada>(error).CodigoEstado);
    }
}
