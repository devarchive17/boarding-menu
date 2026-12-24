# Pasos que hace la persona (el agente guía, no los hace solo)
1. GitHub y Vercel: crear cuentas y un repositorio privado.
2. Groq (console.groq.com): crear clave y activar Zero Data Retention en Data Controls.
3. Google Cloud, con la cuenta de la administradora: modo Personal, habilitar Gmail API, cliente Web. URI de redirección: https://TU-APP/api/auth/callback/google (y la de localhost).
4. Postgres gratuito (Neon o Supabase): copiar la cadena de conexión.
5. Generar claves VAPID: npx web-push generate-vapid-keys
6. Poner todo en las variables de entorno de Vercel.
