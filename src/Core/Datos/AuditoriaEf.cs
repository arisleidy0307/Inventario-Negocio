using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Unicode;
using Inventario.Core.Auditoria;
using Inventario.Core.Comun;

namespace Inventario.Core.Datos;

/// <summary>
/// Deja cada registro pendiente en el contexto; <see cref="CoreDbContext"/> lo guarda en la misma transacción que
/// el cambio que lo origina.
/// </summary>
public class AuditoriaEf : IAuditoria
{
    /// <summary>JSON legible (con tildes) y con los nombres de campo en camelCase, como las respuestas de la API.</summary>
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Encoder = JavaScriptEncoder.Create(UnicodeRanges.All)
    };

    private readonly CoreDbContext _db;
    private readonly IReloj _reloj;

    public AuditoriaEf(CoreDbContext db, IReloj reloj)
    {
        _db = db;
        _reloj = reloj;
    }

    public void Registrar(int usuarioId, string accion, string entidad, Func<int> entidadId, object valorAnterior,
        object valorNuevo)
    {
        var fecha = _reloj.UtcNow;
        var anterior = JsonSerializer.Serialize(valorAnterior, Json);
        var nuevo = JsonSerializer.Serialize(valorNuevo, Json);
        _db.AgregarAuditoriaPendiente(() =>
            new RegistroAuditoria(usuarioId, accion, entidad, entidadId(), fecha, anterior, nuevo));
    }
}
