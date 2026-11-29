using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using Inventario.Api.Contratos;
using Xunit;

namespace Inventario.Core.Tests.Auditoria;

/// <summary>
/// Hallazgo H-01 (Asignación 3): PUT /api/notificaciones/preferencias con un cuerpo vacío o con el campo mal
/// escrito apagaba el correo sin avisar, porque «correo» faltante se leía como false (RF-NOT-07, RD-07).
/// </summary>
public class H01PreferenciasTests
{
    private static readonly JsonSerializerOptions OpcionesWeb = new(JsonSerializerDefaults.Web);

    /// <summary>Lee el cuerpo como lo hace la API y aplica las mismas validaciones de los atributos.</summary>
    private static bool EsValido(string json)
    {
        var solicitud = JsonSerializer.Deserialize<PreferenciasNotificacionesRequest>(json, OpcionesWeb)!;
        return Validator.TryValidateObject(solicitud, new ValidationContext(solicitud), new List<ValidationResult>(), true);
    }

    [Trait("Hallazgo", "H-01")]
    [Theory]
    [InlineData("{}")]
    [InlineData("""{"correos":true}""")]
    [InlineData("""{"canal":"correo"}""")]
    public void Preferencias_CuerpoVacioOSinElCampoCorreo_SeRechazaEnLugarDeApagarElCorreo_H01(string cuerpo)
    {
        // Preparar: un cuerpo que no dice si el correo va activo o no

        // Actuar
        var valido = EsValido(cuerpo);

        // Verificar
        Assert.False(valido);
    }

    [Trait("Hallazgo", "H-01")]
    [Theory]
    [InlineData("""{"correo":true}""")]
    [InlineData("""{"correo":false}""")]
    public void Preferencias_ConElCampoCorreo_SigueSiendoValido_H01(string cuerpo)
    {
        // Preparar: el cuerpo correcto de siempre

        // Actuar
        var valido = EsValido(cuerpo);

        // Verificar
        Assert.True(valido);
    }
}

/// <summary>
/// H-01, la misma causa en otro lugar: en crear producto y agregar detalle, un precio o costo que no se envía
/// se leía como 0 y se aceptaba en silencio.
/// </summary>
public class H01ValoresFaltantesTests
{
    private static readonly JsonSerializerOptions OpcionesWeb = new(JsonSerializerDefaults.Web);

    private static bool EsValido<T>(string json)
    {
        var solicitud = JsonSerializer.Deserialize<T>(json, OpcionesWeb)!;
        return Validator.TryValidateObject(solicitud, new ValidationContext(solicitud), new List<ValidationResult>(), true);
    }

    [Trait("Hallazgo", "H-01")]
    [Fact]
    public void CrearProducto_SinPrecioDeCosto_SeRechazaEnLugarDeGuardarseEnCero_H01()
    {
        // Preparar
        var cuerpo = """{"codigo":"P-009","nombre":"Azúcar 5 lb"}""";

        // Actuar
        var valido = EsValido<CrearProductoRequest>(cuerpo);

        // Verificar
        Assert.False(valido);
    }

    [Trait("Hallazgo", "H-01")]
    [Fact]
    public void AgregarDetalle_SinCostoUnitario_SeRechazaEnLugarDeGuardarseEnCero_H01()
    {
        // Preparar
        var cuerpo = """{"productoId":1,"cantidad":5}""";

        // Actuar
        var valido = EsValido<AgregarDetalleRequest>(cuerpo);

        // Verificar
        Assert.False(valido);
    }

    [Trait("Hallazgo", "H-01")]
    [Fact]
    public void CrearProductoYAgregarDetalle_ConTodosLosCampos_SiguenSiendoValidos_H01()
    {
        // Preparar
        var producto = """{"codigo":"P-009","nombre":"Azúcar 5 lb","precioCosto":0}""";
        var detalle = """{"productoId":1,"cantidad":5,"costoUnitario":850}""";

        // Actuar
        var productoValido = EsValido<CrearProductoRequest>(producto);
        var detalleValido = EsValido<AgregarDetalleRequest>(detalle);

        // Verificar
        Assert.True(productoValido);
        Assert.True(detalleValido);
    }
}
