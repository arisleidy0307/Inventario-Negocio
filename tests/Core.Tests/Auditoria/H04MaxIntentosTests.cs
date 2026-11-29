using Inventario.Core.Dominio;
using Inventario.Core.Tests.Practica5;
using Inventario.EnviadorCorreos;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace Inventario.Core.Tests.Auditoria;

/// <summary>
/// Hallazgo H-04 (Asignación 3): si se bajaba CORREO_MAX_INTENTOS, un correo Pendiente que ya tenía esos intentos
/// o más dejaba de procesarse y nunca pasaba a Fallido: quedaba Pendiente para siempre (RF-NOT-10, RF-NOT-11).
/// </summary>
public sealed class H04MaxIntentosTests : IDisposable
{
    private readonly EntornoSqlite _e = new();

    public void Dispose() => _e.Dispose();

    private sealed class SmtpApagado : IEnvioCorreo
    {
        public Task EnviarAsync(CorreoEnCola correo) => throw new InvalidOperationException("Failure sending mail.");
    }

    private async Task<ResultadoProcesamiento> ProcesarAsync(int maxIntentos)
    {
        await using var db = _e.NuevoContexto();
        return await new ProcesadorCola(db, new SmtpApagado(), _e.Reloj, maxIntentos).ProcesarAsync();
    }

    [Trait("Hallazgo", "H-04")]
    [Fact]
    public async Task Procesar_TrasBajarElMaximoDeIntentos_ElCorreoQueYaLosAgotoQuedaFallido_H04()
    {
        // Preparar: dos intentos fallidos con el máximo en 3
        _e.Db.CorreosEnCola.Add(new CorreoEnCola
        {
            Destinatario = "almacen@stockcore.test", Asunto = "Activa tu cuenta - Inventario", Cuerpo = "enlace",
            Estado = EstadoCorreo.Pendiente, FechaCreacion = _e.Reloj.UtcNow
        });
        await _e.Db.SaveChangesAsync();
        await ProcesarAsync(maxIntentos: 3);
        await ProcesarAsync(maxIntentos: 3);

        // Actuar: alguien baja CORREO_MAX_INTENTOS a 1
        var resultado = await ProcesarAsync(maxIntentos: 1);

        // Verificar
        await using var db = _e.NuevoContexto();
        var correo = await db.CorreosEnCola.AsNoTracking().SingleAsync();
        Assert.Equal(EstadoCorreo.Fallido, correo.Estado);
        Assert.Equal(2, correo.Intentos);
        Assert.Equal("Failure sending mail.", correo.UltimoError);
        Assert.Equal(1, resultado.Fallidos);
    }
}
