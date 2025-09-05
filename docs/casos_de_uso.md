# LaudoFácil — Casos de Uso (UC01–UC08) — INTEGRAL

> Versão: 1.0 • Stack: Next.js + TypeScript (frontend), Fastify + TypeScript (backend), Supabase (Auth + Postgres + Storage).
> Placeholders: `$chave$` (ex.: `$oficio_numero$`, `$data_per_ini$`, `$data_per_ini_ext$`).
> Exportação: **DOCX/ODT prioritário**, PDF depois. Imagens: **compactar > 50 MB**, **rejeitar > 100 MB**. Flags por documento: `flag_usa_cabecalho`, `flag_usa_rodape`.

## Atores
- **Usuário padrão**: cria/edita seus laudos e cria modelos **privados**.
- **Administrador**: tudo do padrão + **dashboard** e **publicação** de modelos (torna públicos).

## Regras gerais
- Todo **laudo** pertence ao **owner_user_id** (criador).
- **Parâmetros** vinculados a modelos não podem ser deletados; desvincular antes.
- **Modelos** com laudos associados não podem ser alterados/deletados; versionar.
- **Imagens**: numeração **global** por documento; renumeração automática.
- **Cabeçalho/Rodapé**: parametrizações (UC02) + flags por documento (UC04).

---

## UC01 — Autenticação (Login/Cadastro)
**Campos:** nome, email (único), senha, confirmação; **tipoUsuario (oculto)**: `padrao|admin` (default `padrao`).  
**Fluxo:** cadastro → login → redireciona (admin→dashboard | padrao→meus laudos).  
**Dados:** Supabase `auth.users` + `profiles(id, nome, tipo_usuario)`.  
**Endpoints:** `POST /auth/signup`, `POST /auth/login`, `GET /me`, `PATCH /profiles/:id` (admin).  
**Regras:** `tipoUsuario` controlado pelo backend; e-mail único.  
**Testes:** cria `padrao`; login ok/falha; admin promove/demove.

---

## UC02 — Parâmetros & Blocos de Texto
**Parâmetros:** nome, tipo(`texto|data|numero|boolean`), **chave** (única), descrição, escopo(`global|usuario`), owner, bloqueado, valor, valor_ext.  
**Data por extenso:** se `tipo=data`, criar/atualizar automaticamente `*_ext` (PT-BR).  
**Blocos de texto:** `text_blocks(titulo, conteudo≤10k, escopo, owner)`; **validar placeholders** existentes.  
**Vínculo com modelos:** `template_parameters`.  
**Regras:** não deletar parâmetro vinculado; desvincular antes.  
**Endpoints:** CRUD `/parameters`, CRUD `/text-blocks`, `GET/POST/DELETE /templates/:id/parameters`.  
**Testes:** cria `*_ext`; recalcula ao editar; bloqueio de deleção com vínculo; valida placeholders.

---

## UC03 — Modelos de Laudo (Templates)
**Modelo:** `templates(nome, titulo, publico, ativado, owner)`; **padrão = privado**.  
**Seções (árvore 1..5):** `template_sections(nivel, titulo, descricao_base, ordem, parent_id)`; **recursivo**.  
**Regras:** nível 1..5; ativar com ≥1 tópico; **publicar** só **admin**; bloqueio se laudos vinculados (versionar).  
**Endpoints:** CRUD `/templates`, CRUD recursivo `/templates/:id/sections`, `POST /templates/:id/activate`, `POST /templates/:id/publish`.  
**Testes:** nível inválido; ativação sem tópico; reordenação consistente; restrição de publicação.

---

## UC04 — Laudo (Documents)
**Documento:** `documents(titulo, publico, status, template_id_origem, flag_usa_cabecalho, flag_usa_rodape, owner)`; `status: rascunho|em_edicao|pronto_para_exportar|encerrado`.  
**Seções:** `document_sections(nivel, titulo, descricao, ordem, parent_id)` (recursivo).  
**Fluxo:** novo → (opcional) escolher **modelo ativo** → copiar árvore (opcional copiar descrições) → preencher parâmetros/blocos → ativar.  
**Endpoints:** `POST /documents (fromTemplate?)`, CRUD recursivo `/documents/:id/sections`, `POST /documents/:id/insert-text-block`, `POST /documents/:id/activate`.  
**Testes:** copiar de modelo público/privado; merge de placeholders; reordenação preserva hierarquia.

---

## UC05 — Imagens
**Campos:** arquivo(jpeg/jpg/png), legenda, **n_global** (int controlado), document_id, section_id.  
**Regras:** **compactar >50MB**, **rejeitar >100MB**; carrossel; **numeração global**; renumeração automática ao reordenar/excluir; redimensionamento opcional; download em zip.  
**Dados:** `images(...)`, `document_images(document_id, section_id, image_id, n_global, legenda)`.  
**Endpoints:** `POST /images/upload`, `GET /documents/:id/images`, `POST /documents/:id/images/link`, `PATCH /documents/:id/images/reorder`, `DELETE /documents/:id/images/:imageId`.  
**Testes:** compactação/rejeição; renumeração correta; carrossel por documento.

---

## UC06 — Salvar Laudo como Modelo
**Fluxo:** ação → define `nome/titulo` → cria `template + template_sections` a partir do laudo → nasce **desativado** (privado); **admin** pode publicar.  
**Endpoints:** `POST /documents/:id/convert-to-template`, `POST /templates/:id/publish` (admin).  
**Testes:** cópia fiel; publicação restrita.

---

## UC07 — Exportação (DOCX/ODT/PDF)
**Prioridade:** **DOCX/ODT** primeiro; **PDF** depois.  
**Pré-condições:** documento `pronto_para_exportar`; aplicar `flag_usa_cabecalho/rodape`.  
**Campos:** `nome_arquivo`, `formato(docx|odt|pdf)`.  
**Regras:** **sumário** (níveis 1..5), **cabeçalho/rodapé** parametrizados, **numeração global de figuras**, preencher `qtd_paginas` e `qtd_imagens` para Encerramento.  
**Endpoints:** `POST /documents/:id/export` → retorna arquivo/URL + registra em `exports`.  
**Testes:** bloqueio se status inválido; sumário e numeração corretos; cabeçalho/rodapé aplicados.

---

## UC08 — Dashboard (Admin)
**Filtros:** intervalo data, usuário, tipo de modelo, status.  
**Indicadores:** laudos por status/tipo; modelos públicos×privados; usuários ativos/logados; ações em usuários.  
**Endpoints:** `GET /admin/metrics`, `GET /admin/users`, `PATCH /admin/users/:id`, `GET /admin/models`, `GET /admin/documents?filters`.  
**Testes:** acesso restrito; agregações corretas.

---
