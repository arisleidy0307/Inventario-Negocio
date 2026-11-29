using System.Text;
using System.Text.Json;
using Inventario.Api.Contratos;
using Inventario.Api.Infraestructura;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Abstractions;
using Microsoft.AspNetCore.Mvc.Formatters;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Xunit;

namespace Inventario.Core.Tests.Auditoria;

/// <summary>
/// Hallazgo H-06 (Asignación 3): un JSON con un tipo inválido, por ejemplo <c>{"correo":"hola"}</c>, respondía 400
/// con el nombre interno de la clase del contrato (<c>Inventario.Api.Contratos...</c>) en el mensaje (RD-08).
/// Estas pruebas leen el cuerpo con el mismo lector JSON de la API y arman la respuesta 400 que vería el cliente.
/// </summary>
public class H06MensajesJsonTests
{
    /// <summary>Lee el cuerpo como la API y devuelve el JSON del 400 que se le respondería al cliente.</summary>
    private static async Task<string> RespuestaAlCuerpoAsync<T>(string cuerpo)
    {
        var servicios = new ServiceCollection();
        servicios.AddLogging();
        servicios.AgregarControladores();
        var proveedor = servicios.BuildServiceProvider();

        var http = new DefaultHttpContext { RequestServices = proveedor };
        http.Request.ContentType = "application/json";
        http.Request.Body = new MemoryStream(Encoding.UTF8.GetBytes(cuerpo));

        var estado = new ModelStateDictionary();
        var metadatos = proveedor.GetRequiredService<IModelMetadataProvider>().GetMetadataForType(typeof(T));
        var lector = proveedor.GetRequiredService<IOptions<MvcOptions>>().Value.InputFormatters
            .OfType<SystemTextJsonInputFormatter>().Single();
        await lector.ReadAsync(new InputFormatterContext(http, "req", estado, metadatos,
            (flujo, codificacion) => new StreamReader(flujo, codificacion)));

        // Después de leer el cuerpo, MVC valida el parámetro: como no se pudo leer, queda nulo y agrega
        // «The req field is required.» con el nombre del parámetro del controlador.
        var accion = new ActionDescriptor
        {
            Parameters = new List<ParameterDescriptor>
            {
                new() { Name = "req", ParameterType = typeof(T), BindingInfo = new BindingInfo { BindingSource = BindingSource.Body } }
            }
        };
        if (!estado.IsValid)
            estado.AddModelError("req", "The req field is required.");

        // La misma fábrica que arma el 400 automático de los controladores con [ApiController]
        var fabrica = proveedor.GetRequiredService<IOptions<ApiBehaviorOptions>>().Value.InvalidModelStateResponseFactory;
        var resultado = (ObjectResult)fabrica(new ActionContext(http, new RouteData(), accion, estado));
        return JsonSerializer.Serialize(resultado.Value, resultado.Value!.GetType());
    }

    [Trait("Hallazgo", "H-06")]
    [Theory]
    [InlineData("""{"correo":"hola"}""")]
    [InlineData("""{"correo":5}""")]
    public async Task Preferencias_TipoInvalido_ElMensajeNoMuestraNombresInternos_H06(string cuerpo)
    {
        // Preparar: un valor que no es true ni false

        // Actuar
        var respuesta = await RespuestaAlCuerpoAsync<PreferenciasNotificacionesRequest>(cuerpo);

        // Verificar
        Assert.DoesNotContain("Inventario.", respuesta);
        Assert.DoesNotContain("System.", respuesta);
    }

    [Trait("Hallazgo", "H-06")]
    [Fact]
    public async Task CrearProducto_PrecioConTexto_ElMensajeNoMuestraNombresInternos_H06()
    {
        // Preparar
        var cuerpo = """{"codigo":"P-010","nombre":"Habichuelas","precioCosto":"caro"}""";

        // Actuar
        var respuesta = await RespuestaAlCuerpoAsync<CrearProductoRequest>(cuerpo);

        // Verificar
        Assert.DoesNotContain("Inventario.", respuesta);
        Assert.DoesNotContain("System.", respuesta);
    }

    [Trait("Hallazgo", "H-06")]
    [Fact]
    public async Task Preferencias_TipoInvalido_RespondeError400ConElCampoYUnMensajeClaro_H06()
    {
        // Preparar
        var cuerpo = """{"correo":"hola"}""";

        // Actuar
        var respuesta = await RespuestaAlCuerpoAsync<PreferenciasNotificacionesRequest>(cuerpo);

        // Verificar: se sigue diciendo qué campo está mal, en español y sin detalles internos
        using var json = JsonDocument.Parse(respuesta);
        Assert.Equal(400, json.RootElement.GetProperty("status").GetInt32());
        var errores = json.RootElement.GetProperty("errors").GetProperty("$.correo");
        Assert.Equal("El valor no tiene el tipo esperado para este campo.", errores[0].GetString());
    }

    [Trait("Hallazgo", "H-06")]
    [Fact]
    public async Task Preferencias_TipoInvalido_NoAgregaElErrorDelParametroInterno_H06()
    {
        // Preparar: la segunda parte de H-06, vista contra la API levantada: además del campo, el 400 decía
        // «The req field is required.», con el nombre del parámetro del controlador
        var cuerpo = """{"correo":"hola"}""";

        // Actuar
        var respuesta = await RespuestaAlCuerpoAsync<PreferenciasNotificacionesRequest>(cuerpo);

        // Verificar: solo queda el error del campo que está mal
        using var json = JsonDocument.Parse(respuesta);
        var errores = json.RootElement.GetProperty("errors");
        Assert.False(errores.TryGetProperty("req", out _));
        Assert.True(errores.TryGetProperty("$.correo", out _));
    }
}
