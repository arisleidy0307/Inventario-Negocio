using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;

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
                    // Si el cuerpo no se pudo leer, MVC agrega además «The req field is required.» con el nombre
                    // del parámetro del controlador. Es consecuencia del error del campo y no dice nada útil.
                    var parametroCuerpo = contexto.ActionDescriptor.Parameters
                        .FirstOrDefault(p => p.BindingInfo?.BindingSource == BindingSource.Body)?.Name;
                    if (parametroCuerpo is not null &&
                        contexto.ModelState.Any(e => e.Key != parametroCuerpo && e.Value?.Errors.Count > 0))
                        contexto.ModelState.Remove(parametroCuerpo);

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
