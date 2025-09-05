
---

## 2) `/backend/src/index.ts`

```ts
import Fastify from "fastify";
import multipart from "@fastify/multipart";
import cors from "@fastify/cors";

import { authRoutes } from "./modules/auth/routes";
import { registerParametersRoutes } from "./modules/parameters/routes";
import { registerTextBlocksRoutes } from "./modules/text_blocks/routes";
import { registerTemplatesRoutes } from "./modules/templates/routes";
import { registerDocumentsRoutes } from "./modules/documents/routes";
import { registerImagesRoutes } from "./modules/images/routes";
import { registerAdminRoutes } from "./modules/admin/routes";
import { registerExportRoutes } from "./modules/export/routes";
import { registerAIRoutes } from "./modules/ai/routes";

const app = Fastify({ logger: true });

async function main() {
  await app.register(cors, { origin: true, credentials: true });
  await app.register(multipart);

  app.get("/health", async () => ({ ok: true }));

  await app.register(authRoutes);
  registerParametersRoutes(app);
  registerTextBlocksRoutes(app);
  registerTemplatesRoutes(app);
  registerDocumentsRoutes(app);
  registerImagesRoutes(app);
  registerAdminRoutes(app);
  registerExportRoutes(app);
  registerAIRoutes(app);

  const port = Number(process.env.PORT || 4000);
  const host = "0.0.0.0";
  await app.listen({ port, host });
}

main().catch((err) => {
  app.log.error(err);
  process.exit(1);
});
