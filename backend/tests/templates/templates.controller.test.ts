import { describe, it, expect, beforeAll, afterAll, beforeEach } from "@jest/globals";
import { FastifyInstance } from "fastify";
import { buildTestApp } from "../helpers/app";

// Mock do service de templates
jest.mock('../../src/modules/templates/service', () => ({
  list: jest.fn(),
  create: jest.fn(),
  read: jest.fn(),
  readWithSections: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
  activate: jest.fn(),
  publish: jest.fn(),
  listSections: jest.fn(),
  createSection: jest.fn(),
  readSection: jest.fn(),
  updateSection: jest.fn(),
  removeSection: jest.fn(),
  reorderSections: jest.fn(),
}));

import * as templateService from '../../src/modules/templates/service';

describe("Templates Controller", () => {
  let app: FastifyInstance;
  const userId = 'test-user-123';
  const templateId = 'test-template-123';
  const sectionId = 'test-section-123';

  beforeAll(async () => {
    app = await buildTestApp({ 
      disableAuth: true,
      mockUserId: userId,
      mockUserEmail: 'test@example.com'
    });
    await app.ready();
  }, 30000);

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("Templates", () => {
    describe("GET /templates", () => {
      it("deve listar templates", async () => {
        const mockTemplates = [
          {
            id: templateId,
            nome: "Template Teste",
            descricao: "Descrição do template",
            publico: true,
            ativado: true,
            owner_user_id: userId
          }
        ];

        (templateService.list as jest.Mock).mockResolvedValue(mockTemplates);

        const response = await app.inject({
          method: "GET",
          url: "/templates"
        });

        expect(response.statusCode).toBe(200);
        const body = JSON.parse(response.body);
        expect(body.data).toEqual(mockTemplates);
      });
    });

    describe("POST /templates", () => {
      it("deve criar template", async () => {
         const templateData = {
           nome: "Novo Template",
           titulo: "Título do Novo Template"
         };

        const mockCreatedTemplate = {
          id: templateId,
          ...templateData,
          publico: false,
          ativado: false,
          owner_user_id: userId
        };

        (templateService.create as jest.Mock).mockResolvedValue(mockCreatedTemplate);

        const response = await app.inject({
          method: "POST",
          url: "/templates",
          payload: templateData
        });

        expect(response.statusCode).toBe(201);
        const body = JSON.parse(response.body);
        expect(body.data).toEqual(mockCreatedTemplate);
      });
    });

    describe("GET /templates/:id", () => {
      it("deve buscar template por ID", async () => {
        const mockTemplate = {
          id: templateId,
          nome: "Template Teste",
          descricao: "Descrição do template",
          publico: true,
          ativado: true,
          owner_user_id: userId
        };

        (templateService.read as jest.Mock).mockResolvedValue(mockTemplate);

        const response = await app.inject({
          method: "GET",
          url: `/templates/${templateId}`
        });

        expect(response.statusCode).toBe(200);
        const body = JSON.parse(response.body);
        expect(body.data).toEqual(mockTemplate);
      });
    });

    describe("PATCH /templates/:id", () => {
      it("deve atualizar template", async () => {
        const updateData = {
          nome: "Template Atualizado",
          descricao: "Nova descrição"
        };

        const mockUpdatedTemplate = {
          id: templateId,
          ...updateData,
          publico: false,
          ativado: false,
          owner_user_id: userId
        };

        (templateService.update as jest.Mock).mockResolvedValue(mockUpdatedTemplate);

        const response = await app.inject({
          method: "PATCH",
          url: `/templates/${templateId}`,
          payload: updateData
        });

        expect(response.statusCode).toBe(200);
        const body = JSON.parse(response.body);
        expect(body.data).toEqual(mockUpdatedTemplate);
      });
    });

    describe("DELETE /templates/:id", () => {
      it("deve deletar template", async () => {
        (templateService.remove as jest.Mock).mockResolvedValue(true);

        const response = await app.inject({
          method: "DELETE",
          url: `/templates/${templateId}`
        });

        expect(response.statusCode).toBe(204);
      });
    });

    describe("PATCH /templates/:id/activate", () => {
      it("deve ativar template", async () => {
        const mockActivatedTemplate = {
          id: templateId,
          nome: "Template Teste",
          ativado: true,
          owner_user_id: userId
        };

        (templateService.activate as jest.Mock).mockResolvedValue(mockActivatedTemplate);

        const response = await app.inject({
          method: "PATCH",
          url: `/templates/${templateId}/activate`,
          payload: { ativado: true }
        });

        expect(response.statusCode).toBe(200);
        const body = JSON.parse(response.body);
        expect(body.data).toEqual(mockActivatedTemplate);
      });
    });
  });

  describe("Template Sections", () => {
    describe("POST /templates/:templateId/sections", () => {
      it("deve criar seção de nível 1", async () => {
        const sectionData = {
          titulo: "Seção Principal",
          conteudo: "Conteúdo da seção",
          nivel: 1,
          ordem: 1
        };

        const mockCreatedSection = {
          id: sectionId,
          template_id: templateId,
          ...sectionData
        };

        (templateService.createSection as jest.Mock).mockResolvedValue(mockCreatedSection);

        const response = await app.inject({
          method: "POST",
          url: `/templates/${templateId}/sections`,
          payload: sectionData
        });

        expect(response.statusCode).toBe(201);
        const body = JSON.parse(response.body);
        expect(body.data).toEqual(mockCreatedSection);
      });
    });

    describe("GET /templates/:templateId/sections", () => {
      it("deve listar seções do template", async () => {
        const mockSections = [
          {
            id: sectionId,
            template_id: templateId,
            titulo: "Seção Principal",
            conteudo: "Conteúdo da seção",
            nivel: 1,
            ordem: 1
          }
        ];

        (templateService.listSections as jest.Mock).mockResolvedValue(mockSections);

        const response = await app.inject({
          method: "GET",
          url: `/templates/${templateId}/sections`
        });

        expect(response.statusCode).toBe(200);
        const body = JSON.parse(response.body);
        expect(body.data).toEqual(mockSections);
      });
    });
  });
});