using Inventario.Api.Contratos;
using Inventario.Api.Infraestructura;
using Inventario.Core.Auditoria;
using Inventario.Core.Reportes;
using Inventario.Core.Seguridad;
using Microsoft.AspNetCore.Mvc;

namespace Inventario.Api.Controllers;

/// <summary>
/// Historial de auditoría (Pieza 6). Solo consulta: no hay ningún endpoint para editar ni borrar registros
/// (RF-AUD-06). Solo el Administrador lo consulta (RF-AUD-07), exigido en PoliticasAcceso.
/// </summary>
[ApiController]
[Route("api/auditoria")]
public class AuditoriaController : ControllerBase
{
    private readonly ServicioAuditoria _auditoria;

    public AuditoriaController(ServicioAuditoria auditoria)
    {
        _auditoria = auditoria;
    }

    /// <summary>Filtros opcionales y combinables: usuarioId (quién actuó), entidad, desde y hasta (AAAA-MM-DD, inclusivas).</summary>
    [HttpGet]
    [RequiereOperacion(Operaciones.ConsultarAuditoria)]
    public async Task<ActionResult<ConsultaAuditoriaResponse>> Consultar([FromQuery] string? usuarioId,
        [FromQuery] string? entidad, [FromQuery] string? desde, [FromQuery] string? hasta)
    {
        var rango = RangoFechas.Crear(desde, hasta);
        return Ok(ConsultaAuditoriaResponse.De(await _auditoria.ConsultarAsync(usuarioId, entidad, rango), rango));
    }
}
