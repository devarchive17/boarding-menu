# Plan de ruta (23 de diciembre de 2026)

## Arquitectura
Gmail API -> tarea cada 15 min en Vercel -> filtro de claves -> Groq -> Postgres -> PWA y Web Push

Pila: Next.js (App Router, TypeScript), Tailwind + shadcn/ui, Better Auth (Google), Postgres gratuito (Neon o Supabase), web-push, Vercel.

Estilo: liquid glass minimalista, modo claro y oscuro, primero el teléfono.

## Datos
- claves: texto del archivo y fecha
- correos: id de Gmail (único), asunto, remitente, fecha, nivel, categoría, resumen, acción, fecha_limite, estado (pendiente, resumido, error)
- sync: último historyId
- suscripciones_push
- tokens OAuth: cifrados

## Formato del archivo de claves
Bloques `[Categoría | alta|media|baja|ignorar]` y una palabra o frase por línea. `#` comenta. Un correo o dominio filtra por remitente. Gana la prioridad más alta. Sin coincidencia = "revisar". Implementación en prototipo/api/_filtro.js.

## Fases

### 0. Base
Proyecto Next.js desplegado en Vercel, con la interfaz del prototipo y datos de ejemplo.
Listo cuando: abre en teléfono y PC y se puede instalar.

### 1. Acceso
Better Auth con Google, permiso gmail.readonly, acceso offline, restricción a ALLOWED_EMAIL, base de datos.
Listo cuando: ella entra, otra cuenta es rechazada y el acceso sigue funcionando después de más de 7 días (confirma que el proyecto es de tipo Personal).

### 2. Claves y filtro
Subir archivo, validarlo, guardarlo en la base. Portar el filtro con pruebas.
Listo cuando: el archivo de ejemplo clasifica igual que el prototipo.

### 3. Lectura de Gmail
Primera carga: últimos 7 días de la bandeja de entrada. Luego users.history.list desde el último historyId. Si el historyId ya no sirve, recarga los últimos 7 días. Sin duplicados. Botón "Actualizar".
Listo cuando: un correo de prueba aparece una sola vez.

### 4. Resúmenes
Lotes de 5, solo alta y media, alta primero. JSON estricto. Ante error 429 respeta retry-after y deja en cola. Sin Groq, muestra el asunto.
Listo cuando: las tarjetas muestran resumen, acción y fecha límite tal como la dice el correo (sin calcular fechas).

### 5. Automático y avisos
Tarea programada cada 15 min (Vercel Schedules, en beta), protegida para que nadie más la ejecute. Si no funciona, propón una alternativa gratuita. Web Push con VAPID: aviso para "alta", horario de silencio, activar/desactivar. En iPhone, instrucciones para añadir a la pantalla de inicio.
Listo cuando: un correo urgente avisa en el teléfono con la app cerrada.

### 6. Cierre
Borrado de datos antiguos, revisión de seguridad, manual de una página para la administradora.

### Después
Outlook (ver INVESTIGACION), recordatorios antes de la fecha límite, botón "importante / no importante" que sugiera claves nuevas, Pub/Sub si 15 min es muy lento.
