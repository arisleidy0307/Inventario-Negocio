using System.ComponentModel.DataAnnotations;
using Inventario.Core.Notificaciones;

namespace Inventario.Api.Contratos;

public record NotificacionResponse(int Id, string Tipo, string Titulo, string Mensaje, DateTime Fecha, bool Leida,
    DateTime? FechaLectura)
{
    public static NotificacionResponse Desde(Notificacion n) =>
        new(n.Id, n.Tipo.ToString(), n.Titulo, n.Mensaje, n.FechaCreacion, n.Leida, n.FechaLectura);
}

public record BandejaResponse(int NoLeidas, IEnumerable<NotificacionResponse> Notificaciones);

/// <summary>
/// RF-NOT-07: <c>correo</c> en false apaga el canal de correo; la bandeja interna sigue.
/// Es obligatorio (H-01): un cuerpo vacío o con el nombre mal escrito se rechaza en lugar de leerse como false.
/// Es una clase y no un record posicional porque ASP.NET Core no acepta <c>[Required]</c> en la propiedad de un
/// record, y en el parámetro el validador no lo ve.
/// </summary>
public class PreferenciasNotificacionesRequest
{
    [Required(ErrorMessage = "Indica «correo»: true para recibir las notificaciones por correo o false para apagarlo.")]
    public bool? Correo { get; init; }
}

public record PreferenciasNotificacionesResponse(bool Correo, bool Bandeja = true);
