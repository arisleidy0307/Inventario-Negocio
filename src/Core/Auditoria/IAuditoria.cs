namespace Inventario.Core.Auditoria;

/// <summary>
/// Escribe en el historial de auditoría. No guarda por su cuenta: el registro queda pendiente y se guarda en el
/// MISMO SaveChanges que el cambio que lo origina, dentro de una transacción. Así no puede quedar un cambio sin su
/// registro ni un registro de un cambio que no se guardó.
/// <para>
/// Recibe la entidad y su identificador como datos (RD-03): el Core no necesita conocer al módulo de negocio para
/// auditarlo.
/// </para>
/// </summary>
public interface IAuditoria
{
    /// <param name="usuarioId">Quién hizo el cambio.</param>
    /// <param name="entidadId">
    /// Se lee al guardar, después de que la base asigna los identificadores: así un dato nuevo (un documento recién
    /// subido) queda registrado con su Id real.
    /// </param>
    /// <param name="valorAnterior">Objeto con los campos que cambian, antes. Nunca contraseñas, hashes ni códigos.</param>
    /// <param name="valorNuevo">Los mismos campos, después.</param>
    void Registrar(int usuarioId, string accion, string entidad, Func<int> entidadId, object valorAnterior, object valorNuevo);
}

public static class ExtensionesAuditoria
{
    /// <summary>Para un dato que ya existe y cuyo Id ya se conoce.</summary>
    public static void Registrar(this IAuditoria auditoria, int usuarioId, string accion, string entidad, int entidadId,
        object valorAnterior, object valorNuevo) =>
        auditoria.Registrar(usuarioId, accion, entidad, () => entidadId, valorAnterior, valorNuevo);
}
