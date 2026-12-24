import { pool } from "./db.ts";

const DIAS_CORREOS_DEFECTO = 90;
const DIAS_ERROR_DEFECTO = 30;
const DIAS_TOKENS_DEFECTO = 90;

function umbral(dias: number) {
  return new Date(Date.now() - dias * 24 * 60 * 60 * 1000).toISOString();
}

/**
 * Borra correos de nuestra base local más viejos de `dias` (por defecto 90),
 * y correos en estado 'error' más viejos de 30 días.
 * Nunca toca la bandeja de entrada de Gmail (solo lectura).
 */
export async function borrarCorreosAntiguos(
  dias = Number(process.env.LIMPIEZA_DIAS_CORREOS ?? DIAS_CORREOS_DEFECTO)
) {
  const desde = umbral(dias);
  const desdeError = umbral(
    Number(process.env.LIMPIEZA_DIAS_ERROR ?? DIAS_ERROR_DEFECTO)
  );
  const res = await pool.query(
    `DELETE FROM correos
     WHERE fecha < $1
        OR (estado = 'error' AND fecha < $2)`,
    [desde, desdeError]
  );
  return res.rowCount ?? 0;
}

/**
 * Borra tokens OAuth cifrados más viejos de `dias` (por defecto 90).
 * Los tokens se renuevan al iniciar sesión con Google (offline access).
 */
export async function borrarTokensExpirados(
  dias = Number(process.env.LIMPIEZA_DIAS_TOKENS ?? DIAS_TOKENS_DEFECTO)
) {
  const desde = umbral(dias);
  const res = await pool.query(
    `DELETE FROM tokens_oauth WHERE fecha < $1`,
    [desde]
  );
  return res.rowCount ?? 0;
}

export async function limpiarDatosAntiguos(dias = DIAS_CORREOS_DEFECTO) {
  const correos = await borrarCorreosAntiguos(dias);
  const tokens = await borrarTokensExpirados(dias);
  return { correos, tokens };
}
