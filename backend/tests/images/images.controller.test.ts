import { describe, it, expect, beforeAll, afterAll, beforeEach } from "@jest/globals";
import { FastifyInstance } from "fastify";
import { buildTestApp } from "../helpers/app";
import { createReadStream } from "fs";
import path from "path";

// Mock do service de imagens
jest.mock('../../src/modules/images/service', () => ({
  uploadImage: jest.fn(),
  listUserImages: jest.fn(),
  getImage: jest.fn(),
  getImageUrl: jest.fn(),
  deleteImage: jest.fn(),
  linkImageToDocument: jest.fn(),
  unlinkImageFromDocument: jest.fn(),
  listDocumentImages: jest.fn(),
  updateImageInDocument: jest.fn(),
  reorderDocumentImages: jest.fn(),
  downloadDocumentImagesZip: jest.fn(),
}));

// Mock do Supabase
jest.mock('../../src/config/supabase', () => ({
  supabase: {
    storage: {
      from: jest.fn(() => ({
        getPublicUrl: jest.fn(() => ({
          data: { publicUrl: 'https://example.com/image.jpg' }
        })),
        download: jest.fn(() => ({
          data: new Blob(['fake image data'])
        }))
      }))
    }
  }
}));

// Mock do archiver
jest.mock('archiver', () => {
  const mockArchive = {
    pipe: jest.fn(),
    append: jest.fn(),
    finalize: jest.fn(),
    destroy: jest.fn()
  };
  return jest.fn(() => mockArchive);
});

import * as imageService from '../../src/modules/images/service';

