import { Pool } from 'pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export async function POST(req: Request) {
  const formData = await req.formData();
  const file = formData.get('file') as File;
  if (!file) return Response.json({ error: 'No file' }, { status: 400 });
  
  const text = await file.text();
  // Validar formato básico (Fase 2 requiere validación)
  if (!/^\s*\[.+\|\s*(alta|media|baja|ignorar)\s*\]/im.test(text)) {
    return Response.json({ error: 'Invalid format' }, { status: 400 });
  }

  await pool.query('INSERT INTO claves (id, texto) VALUES ($1, $2) ON CONFLICT (id) DO UPDATE SET texto = $2', [crypto.randomUUID(), text]);
  return Response.json({ success: true });
}
