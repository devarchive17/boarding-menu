import { test } from "node:test";
import assert from "node:assert/strict";
import { pool } from "./db.ts";
import { borrarCorreosAntiguos, borrarTokensExpirados, limpiarDatosAntiguos } from "./limpieza.ts";

const tieneDb = !!process.env.DATABASE_URL;

async function insertarCorreo(id: string, diasAtras: number, estado = "pendiente") {
  const fecha = new Date(Date.now() - diasAtras * 24 * 60 * 60 * 1000).toISOString();
  await pool.query(
    `INSERT INTO correos (id, asunto, de, fecha, nivel, categoria, resumen, accion, fecha_limite, estado)
     VALUES ($1,'asunto','de@x.com',$2,'revisar','','','','',$3)
     ON CONFLICT (id) DO NOTHING`,
    [id, fecha, estado]
  );
}

test.describe("limpieza de datos antiguos", () => {
  test.it("expone las tres funciones de limpieza", () => {
    assert.equal(typeof borrarCorreosAntiguos, "function");
    assert.equal(typeof borrarTokensExpirados, "function");
    assert.equal(typeof limpiarDatosAntiguos, "function");
  });

  if (tieneDb) {
    test.it("borra solo los correos antiguos y conserva los recientes", async () => {
      await insertarCorreo("limp-viejo-1", 100);
      await insertarCorreo("limp-reciente-1", 5);
      await insertarCorreo("limp-error-viejo-1", 40, "error");
      await insertarCorreo("limp-error-reciente-1", 5, "error");

      const borrados = await borrarCorreosAntiguos(30);

      const viejo = await pool.query("SELECT id FROM correos WHERE id = 'limp-viejo-1'");
      const reciente = await pool.query("SELECT id FROM correos WHERE id = 'limp-reciente-1'");
      const errorViejo = await pool.query("SELECT id FROM correos WHERE id = 'limp-error-viejo-1'");
      const errorReciente = await pool.query("SELECT id FROM correos WHERE id = 'limp-error-reciente-1'");

      assert.equal(viejo.rows.length, 0);
      assert.equal(reciente.rows.length, 1);
      assert.equal(errorViejo.rows.length, 0);
      assert.equal(errorReciente.rows.length, 1);
      assert.ok(borrados >= 2);
    });

    test.after(async () => {
      await pool.query("DELETE FROM correos WHERE id LIKE 'limp-%'");
    });
  } else {
    test.it("sin BD configurada, salta prueba de correos", () => {});
  }
});

test.describe("borrarTokensExpirados", () => {
  if (tieneDb) {
    test.it("borra tokens antiguos y conserva recientes", async () => {
      const fechaVieja = new Date(Date.now() - 100 * 24 * 60 * 60 * 1000).toISOString();
      const fechaNueva = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString();
      await pool.query(
        `INSERT INTO tokens_oauth (id, usuario_id, proveedor, token_cifrado, fecha)
         VALUES ('tok-viejo','u1','google','abc',$1) ON CONFLICT (id) DO NOTHING`,
        [fechaVieja]
      );
      await pool.query(
        `INSERT INTO tokens_oauth (id, usuario_id, proveedor, token_cifrado, fecha)
         VALUES ('tok-nuevo','u1','google','def',$1) ON CONFLICT (id) DO NOTHING`,
        [fechaNueva]
      );

      await borrarTokensExpirados(30);

      const viejo = await pool.query("SELECT id FROM tokens_oauth WHERE id = 'tok-viejo'");
      const nuevo = await pool.query("SELECT id FROM tokens_oauth WHERE id = 'tok-nuevo'");
      assert.equal(viejo.rows.length, 0);
      assert.equal(nuevo.rows.length, 1);
    });

    test.after(async () => {
      await pool.query("DELETE FROM tokens_oauth WHERE id LIKE 'tok-%'");
    });
  } else {
    test.it("sin BD configurada, salta prueba de tokens", () => {});
  }
});

test.describe("limpiarDatosAntiguos", () => {
  if (tieneDb) {
    test.it("devuelve objeto con conteos numéricos", async () => {
      const r = await limpiarDatosAntiguos();
      assert.ok(typeof r.correos === "number");
      assert.ok(typeof r.tokens === "number");
    });
  } else {
    test.it("sin BD configurada, salta prueba integrada", () => {});
  }
});
