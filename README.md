
---

## 13) `/README.md`

```markdown
# LaudoFácil

Sistema completo para geração e gestão de laudos técnicos com interface web moderna e API robusta.

## 🚀 Funcionalidades

### ✅ Implementadas
- **Autenticação**: Sistema completo com Supabase Auth
- **Parâmetros**: Gestão de parâmetros globais com placeholders
- **Blocos de Texto**: Sistema de blocos reutilizáveis
- **Templates**: Modelos de laudo com estrutura recursiva
- **Documentos**: Criação e gestão de laudos a partir de templates
- **Seções**: Sistema hierárquico de seções e subseções
- **Imagens**: Upload, compactação automática e numeração global
- **Salvar como Template**: Conversão de documentos em novos templates
- **Exportação**: Geração de arquivos DOCX, ODT e PDF com sumário

## 🏗️ Arquitetura

### Backend (Fastify + TypeScript)
- **Framework**: Fastify com TypeScript
- **Banco de Dados**: Supabase (PostgreSQL)
- **Autenticação**: Supabase Auth
- **Testes**: Jest com cobertura completa (100+ testes)
- **Validação**: Zod schemas
- **Documentação**: Swagger/OpenAPI

### Frontend (Next.js + TypeScript)
- **Framework**: Next.js 14 com App Router
- **Estilização**: Tailwind CSS
- **Componentes**: Componentes reutilizáveis
- **Estado**: Context API
- **Formulários**: React Hook Form com validação

## 📁 Estrutura do Projeto

```
laudofacil/
├── backend/                 # API Fastify
│   ├── src/
│   │   ├── modules/        # Módulos da aplicação
│   │   │   ├── auth/       # Autenticação
│   │   │   ├── parameters/ # Parâmetros globais
│   │   │   ├── text_blocks/# Blocos de texto
│   │   │   ├── templates/  # Templates de laudo
│   │   │   ├── documents/  # Documentos/laudos
│   │   │   ├── images/     # Sistema de imagens
│   │   │   ├── export/     # Exportação de arquivos
│   │   │   └── admin/      # Administração
│   │   ├── config/         # Configurações
│   │   ├── middleware/     # Middlewares
│   │   ├── shared/         # Utilitários compartilhados
│   │   └── types/          # Tipos TypeScript
│   ├── tests/              # Testes automatizados
│   └── scripts/            # Scripts de seed
├── frontend/               # Interface Next.js
├── docs/                   # Documentação
├── seeds/                  # Dados iniciais
└── README.md
```

## 🧪 Testes

O projeto possui cobertura completa de testes:

- **Autenticação**: 6 testes
- **Parâmetros**: 8 testes
- **Blocos de Texto**: 7 testes
- **Templates**: 12 testes
- **Documentos**: 15 testes
- **Imagens**: 10 testes
- **Salvar como Template**: 8 testes
- **Exportação**: 7 testes

**Total**: 73+ testes automatizados

### Executar Testes

```bash
cd backend
npm test                    # Todos os testes
npm test -- --watch        # Modo watch
npm test -- --coverage     # Com cobertura
```

## 🚀 Como Executar

### Pré-requisitos
- Node.js 18+
- npm ou yarn
- Conta no Supabase

### Backend

```bash
cd backend
npm install
cp .env.example .env
# Configure as variáveis no .env
npm run dev
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## 📚 Documentação

- [Casos de Uso](docs/casos_de_uso.md)
- [Planejamento](docs/PLANEJAMENTO.md)
- [Procedimentos do Builder](docs/BUILDER_PROCEDURES.md)
- [Guia Rápido](docs/README_BUILDER_QUICKSTART.md)

## 🔧 Configuração

### Variáveis de Ambiente (Backend)

```env
SUPABASE_URL=sua_url_do_supabase
SUPABASE_ANON_KEY=sua_chave_anonima
SUPABASE_SERVICE_ROLE_KEY=sua_chave_de_servico
JWT_SECRET=seu_jwt_secret
PORT=3001
```

### Banco de Dados

O projeto utiliza Supabase com as seguintes tabelas principais:
- `parameters` - Parâmetros globais
- `text_blocks` - Blocos de texto
- `templates` - Templates de laudo
- `template_sections` - Seções dos templates
- `documents` - Documentos/laudos
- `document_sections` - Seções dos documentos
- `images` - Sistema de imagens

## 📦 Dependências Principais

### Backend
- `fastify` - Framework web
- `@supabase/supabase-js` - Cliente Supabase
- `zod` - Validação de schemas
- `sharp` - Processamento de imagens
- `docx` - Geração de documentos Word
- `pdf-lib` - Geração de PDFs

### Frontend
- `next` - Framework React
- `tailwindcss` - CSS utility-first
- `react-hook-form` - Formulários
- `@supabase/auth-helpers-nextjs` - Autenticação

## 🤝 Contribuição

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

## 👨‍💻 Autor

Desenvolvido com ❤️ por Arnedo

---

**Status do Projeto**: ✅ Versão 1.0 - Todas as funcionalidades principais implementadas e testadas
