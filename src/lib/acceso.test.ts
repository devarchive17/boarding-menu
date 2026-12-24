import { test } from "node:test";
import assert from "node:assert/strict";
import { correoPermitido } from "./acceso.ts";

const ORIGINAL = process.env.ALLOWED_EMAIL;

test.describe("correoPermitido (solo la administradora)", () => {
  test.it("acepta el correo permitido", () => {
    process.env.ALLOWED_EMAIL = "admin@conjunto.com";
    assert.equal(correoPermitido("admin@conjunto.com"), true);
  });

  test.it("rechaza otro correo", () => {
    process.env.ALLOWED_EMAIL = "admin@conjunto.com";
    assert.equal(correoPermitido("otro@conjunto.com"), false);
  });

  test.it("rechaza sin ALLOWED_EMAIL configurado", () => {
    delete process.env.ALLOWED_EMAIL;
    assert.equal(correoPermitido("admin@conjunto.com"), false);
  });

  test.it("es insensible a mayúsculas", () => {
    process.env.ALLOWED_EMAIL = "Admin@Conjunto.com";
    assert.equal(correoPermitido("ADMIN@conjunto.com"), true);
  });

  test.afterEach(() => {
    process.env.ALLOWED_EMAIL = ORIGINAL;
  });
});
