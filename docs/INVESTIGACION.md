# Datos consultados el 23 de diciembre de 2026

## Google
- Tipo de usuario "Personal": sin verificación ni caducidad de 7 días, solo para la cuenta que crea el proyecto, y no se puede cambiar después. https://support.google.com/cloud/answer/15549945?hl=en
- Creación rápida en modo Personal, con cliente "Web application". https://support.google.com/cloud/answer/15544987?hl=en
- Avisos en tiempo real (opcional): Pub/Sub + users.watch, renovar al menos cada 7 días (recomendado diario), pueden perderse avisos, así que history.list sigue siendo necesario. https://developers.google.com/workspace/gmail/api/guides/push

## Groq
- JSON estricto en openai/gpt-oss-120b y gpt-oss-20b: todos los campos en required y additionalProperties false. No admite streaming ni herramientas a la vez. https://console.groq.com/docs/structured-outputs
- Por defecto no retiene datos de inferencia; activar Zero Data Retention. https://console.groq.com/docs/your-data
- Límite gratis (fuente de terceros, confirmar en la consola): 10 solicitudes/min, 100/día, 8.000 tokens/min, 200.000/día por modelo. https://luciqa.com/blog/groq-free-tier-rate-limits/

## Autenticación
- Auth.js está en mantenimiento y recomienda Better Auth para proyectos nuevos (fuente de terceros). https://blog.logrocket.com/best-auth-library-nextjs-2026/
- En Next.js 16, middleware.ts pasó a llamarse proxy.ts.

## Vercel
- Schedules (beta): se declaran en `schedules` de vercel.json; en Hobby, máximo cada 15 min y 5.000 ejecuciones por periodo. https://vercel.com/docs/schedules/configuration y https://vercel.com/docs/schedules/limits
- El plan Hobby es para uso no comercial.

## PWA
- Guía oficial: https://nextjs.org/docs/app/guides/progressive-web-apps
- iPhone: avisos solo con la app añadida a la pantalla de inicio (iOS 16.4+).

## Dudas que quedan (resolver antes de la fase indicada)
1. Fase 0: ¿el uso de la administradora en su trabajo cuenta como comercial para Vercel Hobby? Revisar los términos y avisar a la persona.
2. Fase 1: ¿su correo es @gmail.com o de un dominio propio (Workspace)? En Workspace el administrador puede bloquear el acceso.
3. Fase 1: ¿el conjunto autoriza el tratamiento de datos de residentes (Ley 1581 de 2012)?
4. Fase 5: cómo proteger la ruta programada. Leer https://vercel.com/docs/schedules (handle runs).
5. Después: Outlook necesita un directorio de Microsoft para registrar la app (Azure suele pedir tarjeta). Alternativa: reenviar Outlook a Gmail.
