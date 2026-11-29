namespace Inventario.Api.Infraestructura;

/// <summary>
/// Configuración de los controladores en un solo lugar, para que las pruebas usen exactamente la misma que la API.
/// </summary>
public static class ConfiguracionControladores
{
    public static IMvcBuilder AgregarControladores(this IServiceCollection servicios) =>
        servicios.AddControllers();
}
