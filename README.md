# Ánfora

Registro personal de medidas corporales: anota tu peso y tus medidas (pecho, cintura, cadera, muslo, brazo, cuello) y mira tu evolución en el tiempo.

## Funcionalidades

- **Mediciones** con guía de cómo medir cada zona, notas y foto opcional
- **Indicadores**: IMC, índice cintura-cadera, índice cintura-altura y % de grasa estimado (RFM)
- **Evolución**: gráfico por medida, con línea de meta
- **Metas por medida**: barra de progreso y cuánto te falta
- **Recordatorio**: te avisa cuándo toca medir (cada 2, 3 o 4 semanas) y crea un evento repetitivo para tu calendario (.ics)
- **Fotos de progreso**: privadas, comparación antes/después por vista (frente, perfil, espalda)
- **Cuenta** con enlace mágico al correo (sin contraseñas); tus datos te siguen entre dispositivos
- Si tienes datos de la versión 1 en el navegador, la app ofrece importarlos

> Los indicadores son orientativos y no reemplazan una evaluación profesional.

## Configuración de Supabase

1. Crea un proyecto en [supabase.com](https://supabase.com/dashboard).
2. En **SQL Editor**, pega y ejecuta [`supabase/migrations/20261207000000_anfora_v2.sql`](supabase/migrations/20261207000000_anfora_v2.sql). Crea las tablas, Row Level Security (cada persona solo ve sus datos) y el bucket privado `fotos`.
3. En **Authentication → URL Configuration**, agrega `http://localhost:3000` (y tu dominio de producción) a *Redirect URLs*.
4. Copia `.env.example` como `.env.local` y completa la URL y la *publishable key* (Project Settings → API Keys).

## Desarrollo

```bash
npm install
npm run dev
```

Abre http://localhost:3000.

Stack: Next.js (App Router) · TypeScript · Tailwind CSS · Recharts · Supabase (Auth, Postgres, Storage).
