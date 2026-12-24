import { pool } from "./db";
import { leerClaves, clasificar } from "./filtro";
import { resumirCorreosPendientes } from "./groq";
import { enviarPushAUsuario } from "./push";

export async function getAccessToken(userId: string): Promise<string | null> {
  const res = await pool.query(
    'SELECT "accessToken" FROM account WHERE "userId" = $1 AND "providerId" = \'google\' LIMIT 1',
    [userId]
  );
  if (res.rows.length > 0) {
    return res.rows[0].accessToken;
  }
  // Fallback sin comillas por si acaso
  const res2 = await pool.query(
    'SELECT accessToken FROM account WHERE userId = $1 AND providerId = \'google\' LIMIT 1',
    [userId]
  );
  return res2.rows[0]?.accessToken || null;
}

export async function sincronizarGmail(userId: string) {
  const token = await getAccessToken(userId);
  if (!token) throw new Error("No hay cuenta de Google vinculada o token disponible");

  // Obtener último historyId
  const syncRes = await pool.query('SELECT ultimo_history_id FROM sync WHERE id = $1', [userId]);
  let ultimoHistoryId = syncRes.rows[0]?.ultimo_history_id;

  let messages: { id: string }[] = [];
  let newHistoryId: string | null = null;

  if (ultimoHistoryId) {
    try {
      const histRes = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/history?startHistoryId=${ultimoHistoryId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (histRes.ok) {
        const histData = await histRes.json();
        newHistoryId = histData.historyId;
        const msgIds = new Set<string>();
        for (const h of histData.history || []) {
          for (const m of h.messages || h.messagesAdded || []) {
            if (m.id) msgIds.add(m.id);
          }
        }
        messages = Array.from(msgIds).map(id => ({ id }));
      } else {
        ultimoHistoryId = null;
      }
    } catch {
      ultimoHistoryId = null;
    }
  }

  if (!ultimoHistoryId) {
    const sevenDaysAgo = Math.floor((Date.now() - 7 * 24 * 60 * 60 * 1000) / 1000);
    const listRes = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages?q=after:${sevenDaysAgo}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!listRes.ok) {
      const errText = await listRes.text();
      throw new Error(`Error al listar mensajes de Gmail: ${listRes.status} ${errText}`);
    }
    const listData = await listRes.json();
    messages = listData.messages || [];

    const profRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/profile', {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (profRes.ok) {
      const profData = await profRes.json();
      newHistoryId = profData.historyId;
    }
  }

  // Cargar reglas de claves activas
  const clavesRes = await pool.query('SELECT texto FROM claves ORDER BY fecha DESC LIMIT 1');
  const textoClaves = clavesRes.rows[0]?.texto || '';
  const reglas = leerClaves(textoClaves);

  for (const m of messages) {
    const msgRes = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${m.id}?format=full`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!msgRes.ok) continue;
    const msg = await msgRes.json();
    const headers = msg.payload?.headers || [];
    const asunto = headers.find((h: any) => h.name.toLowerCase() === 'subject')?.value || '(Sin asunto)';
    const de = headers.find((h: any) => h.name.toLowerCase() === 'from')?.value || '';
    const dateHeader = headers.find((h: any) => h.name.toLowerCase() === 'date')?.value;
    const fecha = dateHeader ? new Date(dateHeader) : new Date(parseInt(msg.internalDate || Date.now()));

    let texto = msg.snippet || '';
    if (msg.payload?.body?.data) {
      try {
        texto = Buffer.from(msg.payload.body.data, 'base64').toString('utf-8');
      } catch {}
    } else if (msg.payload?.parts) {
      const part = msg.payload.parts.find((p: any) => p.mimeType === 'text/plain');
      if (part?.body?.data) {
        try {
          texto = Buffer.from(part.body.data, 'base64').toString('utf-8');
        } catch {}
      }
    }

    const { nivel, categoria } = clasificar({ de, asunto, texto }, reglas);

    const insertado = await pool.query(
      `INSERT INTO correos (id, asunto, de, fecha, nivel, categoria, resumen, accion, fecha_limite, estado)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT (id) DO NOTHING RETURNING id, nivel`,
      [msg.id, asunto, de, fecha, nivel, categoria, texto.slice(0, 200), '', '', 'pendiente']
    );

    if (insertado.rows.length > 0 && insertado.rows[0].nivel === "alta") {
      await enviarPushAUsuario(userId, `Urgente: ${asunto}`, `Nuevo correo urgente de ${de}`);
    }
  }

  if (newHistoryId) {
    await pool.query(
      'INSERT INTO sync (id, ultimo_history_id) VALUES ($1, $2) ON CONFLICT (id) DO UPDATE SET ultimo_history_id = $2',
      [userId, newHistoryId]
    );
  }

  const resGroq = await resumirCorreosPendientes(userId);

  return { count: messages.length, aviso: resGroq.aviso };
}
