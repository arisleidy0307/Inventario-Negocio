using Microsoft.AspNetCore.Mvc;

namespace Inventario.Api.Infraestructura;

/// <summary>
/// Configuración de los controladores en un solo lugar, para que las pruebas usen exactamente la misma que la API.
/// </summary>
public static class ConfiguracionControladores
{
    /// <summary>Lo que ve el cliente cuando un campo del JSON no tiene el tipo esperado (por ejemplo, texto en un número).</summary>
    public const string MensajeTipoInvalido = "El valor no tiene el tipo esperado para este campo.";

    public static IMvcBuilder AgregarControladores(this IServiceCollection servicios) =>
        servicios.AddControllers()
            // H-06 (RD-08): el lector JSON no copia en la respuesta el mensaje de su excepción, que trae el nombre
            // interno de la clase del contrato.
            .AddJsonOptions(o => o.AllowInputFormatterExceptionMessages = false)
            .ConfigureApiBehaviorOptions(o =>
            {
                var respuestaOriginal = o.InvalidModelStateResponseFactory;
                o.InvalidModelStateResponseFactory = contexto =>
                {
                    // Sin el mensaje interno, el error queda vacío: se le pone uno claro y en español.
                    foreach (var entrada in contexto.ModelState.Values)
                    {
                        var vacios = entrada.Errors.Where(e => string.IsNullOrEmpty(e.ErrorMessage)).ToList();
                        foreach (var error in vacios)
                        {
                            entrada.Errors.Remove(error);
                            entrada.Errors.Add(MensajeTipoInvalido);
                        }
                    }
                    return respuestaOriginal(contexto);
                };
            });
}
