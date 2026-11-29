using System.Text.Json;
using Inventario.Core.Auditoria;
using Inventario.Core.Reportes;

namespace Inventario.Api.Contratos;

/// <summary>Un registro del historial. Los valores anterior y nuevo salen como objetos JSON, no como texto.</summary>
public record RegistroAuditoriaResponse(int Id, int UsuarioId, string Usuario, string Accion, string Entidad,
    int EntidadId, DateTime Fecha, JsonElement ValorAnterior, JsonElement ValorNuevo)
{
    public static RegistroAuditoriaResponse Desde(RegistroAuditoriaVista r) => new(r.Id, r.UsuarioId, r.Usuario,
        r.Accion, r.Entidad, r.EntidadId, r.Fecha, Leer(r.ValorAnterior), Leer(r.ValorNuevo));

    private static JsonElement Leer(string json)
    {
        using var documento = JsonDocument.Parse(json);
        return documento.RootElement.Clone();
    }
}

public record ConsultaAuditoriaResponse(string? Desde, string? Hasta, int Total, int Mostrados,
    IEnumerable<RegistroAuditoriaResponse> Registros)
{
    public static ConsultaAuditoriaResponse De(ConsultaAuditoria c, RangoFechas rango)
    {
        var registros = c.Registros.Select(RegistroAuditoriaResponse.Desde).ToList();
        return new(ReporteSolicitudesResponse.Texto(rango.Desde), ReporteSolicitudesResponse.Texto(rango.Hasta),
            c.Total, registros.Count, registros);
    }
}
