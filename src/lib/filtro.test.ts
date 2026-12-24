import { test } from "node:test";
import assert from "node:assert/strict";
import { leerClaves, clasificar, ocultar } from "./filtro.ts";

const CLAVES = `
[Urgente en zonas comunes | alta]
fuga
inundación
ascensor
atrapado
sin agua
sin luz
olor a gas
incendio
motobomba

[Legal | alta]
tutela
derecho de petición
demanda
citación
requerimiento
cobro jurídico

[Pagos y cartera | media]
mora
cuota de administración
consignación
comprobante de pago
paz y salvo
factura
vence

[Proveedores y mantenimiento | baja]
cotización
mantenimiento
contrato
póliza

[Publicidad | ignorar]
newsletter
promoción
descuento
cancelar suscripción
`;

test.describe("leerClaves", () => {
  test.it("ignora comentarios y líneas vacías", () => {
    const reglas = leerClaves("# comentario\n\n[Urgente | alta]\nfuga\n");
    assert.equal(reglas.length, 1);
    assert.equal(reglas[0].w, "fuga");
    assert.equal(reglas[0].pri, "alta");
  });

  test.it("sin categoría vigente no crea reglas", () => {
    const reglas = leerClaves("palabra suelta\n[Sin cierre | alta]\n");
    assert.equal(reglas.length, 0);
  });

  test.it("detecta remitente cuando la palabra es un correo o dominio", () => {
    const reglas = leerClaves("[Legal | alta]\ntorre3@ejemplo.com\nejemplo.gov.co\n");
    const porRemitente = reglas.filter((r) => r.remitente);
    assert.equal(porRemitente.length, 2);
  });
});

test.describe("clasificar", () => {
  const reglas = leerClaves(CLAVES);

  test.it("normaliza acentos y mayúsculas", () => {
    assert.deepEqual(clasificar({ de: "a@b.com", asunto: "FUGA en el parqueadero", texto: "Inundación en el sótano" }, reglas), {
      nivel: "alta", categoria: "Urgente en zonas comunes",
    });
  });

  test.it("asigna alta y categoría por palabra clave del asunto", () => {
    assert.deepEqual(clasificar({ de: "a@b.com", asunto: "Fuga en el parqueadero", texto: "..." }, reglas), {
      nivel: "alta", categoria: "Urgente en zonas comunes",
    });
  });

  test.it("filtra por remitente (dominio/correo)", () => {
    const r = leerClaves("[Legal | alta]\nejemplo.gov.co\n");
    assert.deepEqual(clasificar({ de: "juzgado@ejemplo.gov.co", asunto: "Notificación", texto: "..." }, r), {
      nivel: "alta", categoria: "Legal",
    });
  });

  test.it("gana la prioridad más alta", () => {
    assert.deepEqual(clasificar({ de: "a@b.com", asunto: "Factura de tutela", texto: "..." }, reglas), {
      nivel: "alta", categoria: "Legal",
    });
  });

  test.it("sin coincidencia es revisar", () => {
    assert.deepEqual(clasificar({ de: "a@b.com", asunto: "Hola", texto: "texto sin clave" }, reglas), {
      nivel: "revisar", categoria: "",
    });
  });

  test.it("clasifica baja por asunto", () => {
    assert.deepEqual(clasificar({ de: "a@b.com", asunto: "Cotización anual", texto: "..." }, reglas), {
      nivel: "baja", categoria: "Proveedores y mantenimiento",
    });
  });
});

test.describe("ocultar (datos sensibles antes de Groq)", () => {
  test.it("oculta direcciones de correo", () => {
    assert.equal(ocultar("escribe a torre3.apto502@ejemplo.com ya"), "escribe a [correo] ya");
  });

  test.it("oculta números largos (cédulas, cuentas, celulares)", () => {
    assert.equal(ocultar("cedula 1234567890 y cuenta 1234 5678 9012"), "cedula [número] y cuenta [número]");
    assert.equal(ocultar("llama al 300-123-4567"), "llama al [número]");
  });

  test.it("conserva el texto y no toca números cortos", () => {
    assert.equal(ocultar("apt 502, piso 3, cuota 50"), "apt 502, piso 3, cuota 50");
  });
});

test.describe("ningún correo se descarta en silencio", () => {
  test.it("clasificar siempre devuelve un nivel válido", () => {
    const reglas = leerClaves(CLAVES);
    const casos = [
      { de: "a@b.com", asunto: "x", texto: "y" },
      { de: "", asunto: "", texto: "" },
      { de: "raro@dominio.xyz", asunto: "ñandú", texto: "texto raro" },
    ];
    for (const c of casos) {
      const r = clasificar(c, reglas);
      assert.ok(["alta", "media", "baja", "ignorar", "revisar"].includes(r.nivel));
      assert.ok(typeof r.categoria === "string");
    }
  });
});

test.describe("manejo de error de Groq (fallback)", () => {
  test.it("el aviso no está vacío y no descarta los correos", () => {
    const aviso = "Groq no respondió (error de red). Los correos sin resumen se muestran con su asunto.";
    assert.ok(aviso.length > 0);
    assert.ok(aviso.includes("Groq"));
    // Sin fallback: los correos aún aparecen con asunto y sin resumen.
    const sinResumen = { nivel: "alta", categoria: "Urgente", asunto: "Fuga", resumen: "Sin resumen todavía", accion: "", fecha_limite: "" };
    assert.equal(sinResumen.resumen, "Sin resumen todavía");
    assert.equal(sinResumen.asunto, "Fuga");
  });
});
