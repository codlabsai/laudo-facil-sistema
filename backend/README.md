# LaudoFácil — Backend Starter (Fastify + TypeScript)

- Fastify + CORS + Multipart
- Camadas: routes → controller → service → repository → dto (Zod)
- Supabase client em `src/config/supabase.ts`
- Utils: `mergePlaceholders`, `dateToExtensoPTBR`
- Middleware: `ensureAuth` (stub)

## Rodar
```bash
cd backend
npm install
npm run dev
