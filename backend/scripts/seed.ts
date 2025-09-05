
---

## 4) `/backend/scripts/seed.ts`

```ts
/** Seed script LaudoFácil (Supabase) — INTEGRAL */
import * as fs from "fs";
import * as path from "path";
import { createClient } from "@supabase/supabase-js";

type ParameterItem = {
  key: string;
  type: "text" | "date" | "number" | "boolean";
  label: string;
  scope: "global" | "usuario";
  locked: boolean;
};
type ParametersSeed = { parameters: ParameterItem[] };

type SectionSeed = { level: number; title: string; body?: string; children?: SectionSeed[] };
type TemplateSeed = { name: string; title: string; public: boolean; activated: boolean; sections: SectionSeed[] };

const ROOT = process.cwd();
const SEEDS_DIR = path.join(ROOT, "..", "seeds"); // espera /seeds na RAIZ do repo
const TEMPLATES_DIR = path.join(SEEDS_DIR, "templates");
const TEXTBLOCKS_DIR = path.join(SEEDS_DIR, "text_blocks");

function log(step: string, ...args: any[]) {
  console.log(`[seed:${step}]`, ...args);
}
function readJSON<T = any>(p: string): T {
  return JSON.parse(fs.readFileSync(p, "utf-8"));
}

async function upsertIfNotExists(
  client: ReturnType<typeof createClient>,
  table: string,
  uniqueCol: string,
  uniqueVal: any,
  payload: Record<string, any>
) {
  const { data: existing, error: findErr } = await client.from(table).select("id").eq(uniqueCol, uniqueVal).maybeSingle();
  if (findErr) throw findErr;
  if (existing?.id) {
    const { error: updErr } = await client.from(table).update(payload).eq("id", existing.id);
    if (updErr) throw updErr;
    return existing.id as string;
  } else {
    const { data, error: insErr } = await client.from(table).insert(payload).select("id").single();
    if (insErr) throw insErr;
    return data!.id as string;
  }
}

async function insertTemplateRecursive(
  client: ReturnType<typeof createClient>,
  templateId: string,
  sections: SectionSeed[],
  parentId: string | null = null,
  startOrder = 1
): Promise<number> {
  let order = startOrder;
  for (const s of sections) {
    const payload = {
      template_id: templateId,
      parent_id: parentId,
      nivel: s.level,
      titulo: s.title,
      descricao_base: s.body ?? "",
      ordem: order,
    };
    const { data, error } = await client.from("template_sections").insert(payload).select("id").single();
    if (error) throw error;
    const sectionId = data!.id as string;
    order++;
    if (s.children?.length) {
      order = await insertTemplateRecursive(client, templateId, s.children, sectionId, 1);
    }
  }
  return order;
}

async function main() {
  const SUPABASE_URL = process.env.SUPABASE_URL!;
  const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

  // 1) parameters.global.json
  const paramsFile = path.join(SEEDS_DIR, "parameters.global.json");
  if (fs.existsSync(paramsFile)) {
    const params = readJSON<ParametersSeed>(paramsFile).parameters;
    log("parameters", `found ${params.length}`);
    for (const p of params) {
      const payload = {
        chave: p.key,
        tipo: p.type,
        nome: p.label,
        escopo: p.scope,
        bloqueado: p.locked,
        valor: null,
        valor_ext: null,
      };
      const id = await upsertIfNotExists(supabase, "parameters", "chave", p.key, payload);
      log("parameters", p.key, "→", id);
    }
  } else log("parameters", "file not found");

  // 2) text blocks
  if (fs.existsSync(TEXTBLOCKS_DIR)) {
    const files = fs.readdirSync(TEXTBLOCKS_DIR).filter((f) => f.endsWith(".txt"));
    log("text_blocks", `found ${files.length}`);
    for (const f of files) {
      const content = fs.readFileSync(path.join(TEXTBLOCKS_DIR, f), "utf-8");
      const title = f.replace(".txt", "").replace(/_/g, " ");
      const payload = { titulo: title, conteudo: content, escopo: "global", owner_user_id: null };
      const id = await upsertIfNotExists(supabase, "text_blocks", "titulo", title, payload);
      log("text_blocks", title, "→", id);
    }
  } else log("text_blocks", "dir not found");

  // 3) templates
  if (fs.existsSync(TEMPLATES_DIR)) {
    const files = fs.readdirSync(TEMPLATES_DIR).filter((f) => f.endsWith(".json"));
    log("templates", `found ${files.length}`);
    for (const f of files) {
      const t = readJSON<TemplateSeed>(path.join(TEMPLATES_DIR, f));
      const basePayload = { nome: t.name, titulo: t.title, publico: false, ativado: false };
      const templateId = await upsertIfNotExists(supabase, "templates", "nome", t.name, basePayload);
      // limpa seções atuais e insere recursivamente
      await supabase.from("template_sections").delete().eq("template_id", templateId);
      if (t.sections?.length) await insertTemplateRecursive(supabase, templateId, t.sections, null, 1);
      log("templates", t.name, "sections seeded");
    }
  } else log("templates", "dir not found");

  log("done", "seed finished");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
