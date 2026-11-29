using Inventario.Core.Auditoria;
using Inventario.Core.Comun;
using Inventario.Core.Datos;
using Inventario.Core.Dominio;
using Inventario.Core.Seguridad;
using Microsoft.EntityFrameworkCore;

namespace Inventario.Core.Servicios;

/// <summary>Vista del usuario para el listado: nunca incluye hashes, sales ni tokens (RF-CA-21).</summary>
public record UsuarioResumen(int Id, string Nombre, string Correo, string Rol, string Estado, bool Activo,
    bool Deshabilitado, DateTime FechaCreacion);

/// <summary>Administración de usuarios (RF-CA-04, 08, 20, 21). Las exigencias de rol viven en PoliticasAcceso.</summary>
public class ServicioUsuarios
{
    private readonly CoreDbContext _db;
    private readonly HasherContrasena _hasher;
    private readonly IReloj _reloj;
    private readonly IAuditoria _auditoria;

    public ServicioUsuarios(CoreDbContext db, HasherContrasena hasher, IReloj reloj, IAuditoria auditoria)
    {
        _db = db;
        _hasher = hasher;
        _reloj = reloj;
        _auditoria = auditoria;
    }

    public async Task<IReadOnlyList<UsuarioResumen>> ListarAsync()
    {
        var ahora = _reloj.UtcNow;
        var usuarios = await _db.Usuarios.AsNoTracking().OrderBy(u => u.Id).ToListAsync();
        return usuarios.Select(u => new UsuarioResumen(u.Id, u.Nombre, u.Correo, u.Rol.ToString(),
            DescribirEstado(u, ahora), u.Activo, u.Deshabilitado, u.FechaCreacion)).ToList();
    }

    /// <summary>RF-CA-08: solo un Administrador llega aquí (PoliticasAcceso). No puede cambiarse a sí mismo.</summary>
    public async Task CambiarRolAsync(int actorId, int usuarioId, string? rolTexto)
    {
        if (!Enum.TryParse<Rol>(rolTexto, ignoreCase: true, out var rol) || !Enum.IsDefined(rol) ||
            int.TryParse(rolTexto, out _))
            throw ExcepcionControlada.Solicitud("El rol debe ser 'Administrador' o 'Estandar'.");

        if (actorId == usuarioId)
            throw ExcepcionControlada.Solicitud("No puedes cambiar tu propio rol.");

        var usuario = await Buscar(usuarioId);
        if (usuario.Rol == rol)
            return; // ya tenía ese rol: no cambia nada y no hay nada que auditar

        var anterior = usuario.Rol;
        usuario.Rol = rol;

        // RF-AUD-04
        _auditoria.Registrar(actorId, AccionesAuditoria.CambiarRol, EntidadesAuditadas.Usuario, usuario.Id,
            new { rol = anterior.ToString() }, new { rol = usuario.Rol.ToString() });
        await _db.SaveChangesAsync();
    }

    /// <summary>RF-CA-20: desactivar invalida sus sesiones abiertas. Un Administrador no puede desactivarse.</summary>
    public async Task DesactivarAsync(int actorId, int usuarioId)
    {
        if (actorId == usuarioId)
            throw ExcepcionControlada.Solicitud("No puedes desactivar tu propia cuenta.");

        var usuario = await Buscar(usuarioId);
        if (usuario.Deshabilitado)
            return; // ya estaba desactivado: sus sesiones se cerraron la primera vez

        var anterior = EstadoCuenta(usuario);
        usuario.Deshabilitado = true;

        var ahora = _reloj.UtcNow;
        var sesiones = await _db.Sesiones.Where(s => s.UsuarioId == usuarioId && !s.Revocada).ToListAsync();
        foreach (var s in sesiones)
        {
            s.Revocada = true;
            s.FechaRevocacion = ahora;
        }

        // RF-AUD-04
        _auditoria.Registrar(actorId, AccionesAuditoria.Desactivar, EntidadesAuditadas.Usuario, usuario.Id,
            new { estado = anterior }, new { estado = EstadoCuenta(usuario), sesionesCerradas = sesiones.Count });
        await _db.SaveChangesAsync();
    }

    public async Task ReactivarAsync(int actorId, int usuarioId)
    {
        var usuario = await Buscar(usuarioId);
        if (!usuario.Deshabilitado)
            return; // ya estaba activo: no cambia nada y no hay nada que auditar

        var anterior = EstadoCuenta(usuario);
        usuario.Deshabilitado = false;

        // RF-AUD-04
        _auditoria.Registrar(actorId, AccionesAuditoria.Reactivar, EntidadesAuditadas.Usuario, usuario.Id,
            new { estado = anterior }, new { estado = EstadoCuenta(usuario) });
        await _db.SaveChangesAsync();
    }

    /// <summary>Lo que cambia al desactivar o reactivar: si la cuenta puede usarse.</summary>
    private static string EstadoCuenta(Usuario u) => u.Deshabilitado ? "Desactivado" : "Activo";

    /// <summary>
    /// Crea el primer Administrador al arrancar a partir de ADMIN_EMAIL y ADMIN_PASSWORD.
    /// Si ya existe un usuario con ese correo no hace nada.
    /// </summary>
    public async Task<bool> AsegurarAdministradorAsync(string? correo, string? contrasena)
    {
        if (string.IsNullOrWhiteSpace(correo) || string.IsNullOrWhiteSpace(contrasena))
            return false;

        var correoNormalizado = ValidadorCorreo.Normalizar(correo);
        PoliticaContrasena.Validar(contrasena);
        if (await _db.Usuarios.AnyAsync(u => u.Correo == correoNormalizado))
            return false;

        var (hash, sal) = _hasher.Hashear(contrasena);
        _db.Usuarios.Add(new Usuario
        {
            Nombre = "Administrador",
            Correo = correoNormalizado,
            ContrasenaHash = hash,
            ContrasenaSal = sal,
            Rol = Rol.Administrador,
            Activo = true,
            FechaCreacion = _reloj.UtcNow
        });
        await _db.SaveChangesAsync();
        return true;
    }

    private async Task<Usuario> Buscar(int id) =>
        await _db.Usuarios.FirstOrDefaultAsync(u => u.Id == id)
        ?? throw ExcepcionControlada.NoEncontrado("No existe un usuario con ese identificador.");

    private static string DescribirEstado(Usuario u, DateTime ahora) =>
        u.Deshabilitado ? "Desactivado"
        : !u.Activo ? "Pendiente de activación"
        : u.BloqueadoHasta > ahora ? "Bloqueado temporalmente"
        : "Activo";
}
