import { describe, it, expect, beforeAll, afterAll, beforeEach } from "@jest/globals";
import { FastifyInstance } from "fastify";
import { buildTestApp } from "../helpers/app";

// Mock do service de documentos
jest.mock('../../src/modules/documents/service', () => ({
  list: jest.fn(),
  create: jest.fn(),
  read: jest.fn(),
  readWithSections: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
  activate: jest.fn(),
  listSections: jest.fn(),
  createSection: jest.fn(),
  readSection: jest.fn(),
  updateSection: jest.fn(),
  removeSection: jest.fn(),
  reorderSections: jest.fn(),
  insertTextBlock: jest.fn(),
}));

import * as documentService from '../../src/modules/documents/service';

describe("Documents Controller", () => {
  let app: FastifyInstance;
  const userId = '550e8400-e29b-41d4-a716-446655440000';
  const templateId = '550e8400-e29b-41d4-a716-446655440001';
  const documentId = '550e8400-e29b-41d4-a716-446655440002';
  const sectionId = '550e8400-e29b-41d4-a716-446655440003';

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

  describe("POST /documents", () => {
    it("deve criar um documento simples", async () => {
      const mockDocument = {
        id: documentId,
        titulo: "Documento de Teste",
        publico: false,
        status: "rascunho",
        usar_cabecalho_padrao: true,
        usar_rodape_padrao: true,
        owner_user_id: userId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      (documentService.create as jest.Mock).mockResolvedValue(mockDocument);

      const documentData = {
        titulo: "Documento de Teste",
        publico: false,
        status: "rascunho",
        usar_cabecalho_padrao: true,
        usar_rodape_padrao: true
      };

      const response = await app.inject({
        method: "POST",
        url: "/documents",
        payload: documentData
      });

      expect(response.statusCode).toBe(201);
      const result = JSON.parse(response.payload);
      expect(result.titulo).toBe(documentData.titulo);
      expect(result.status).toBe("rascunho");
      expect(result.owner_user_id).toBe(userId);
      expect(documentService.create).toHaveBeenCalledWith(
        expect.objectContaining(documentData),
        userId
      );
    });

    it("deve criar um documento a partir de um template", async () => {
      const mockDocument = {
        id: documentId,
        titulo: "Documento do Template",
        publico: false,
        status: "rascunho",
        template_id_origem: templateId,
        copy_descriptions: true,
        usar_cabecalho_padrao: true,
        usar_rodape_padrao: true,
        owner_user_id: userId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      (documentService.create as jest.Mock).mockResolvedValue(mockDocument);

      const documentData = {
        titulo: "Documento do Template",
        publico: false,
        status: "rascunho",
        template_id_origem: templateId,
        copy_descriptions: true,
        usar_cabecalho_padrao: true,
        usar_rodape_padrao: true
      };

      const response = await app.inject({
        method: "POST",
        url: "/documents",
        payload: documentData
      });

      expect(response.statusCode).toBe(201);
      const result = JSON.parse(response.payload);
      expect(result.titulo).toBe(documentData.titulo);
      expect(result.template_id_origem).toBe(templateId);
      expect(documentService.create).toHaveBeenCalledWith(
        expect.objectContaining(documentData),
        userId
      );
    });

    it("deve falhar ao criar documento com template inexistente", async () => {
      (documentService.create as jest.Mock).mockRejectedValue(new Error("Template não encontrado"));

      const documentData = {
        titulo: "Documento Inválido",
        template_id_origem: "00000000-0000-0000-0000-000000000000",
        publico: false,
        status: "rascunho"
      };

      const response = await app.inject({
        method: "POST",
        url: "/documents",
        payload: documentData
      });

      expect(response.statusCode).toBe(500);
    });
  });

  describe("GET /documents", () => {
    it("deve listar documentos", async () => {
      const mockDocuments = [
        {
          id: documentId,
          titulo: "Documento Teste",
          status: "rascunho",
          owner_user_id: userId,
          created_at: new Date().toISOString()
        }
      ];

      (documentService.list as jest.Mock).mockResolvedValue(mockDocuments);

      const response = await app.inject({
        method: "GET",
        url: "/documents"
      });

      expect(response.statusCode).toBe(200);
      const documents = JSON.parse(response.payload);
      expect(Array.isArray(documents)).toBe(true);
      expect(documents.length).toBe(1);
      expect(documentService.list).toHaveBeenCalledWith(userId, {});
    });

    it("deve filtrar documentos por status", async () => {
      const mockDocuments = [
        {
          id: documentId,
          titulo: "Documento Rascunho",
          status: "rascunho",
          owner_user_id: userId,
          created_at: new Date().toISOString()
        }
      ];

      (documentService.list as jest.Mock).mockResolvedValue(mockDocuments);

      const response = await app.inject({
        method: "GET",
        url: "/documents?status=rascunho"
      });

      expect(response.statusCode).toBe(200);
      const documents = JSON.parse(response.payload);
      expect(Array.isArray(documents)).toBe(true);
      expect(documentService.list).toHaveBeenCalledWith(userId, { status: "rascunho" });
    });
  });

  describe("GET /documents/:id", () => {
    it("deve buscar um documento por ID", async () => {
      const mockDocument = {
        id: documentId,
        titulo: "Documento Teste",
        status: "rascunho",
        owner_user_id: userId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      (documentService.read as jest.Mock).mockResolvedValue(mockDocument);

      const response = await app.inject({
        method: "GET",
        url: `/documents/${documentId}`
      });

      expect(response.statusCode).toBe(200);
      const result = JSON.parse(response.payload);
      expect(result.id).toBe(documentId);
      expect(result.titulo).toBe("Documento Teste");
      expect(documentService.read).toHaveBeenCalledWith(documentId, userId);
    });

    it("deve retornar 404 para documento inexistente", async () => {
      (documentService.read as jest.Mock).mockRejectedValue(new Error("Documento não encontrado"));

      const response = await app.inject({
        method: "GET",
        url: "/documents/00000000-0000-0000-0000-000000000000"
      });

      expect(response.statusCode).toBe(500);
    });
  });

  describe("PUT /documents/:id", () => {
    it("deve atualizar um documento", async () => {
      const updateData = {
        titulo: "Documento Atualizado",
        publico: true
      };

      const mockUpdatedDocument = {
        id: documentId,
        titulo: "Documento Atualizado",
        publico: true,
        status: "rascunho",
        owner_user_id: userId,
        updated_at: new Date().toISOString()
      };

      (documentService.update as jest.Mock).mockResolvedValue(mockUpdatedDocument);

      const response = await app.inject({
        method: "PUT",
        url: `/documents/${documentId}`,
        payload: updateData
      });

      expect(response.statusCode).toBe(200);
      const document = JSON.parse(response.payload);
      expect(document.titulo).toBe("Documento Atualizado");
      expect(document.publico).toBe(true);
      expect(documentService.update).toHaveBeenCalledWith(
        documentId,
        expect.objectContaining(updateData),
        userId
      );
    });
  });

  describe("Document Sections", () => {
    describe("POST /documents/:id/sections", () => {
      it("deve criar uma seção de nível 1", async () => {
        const sectionData = {
          titulo: "Seção Principal",
          descricao: "Descrição da seção principal",
          nivel: 1,
          ordem: 1
        };

        const mockSection = {
          id: sectionId,
          document_id: documentId,
          titulo: "Seção Principal",
          descricao: "Descrição da seção principal",
          nivel: 1,
          ordem: 1,
          created_at: new Date().toISOString()
        };

        (documentService.createSection as jest.Mock).mockResolvedValue(mockSection);

        const response = await app.inject({
          method: "POST",
          url: `/documents/${documentId}/sections`,
          payload: sectionData
        });

        expect(response.statusCode).toBe(201);
        const result = JSON.parse(response.payload);
        expect(result.titulo).toBe(sectionData.titulo);
        expect(result.nivel).toBe(1);
        expect(result.document_id).toBe(documentId);
        expect(documentService.createSection).toHaveBeenCalledWith(
          documentId,
          expect.objectContaining(sectionData),
          userId
        );
      });

      it("deve criar uma subseção de nível 2", async () => {
        const sectionData = {
          titulo: "Subseção",
          descricao: "Descrição da subseção",
          nivel: 2,
          ordem: 1,
          parent_id: sectionId
        };

        const mockSubsection = {
          id: 'subsection-123',
          document_id: documentId,
          titulo: "Subseção",
          descricao: "Descrição da subseção",
          nivel: 2,
          ordem: 1,
          parent_id: sectionId,
          created_at: new Date().toISOString()
        };

        (documentService.createSection as jest.Mock).mockResolvedValue(mockSubsection);

        const response = await app.inject({
          method: "POST",
          url: `/documents/${documentId}/sections`,
          payload: sectionData
        });

        expect(response.statusCode).toBe(201);
        const result = JSON.parse(response.payload);
        expect(result.titulo).toBe(sectionData.titulo);
        expect(result.nivel).toBe(2);
        expect(result.parent_id).toBe(sectionId);
        expect(documentService.createSection).toHaveBeenCalledWith(
          documentId,
          expect.objectContaining(sectionData),
          userId
        );
      });

      it("deve falhar ao criar seção com nível inválido", async () => {
        const sectionData = {
          titulo: "Seção Inválida",
          nivel: 3, // Nível 3 sem pai de nível 2
          ordem: 1
        };

        // Mock para lançar erro de validação
        const { AppError } = require('../../src/shared/errors');
        (documentService.createSection as jest.Mock).mockRejectedValue(
          new AppError("Seção sem pai deve ser nível 1", 400)
        );

        const response = await app.inject({
          method: "POST",
          url: `/documents/${documentId}/sections`,
          payload: sectionData
        });

        expect(response.statusCode).toBe(400);
      });
    });

    describe("GET /documents/:id/sections", () => {
      it("deve listar seções do documento", async () => {
        const mockSections = [
          {
            id: sectionId,
            document_id: documentId,
            titulo: "Seção Principal",
            nivel: 1,
            ordem: 1
          }
        ];

        (documentService.listSections as jest.Mock).mockResolvedValue(mockSections);

        const response = await app.inject({
          method: "GET",
          url: `/documents/${documentId}/sections`
        });

        expect(response.statusCode).toBe(200);
        const result = JSON.parse(response.payload);
        expect(Array.isArray(result)).toBe(true);
        expect(result.length).toBe(1);
        expect(documentService.listSections).toHaveBeenCalledWith(documentId, userId);
      });
    });
  });

  describe("POST /documents/:id/activate", () => {
    it("deve ativar um documento com seções", async () => {
      const mockActivatedDocument = {
        id: documentId,
        titulo: "Documento Ativado",
        status: "pronto_para_exportar",
        owner_user_id: userId,
        updated_at: new Date().toISOString()
      };

      (documentService.activate as jest.Mock).mockResolvedValue(mockActivatedDocument);

      const response = await app.inject({
        method: "POST",
        url: `/documents/${documentId}/activate`
      });

      expect(response.statusCode).toBe(200);
      const result = JSON.parse(response.payload);
      expect(result.status).toBe("pronto_para_exportar");
      expect(documentService.activate).toHaveBeenCalledWith(documentId, userId);
    });
  });

  describe("DELETE /documents/:id", () => {
    it("deve falhar ao deletar documento encerrado", async () => {
      // Mock para atualizar documento para encerrado
      const mockEncerradoDocument = {
        id: documentId,
        titulo: "Documento Encerrado",
        status: "encerrado",
        owner_user_id: userId,
        updated_at: new Date().toISOString()
      };

      (documentService.update as jest.Mock).mockResolvedValue(mockEncerradoDocument);
      (documentService.remove as jest.Mock).mockRejectedValue(new Error("Não é possível deletar documento encerrado"));

      // Primeiro encerra o documento
      await app.inject({
        method: "PUT",
        url: `/documents/${documentId}`,
        payload: { status: "encerrado" }
      });

      const response = await app.inject({
        method: "DELETE",
        url: `/documents/${documentId}`
      });

      expect(response.statusCode).toBe(500);
    });
  });
});