describe("Images Controller", () => {
  let app: FastifyInstance;
  const userId = '550e8400-e29b-41d4-a716-446655440000';
  const imageId = '550e8400-e29b-41d4-a716-446655440001';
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

  describe("POST /images/upload", () => {
    it("deve fazer upload de uma imagem válida", async () => {
      const mockImage = {
        id: imageId,
        filename: 'test_image.jpg',
        original_filename: 'test.jpg',
        file_size: 1024,
        mime_type: 'image/jpeg',
        storage_path: 'images/test_image.jpg',
        owner_user_id: userId,
        compressed: true,
        created_at: new Date().toISOString()
      };

      (imageService.uploadImage as jest.Mock).mockResolvedValue(mockImage);

      // Simular arquivo multipart
      const FormData = require('form-data');
      const form = new FormData();
      form.append('file', Buffer.from('fake image data'), {
        filename: 'test.jpg',
        contentType: 'image/jpeg'
      });

      const response = await app.inject({
        method: 'POST',
        url: '/images/upload',
        payload: form,
        headers: form.getHeaders()
      });

      expect(response.statusCode).toBe(201);
      expect(JSON.parse(response.payload)).toEqual(mockImage);
      expect(imageService.uploadImage).toHaveBeenCalledWith(
        expect.any(Buffer),
        'test.jpg',
        'image/jpeg',
        userId
      );
    });

    it("deve rejeitar arquivo que não é imagem", async () => {
      const FormData = require('form-data');
      const form = new FormData();
      form.append('file', Buffer.from('fake pdf data'), {
        filename: 'document.pdf',
        contentType: 'application/pdf'
      });

      const response = await app.inject({
        method: 'POST',
        url: '/images/upload',
        payload: form,
        headers: form.getHeaders()
      });

      expect(response.statusCode).toBe(400);
      expect(JSON.parse(response.payload)).toEqual({
        error: "Arquivo deve ser uma imagem"
      });
    });

    it("deve rejeitar quando nenhum arquivo é enviado", async () => {
      const FormData = require('form-data');
      const form = new FormData();
      // Não adicionar nenhum arquivo ao form

      const response = await app.inject({
        method: 'POST',
        url: '/images/upload',
        payload: form,
        headers: form.getHeaders()
      });

      expect(response.statusCode).toBe(400);
      expect(JSON.parse(response.payload)).toEqual({
        error: "Nenhum arquivo enviado"
      });
    });
  });

  describe("GET /images", () => {
    it("deve listar imagens do usuário com URLs", async () => {
      const mockImages = [
        {
          id: imageId,
          filename: 'image1.jpg',
          original_filename: 'original1.jpg',
          file_size: 1024,
          mime_type: 'image/jpeg',
          storage_path: 'images/image1.jpg',
          owner_user_id: userId,
          compressed: true,
          created_at: new Date().toISOString()
        }
      ];

      (imageService.listUserImages as jest.Mock).mockResolvedValue(mockImages);

      const response = await app.inject({
        method: 'GET',
        url: '/images'
      });

      expect(response.statusCode).toBe(200);
      const result = JSON.parse(response.payload);
      expect(result).toHaveLength(1);
      expect(result[0]).toHaveProperty('url', 'https://example.com/image.jpg');
      expect(imageService.listUserImages).toHaveBeenCalledWith(userId, {
        limit: 20,
        offset: 0
      });
    });

    it("deve aplicar filtros na listagem", async () => {
      (imageService.listUserImages as jest.Mock).mockResolvedValue([]);

      const response = await app.inject({
        method: 'GET',
        url: '/images?format=jpeg&limit=10&offset=5'
      });

      expect(response.statusCode).toBe(200);
      expect(imageService.listUserImages).toHaveBeenCalledWith(userId, {
        format: 'jpeg',
        limit: 10,
        offset: 5
      });
    });
  });

  describe("GET /images/:id", () => {
    it("deve buscar uma imagem específica", async () => {
      const mockImage = {
        id: imageId,
        filename: 'test.jpg',
        storage_path: 'images/test.jpg',
        url: 'https://example.com/image.jpg'
      };

      (imageService.getImageUrl as jest.Mock).mockResolvedValue(mockImage);

      const response = await app.inject({
        method: 'GET',
        url: `/images/${imageId}`
      });

      expect(response.statusCode).toBe(200);
      expect(JSON.parse(response.payload)).toEqual(mockImage);
      expect(imageService.getImageUrl).toHaveBeenCalledWith(imageId, userId);
    });

    it("deve retornar 404 para imagem não encontrada", async () => {
      (imageService.getImageUrl as jest.Mock).mockRejectedValue(
        { statusCode: 404, message: "Imagem não encontrada" }
      );

      const response = await app.inject({
        method: 'GET',
        url: `/images/${imageId}`
      });

      expect(response.statusCode).toBe(404);
    });
  });

  describe("DELETE /images/:id", () => {
    it("deve remover uma imagem", async () => {
      (imageService.deleteImage as jest.Mock).mockResolvedValue(true);

      const response = await app.inject({
        method: 'DELETE',
        url: `/images/${imageId}`
      });

      expect(response.statusCode).toBe(204);
      expect(imageService.deleteImage).toHaveBeenCalledWith(imageId, userId);
    });

    it("deve retornar erro ao tentar remover imagem inexistente", async () => {
      (imageService.deleteImage as jest.Mock).mockRejectedValue(
        { statusCode: 404, message: "Imagem não encontrada" }
      );

      const response = await app.inject({
        method: 'DELETE',
        url: `/images/${imageId}`
      });

      expect(response.statusCode).toBe(404);
    });
  });

  describe("POST /documents/:documentId/images", () => {
    it("deve vincular imagem ao documento", async () => {
      const mockLink = {
        id: 'link-id',
        document_id: documentId,
        image_id: imageId,
        section_id: sectionId,
        n_global: 1,
        legenda: 'Imagem de teste'
      };

      (imageService.linkImageToDocument as jest.Mock).mockResolvedValue(mockLink);

      const response = await app.inject({
        method: 'POST',
        url: `/documents/${documentId}/images`,
        payload: {
          image_id: imageId,
          section_id: sectionId,
          legenda: 'Imagem de teste'
        }
      });

      expect(response.statusCode).toBe(201);
      expect(JSON.parse(response.payload)).toEqual(mockLink);
      expect(imageService.linkImageToDocument).toHaveBeenCalledWith(
        documentId,
        {
          image_id: imageId,
          section_id: sectionId,
          legenda: 'Imagem de teste'
        },
        userId
      );
    });

    it("deve validar dados de entrada", async () => {
      const response = await app.inject({
        method: 'POST',
        url: `/documents/${documentId}/images`,
        payload: {
          image_id: 'invalid-uuid'
        }
      });

      expect(response.statusCode).toBe(400);
      const result = JSON.parse(response.payload);
      expect(result).toHaveProperty('error');
    });
  });

  describe("GET /documents/:documentId/images", () => {
    it("deve listar imagens do documento", async () => {
      const mockImages = [
        {
          id: 'link-id',
          document_id: documentId,
          image_id: imageId,
          n_global: 1,
          legenda: 'Imagem 1',
          image: {
            id: imageId,
            filename: 'test.jpg',
            storage_path: 'images/test.jpg',
            url: 'https://example.com/image.jpg'
          }
        }
      ];

      (imageService.listDocumentImages as jest.Mock).mockResolvedValue(mockImages);

      const response = await app.inject({
        method: 'GET',
        url: `/documents/${documentId}/images`
      });

      expect(response.statusCode).toBe(200);
      expect(JSON.parse(response.payload)).toEqual(mockImages);
      expect(imageService.listDocumentImages).toHaveBeenCalledWith(
        documentId,
        userId,
        undefined
      );
    });

    it("deve filtrar por seção", async () => {
      (imageService.listDocumentImages as jest.Mock).mockResolvedValue([]);

      const response = await app.inject({
        method: 'GET',
        url: `/documents/${documentId}/images?section_id=${sectionId}`
      });

      expect(response.statusCode).toBe(200);
      expect(imageService.listDocumentImages).toHaveBeenCalledWith(
        documentId,
        userId,
        sectionId
      );
    });
  });

  describe("PATCH /documents/:documentId/images/:imageId", () => {
    it("deve atualizar metadados da imagem no documento", async () => {
      const mockUpdated = {
        id: 'link-id',
        document_id: documentId,
        image_id: imageId,
        legenda: 'Nova legenda',
        n_global: 2
      };

      (imageService.updateImageInDocument as jest.Mock).mockResolvedValue(mockUpdated);

      const response = await app.inject({
        method: 'PATCH',
        url: `/documents/${documentId}/images/${imageId}`,
        payload: {
          legenda: 'Nova legenda',
          n_global: 2
        }
      });

      expect(response.statusCode).toBe(200);
      expect(JSON.parse(response.payload)).toEqual(mockUpdated);
      expect(imageService.updateImageInDocument).toHaveBeenCalledWith(
        documentId,
        imageId,
        {
          legenda: 'Nova legenda',
          n_global: 2
        },
        userId
      );
    });
  });

  describe("DELETE /documents/:documentId/images/:imageId", () => {
    it("deve desvincular imagem do documento", async () => {
      (imageService.unlinkImageFromDocument as jest.Mock).mockResolvedValue(true);

      const response = await app.inject({
        method: 'DELETE',
        url: `/documents/${documentId}/images/${imageId}`
      });

      expect(response.statusCode).toBe(204);
      expect(imageService.unlinkImageFromDocument).toHaveBeenCalledWith(
        documentId,
        imageId,
        userId
      );
    });
  });

  describe("PUT /documents/:documentId/images/reorder", () => {
    it("deve reordenar imagens no documento", async () => {
      const reorderData = {
        images: [
          { image_id: imageId, n_global: 2 },
          { image_id: '550e8400-e29b-41d4-a716-446655440004', n_global: 1 }
        ]
      };

      (imageService.reorderDocumentImages as jest.Mock).mockResolvedValue(true);

      const response = await app.inject({
        method: 'PUT',
        url: `/documents/${documentId}/images/reorder`,
        payload: reorderData
      });

      expect(response.statusCode).toBe(200);
      expect(imageService.reorderDocumentImages).toHaveBeenCalledWith(
        documentId,
        reorderData,
        userId
      );
    });

    it("deve validar dados de reordenação", async () => {
      const response = await app.inject({
        method: 'PUT',
        url: `/documents/${documentId}/images/reorder`,
        payload: {
          images: [] // Array vazio deve falhar
        }
      });

      expect(response.statusCode).toBe(400);
      const result = JSON.parse(response.payload);
      expect(result).toHaveProperty('error');
    });
  });

  describe("GET /documents/:documentId/images/download", () => {
    it("deve gerar ZIP com imagens do documento", async () => {
      const mockZipData = {
        document_title: 'Documento Teste',
        images: [
          {
            filename: '001_test.jpg',
            storage_path: 'images/test.jpg',
            legenda: 'Imagem de teste'
          }
        ]
      };

      (imageService.downloadDocumentImagesZip as jest.Mock).mockResolvedValue(mockZipData);

      const response = await app.inject({
        method: 'GET',
        url: `/documents/${documentId}/images/download`
      });

      expect(response.statusCode).toBe(200);
      expect(response.headers['content-type']).toBe('application/zip');
      expect(response.headers['content-disposition']).toContain('attachment');
      expect(imageService.downloadDocumentImagesZip).toHaveBeenCalledWith(
        documentId,
        userId
      );
    });

    it("deve retornar erro quando documento não tem imagens", async () => {
      (imageService.downloadDocumentImagesZip as jest.Mock).mockRejectedValue(
        { statusCode: 404, message: "Nenhuma imagem encontrada no documento" }
      );

      const response = await app.inject({
        method: 'GET',
        url: `/documents/${documentId}/images/download`
      });

      expect(response.statusCode).toBe(404);
    });
  });
});