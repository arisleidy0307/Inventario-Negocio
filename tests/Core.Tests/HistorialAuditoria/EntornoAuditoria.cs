using System.Text.Json;
using Inventario.Core.Auditoria;
using Inventario.Core.Datos;
using Inventario.Core.Documentos;
using Inventario.Core.Dominio;
using Inventario.Core.Permisos;
using Inventario.Core.Reportes;
using Inventario.Core.Seguridad;
using Inventario.Core.Servicios;
using Inventario.Core.Tests.Documentos;
using Inventario.Core.Tests.GestionPermisos;
using Inventario.Datos;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace Inventario.Core.Tests.HistorialAuditoria;

/// <summary>
/// Los servicios REALES que auditan (permisos, documentos, usuarios y contraseñas) y la consulta del historial,
/// con sus repositorios EF Core sobre SQLite en memoria. Cada prueba crea el suyo. Reloj fijo y movible.
/// </summary>
public sealed class EntornoAuditoria : IDisposable
{
    public static readonly DateTime Inicio = new(2026, 12, 1, 15, 0, 0, DateTimeKind.Utc);

    private readonly SqliteConnection _conexion;

    public AppDbContext Db { get; }
    public RelojFijo Reloj { get; } = new(Inicio);
    public ServicioPermisos Permisos { get; }
    public ServicioDocumentos Documentos { get; }
    public ServicioUsuarios Usuarios { get; }
    public ServicioContrasenas Contrasenas { get; }
    public ServicioAuditoria Historial { get; }

    public EntornoAuditoria()
    {
        _conexion = new SqliteConnection("DataSource=:memory:");
        _conexion.Open();
        Db = NuevoContexto();
        Db.Database.EnsureCreated();

        var auditoria = new AuditoriaEf(Db, Reloj);
        var hasher = new HasherContrasena();
        Permisos = new ServicioPermisos(new RepositorioPermisosEf(Db), Reloj, auditoria: auditoria);
        Documentos = new ServicioDocumentos(new RepositorioDocumentosEf(Db), new AlmacenArchivosEnMemoria(), Reloj,
            1024 * 1024, auditoria);
        Usuarios = new ServicioUsuarios(Db, hasher, Reloj, auditoria);
        Contrasenas = new ServicioContrasenas(Db, hasher, new GeneradorTokens(), new ColaCorreos(Db, Reloj), Reloj,
            new OpcionesCore { AppBaseUrl = "http://localhost:5001" }, auditoria);
        Historial = new ServicioAuditoria(Db);
    }

    public AppDbContext NuevoContexto() => new(new DbContextOptionsBuilder<AppDbContext>().UseSqlite(_conexion).Options);

    public async Task<Usuario> UsuarioAsync(string nombre, Rol rol, string contrasena = "Clave1234")
    {
        var (hash, sal) = new HasherContrasena().Hashear(contrasena);
        var usuario = new Usuario
        {
            Nombre = nombre, Correo = $"{nombre.ToLowerInvariant()}@stockcore.test", ContrasenaHash = hash,
            ContrasenaSal = sal, Rol = rol, Activo = true, FechaCreacion = Reloj.UtcNow
        };
        Db.Usuarios.Add(usuario);
        await Db.SaveChangesAsync();
        return usuario;
    }

    /// <summary>El historial leído directamente de la base, desde otro contexto: lo que de verdad se guardó.</summary>
    public async Task<List<RegistroAuditoria>> RegistrosAsync()
    {
        await using var otro = NuevoContexto();
        return await otro.RegistrosAuditoria.AsNoTracking().OrderBy(r => r.Id).ToListAsync();
    }

    /// <summary>El código de recuperación tal como llega en el último correo encolado para ese usuario.</summary>
    public async Task<string> UltimoCodigoRecuperacionAsync(string correo)
    {
        await using var otro = NuevoContexto();
        var cuerpo = (await otro.CorreosEnCola.AsNoTracking().Where(c => c.Destinatario == correo)
            .OrderByDescending(c => c.Id).FirstAsync()).Cuerpo;
        var lineas = cuerpo.Split('\n').Select(l => l.Trim()).ToList();
        return lineas[lineas.IndexOf("Tu código de recuperación es:") + 2];
    }

    public Task<ConsultaAuditoria> ConsultarAsync(string? usuarioId = null, string? entidad = null, string? desde = null,
        string? hasta = null) => Historial.ConsultarAsync(usuarioId, entidad, RangoFechas.Crear(desde, hasta));

    /// <summary>RF-AUD-01: un registro con todos sus datos.</summary>
    public static void VerificarCompleto(RegistroAuditoria r)
    {
        Assert.True(r.Id > 0);
        Assert.True(r.UsuarioId > 0);
        Assert.False(string.IsNullOrWhiteSpace(r.Accion));
        Assert.False(string.IsNullOrWhiteSpace(r.Entidad));
        Assert.True(r.EntidadId > 0);
        Assert.NotEqual(default, r.Fecha);
        Assert.Equal(DateTimeKind.Utc, r.Fecha.Kind);
        Assert.Equal(JsonValueKind.Object, JsonDocument.Parse(r.ValorAnterior).RootElement.ValueKind);
        Assert.Equal(JsonValueKind.Object, JsonDocument.Parse(r.ValorNuevo).RootElement.ValueKind);
    }

    /// <summary>Lee un campo de un valor anterior o nuevo.</summary>
    public static string? Campo(string json, string nombre) =>
        JsonDocument.Parse(json).RootElement.TryGetProperty(nombre, out var v)
            ? v.ValueKind == JsonValueKind.String ? v.GetString() : v.GetRawText()
            : null;

    public void Dispose()
    {
        Db.Dispose();
        _conexion.Dispose();
    }
}
