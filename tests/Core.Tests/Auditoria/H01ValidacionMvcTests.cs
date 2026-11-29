using System.Text.Json;
using Inventario.Api.Contratos;
using Inventario.Api.Infraestructura;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Abstractions;
using Microsoft.AspNetCore.Mvc.ModelBinding.Validation;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace Inventario.Core.Tests.Auditoria;

/// <summary>
/// H-01, segunda parte: la primera corrección pasaba con <c>Validator</c>, pero al probar la API levantada
/// los tres endpoints respondían 500 incluso con un cuerpo correcto. ASP.NET Core no acepta atributos de
/// validación puestos en la propiedad de un record posicional y lanza una excepción al validar. Estas pruebas
/// validan los contratos con el mismo validador de MVC que usa la API.
/// </summary>
public class H01ValidacionMvcTests
{
    private static readonly JsonSerializerOptions OpcionesWeb = new(JsonSerializerDefaults.Web);

    /// <summary>Lee el cuerpo como la API y lo valida con el validador de modelos de MVC.</summary>
    private static bool EsValidoParaMvc<T>(string json)
    {
        var servicios = new ServiceCollection();
        servicios.AddLogging();
        servicios.AgregarControladores();
        var proveedor = servicios.BuildServiceProvider();

        var contexto = new ActionContext(new DefaultHttpContext { RequestServices = proveedor }, new RouteData(),
            new ActionDescriptor());
        var modelo = JsonSerializer.Deserialize<T>(json, OpcionesWeb)!;

        proveedor.GetRequiredService<IObjectModelValidator>().Validate(contexto, null, string.Empty, modelo);
        return contexto.ModelState.IsValid;
    }

    [Trait("Hallazgo", "H-01")]
    [Theory]
    [InlineData("""{"correo":true}""")]
    [InlineData("""{"correo":false}""")]
    public void Preferencias_CuerpoCorrecto_LaApiLoValidaSinError500_H01(string cuerpo)
    {
        // Preparar: el cuerpo correcto de siempre

        // Actuar
        var valido = EsValidoParaMvc<PreferenciasNotificacionesRequest>(cuerpo);

        // Verificar
        Assert.True(valido);
    }

    [Trait("Hallazgo", "H-01")]
    [Theory]
    [InlineData("{}")]
    [InlineData("""{"correos":true}""")]
    public void Preferencias_SinElCampoCorreo_LaApiLoRechazaConError400_H01(string cuerpo)
    {
        // Preparar: un cuerpo que no dice si el correo va activo o no

        // Actuar
        var valido = EsValidoParaMvc<PreferenciasNotificacionesRequest>(cuerpo);

        // Verificar
        Assert.False(valido);
    }

    [Trait("Hallazgo", "H-01")]
    [Fact]
    public void CrearProductoYAgregarDetalle_ConTodosLosCampos_LaApiLosValidaSinError500_H01()
    {
        // Preparar
        var producto = """{"codigo":"P-009","nombre":"Azúcar 5 lb","precioCosto":0}""";
        var detalle = """{"productoId":1,"cantidad":5,"costoUnitario":850}""";

        // Actuar
        var productoValido = EsValidoParaMvc<CrearProductoRequest>(producto);
        var detalleValido = EsValidoParaMvc<AgregarDetalleRequest>(detalle);

        // Verificar
        Assert.True(productoValido);
        Assert.True(detalleValido);
    }

    [Trait("Hallazgo", "H-01")]
    [Fact]
    public void CrearProductoYAgregarDetalle_SinElMonto_LaApiLosRechazaConError400_H01()
    {
        // Preparar
        var producto = """{"codigo":"P-009","nombre":"Azúcar 5 lb"}""";
        var detalle = """{"productoId":1,"cantidad":5}""";

        // Actuar
        var productoValido = EsValidoParaMvc<CrearProductoRequest>(producto);
        var detalleValido = EsValidoParaMvc<AgregarDetalleRequest>(detalle);

        // Verificar
        Assert.False(productoValido);
        Assert.False(detalleValido);
    }
}
