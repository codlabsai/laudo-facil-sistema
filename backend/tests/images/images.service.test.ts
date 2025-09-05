import { describe, it, expect, beforeEach, jest } from "@jest/globals";
import * as imageService from '../../src/modules/images/service';
import { AppError } from '../../src/utils/errors';

// Mock do repository
jest.mock('../../src/modules/images/repository', () => ({
  createImage: jest.fn(),
  readImage: jest.fn(),
  removeImage: jest.fn(),
  listUserImages: jest.fn(),
  linkImageToDocument: jest.fn(),
  unlinkImageFromDocument: jest.fn(),
  listDocumentImages: jest.fn(),
  updateImageInDocument: jest.fn(),
  reorderDocumentImages: jest.fn(),
  calculateNextGlobalNumber: jest.fn(),
  renumberImagesAfterRemoval: jest.fn(),
  readDocumentImage: jest.fn()
}));

// Mock do Supabase
const mockSupabaseQuery = {
  select: jest.fn().mockReturnThis(),
  eq: jest.fn().mockReturnThis(),
  single: jest.fn()
};

jest.mock('../../src/config/supabase', () => ({
  supabase: {
    storage: {
      from: jest.fn(() => ({
        upload: jest.fn(),
        remove: jest.fn(),
        getPublicUrl: jest.fn(() => ({
          data: { publicUrl: 'https://example.com/image.jpg' }
        })),
        download: jest.fn(() => ({
          data: new Blob(['fake image data'])
        }))
      }))
    },
    from: jest.fn(() => mockSupabaseQuery)
  }
}));

// Mock do Sharp
jest.mock('sharp', () => {
  const mockSharp = {
    resize: jest.fn().mockReturnThis(),
    jpeg: jest.fn().mockReturnThis(),
    png: jest.fn().mockReturnThis(),
    webp: jest.fn().mockReturnThis(),
    toBuffer: jest.fn()
  };
  return jest.fn(() => mockSharp);
});

import * as repo from '../../src/modules/images/repository';
import { supabase } from '../../src/config/supabase';
import sharp from 'sharp';

describe("Images Service", () => {
  const userId = '550e8400-e29b-41d4-a716-446655440000';
  const imageId = '550e8400-e29b-41d4-a716-446655440001';
  const documentId = '550e8400-e29b-41d4-a716-446655440002';
  const sectionId = '550e8400-e29b-41d4-a716-446655440003';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("uploadImage", () => {
    it("deve fazer upload de imagem pequena sem compactação", async () => {
      const file = Buffer.from('small image data');
      const originalFilename = 'test.jpg';
      const mimeType = 'image/jpeg';

      const mockCreatedImage = {
        id: imageId,
        filename: expect.any(String),
        original_filename: originalFilename,
        file_size: file.length,
        mime_type: mimeType,
        storage_path: expect.any(String),
        owner_user_id: userId,
        compressed: false
      };

      (supabase.storage.from as jest.Mock).mockReturnValue({
        upload: jest.fn().mockResolvedValue({ error: null })
      });
      
      (repo.createImage as jest.Mock).mockResolvedValue(mockCreatedImage);

      const result = await imageService.uploadImage(file, originalFilename, mimeType, userId);

      expect(result).toEqual(mockCreatedImage);
      expect(repo.createImage).toHaveBeenCalledWith({
        filename: expect.any(String),
        original_filename: originalFilename,
        file_size: file.length,
        mime_type: mimeType,
        storage_path: expect.any(String),
        owner_user_id: userId,
        compressed: false
      });
    });

    it("deve compactar imagem grande automaticamente", async () => {
      // Simular arquivo grande (> 50MB)
      const largeFile = Buffer.alloc(60 * 1024 * 1024, 'x'); // 60MB
      const originalFilename = 'large.jpg';
      const mimeType = 'image/jpeg';
      const compressedBuffer = Buffer.from('compressed image data');

      const mockSharpInstance = sharp() as any;
      mockSharpInstance.toBuffer.mockResolvedValue(compressedBuffer);

      (supabase.storage.from as jest.Mock).mockReturnValue({
        upload: jest.fn().mockResolvedValue({ error: null })
      });
      
      const mockCreatedImage = {
        id: imageId,
        filename: expect.any(String),
        original_filename: originalFilename,
        file_size: compressedBuffer.length,
        mime_type: mimeType,
        storage_path: expect.any(String),
        owner_user_id: userId,
        compressed: true
      };
      
      (repo.createImage as jest.Mock).mockResolvedValue(mockCreatedImage);

      const result = await imageService.uploadImage(largeFile, originalFilename, mimeType, userId);

      expect(result.compressed).toBe(true);
      expect(mockSharpInstance.resize).toHaveBeenCalledWith(2048, 2048, {
        fit: 'inside',
        withoutEnlargement: true
      });
      expect(mockSharpInstance.jpeg).toHaveBeenCalledWith({
        quality: 85,
        progressive: true
      });
    });

    it("deve rejeitar arquivo muito grande (>100MB)", async () => {
      const hugeFile = Buffer.alloc(110 * 1024 * 1024, 'x'); // 110MB
      const originalFilename = 'huge.jpg';
      const mimeType = 'image/jpeg';

      await expect(
        imageService.uploadImage(hugeFile, originalFilename, mimeType, userId)
      ).rejects.toThrow('Arquivo muito grande');
    });

    it("deve rejeitar tipo de arquivo não suportado", async () => {
      const file = Buffer.from('image data');
      const originalFilename = 'test.bmp';
      const mimeType = 'image/bmp';

      await expect(
        imageService.uploadImage(file, originalFilename, mimeType, userId)
      ).rejects.toThrow('Tipo de arquivo não suportado');
    });

    it("deve tratar erro no upload do Supabase", async () => {
      const file = Buffer.from('image data');
      const originalFilename = 'test.jpg';
      const mimeType = 'image/jpeg';

      (supabase.storage.from as jest.Mock).mockReturnValue({
        upload: jest.fn().mockResolvedValue({ 
          error: { message: 'Storage error' } 
        })
      });

      await expect(
        imageService.uploadImage(file, originalFilename, mimeType, userId)
      ).rejects.toThrow('Erro no upload: Storage error');
    });
  });

  describe("getImage", () => {
    it("deve buscar imagem do proprietário", async () => {
      const mockImage = {
        id: imageId,
        filename: 'test.jpg',
        owner_user_id: userId,
        storage_path: 'images/test.jpg'
      };

      (repo.readImage as jest.Mock).mockResolvedValue(mockImage);

      const result = await imageService.getImage(imageId, userId);

      expect(result).toEqual(mockImage);
      expect(repo.readImage).toHaveBeenCalledWith(imageId);
    });

    it("deve rejeitar acesso a imagem de outro usuário", async () => {
      const mockImage = {
        id: imageId,
        filename: 'test.jpg',
        owner_user_id: 'other-user-id',
        storage_path: 'images/test.jpg'
      };

      (repo.readImage as jest.Mock).mockResolvedValue(mockImage);

      await expect(
        imageService.getImage(imageId, userId)
      ).rejects.toThrow('Acesso negado');
    });

    it("deve retornar erro para imagem não encontrada", async () => {
      (repo.readImage as jest.Mock).mockResolvedValue(null);

      await expect(
        imageService.getImage(imageId, userId)
      ).rejects.toThrow('Imagem não encontrada');
    });
  });

  describe("linkImageToDocument", () => {
    it("deve vincular imagem ao documento com numeração automática", async () => {
      const linkData = {
        image_id: imageId,
        section_id: sectionId,
        legenda: 'Imagem de teste'
      };

      // Mock verificação de propriedade da imagem
      (repo.readImage as jest.Mock).mockResolvedValue({
        id: imageId,
        owner_user_id: userId
      });

      // Mock verificação de propriedade do documento
      mockSupabaseQuery.single.mockResolvedValue({
        data: { id: documentId, owner_user_id: userId }
      });

      // Mock cálculo do próximo número global
      (repo.calculateNextGlobalNumber as jest.Mock).mockResolvedValue(3);

      const mockLinkedImage = {
        id: 'link-id',
        document_id: documentId,
        image_id: imageId,
        section_id: sectionId,
        n_global: 3,
        legenda: 'Imagem de teste'
      };

      (repo.linkImageToDocument as jest.Mock).mockResolvedValue(mockLinkedImage);

      const result = await imageService.linkImageToDocument(documentId, linkData, userId);

      expect(result).toEqual(mockLinkedImage);
      expect(repo.calculateNextGlobalNumber).toHaveBeenCalledWith(documentId);
      expect(repo.linkImageToDocument).toHaveBeenCalledWith({
        document_id: documentId,
        image_id: imageId,
        section_id: sectionId,
        n_global: 3,
        legenda: 'Imagem de teste'
      });
    });

    it("deve usar numeração manual quando fornecida", async () => {
      const linkData = {
        image_id: imageId,
        section_id: sectionId,
        n_global: 5,
        legenda: 'Imagem numerada'
      };

      (repo.readImage as jest.Mock).mockResolvedValue({
        id: imageId,
        owner_user_id: userId
      });

      mockSupabaseQuery.single.mockResolvedValue({
        data: { id: documentId, owner_user_id: userId }
      });

      const mockLinkedImage = {
        id: 'link-id',
        document_id: documentId,
        image_id: imageId,
        section_id: sectionId,
        n_global: 5,
        legenda: 'Imagem numerada'
      };

      (repo.linkImageToDocument as jest.Mock).mockResolvedValue(mockLinkedImage);

      const result = await imageService.linkImageToDocument(documentId, linkData, userId);

      expect(result.n_global).toBe(5);
      expect(repo.calculateNextGlobalNumber).not.toHaveBeenCalled();
    });

    it("deve rejeitar vinculação de imagem de outro usuário", async () => {
      const linkData = {
        image_id: imageId,
        section_id: sectionId
      };

      (repo.readImage as jest.Mock).mockResolvedValue({
        id: imageId,
        owner_user_id: 'other-user-id'
      });

      await expect(
        imageService.linkImageToDocument(documentId, linkData, userId)
      ).rejects.toThrow('Imagem não encontrada');
    });
  });

  describe("reorderDocumentImages", () => {
    it("deve reordenar imagens no documento", async () => {
      const reorderData = {
        images: [
          { image_id: imageId, n_global: 2 },
          { image_id: 'other-image-id', n_global: 1 }
        ]
      };

      // Mock verificação de propriedade do documento
      mockSupabaseQuery.single.mockResolvedValue({
        data: { id: documentId, owner_user_id: userId }
      });

      (repo.reorderDocumentImages as jest.Mock).mockResolvedValue(true);

      const result = await imageService.reorderDocumentImages(documentId, reorderData, userId);

      expect(result).toBe(true);
      expect(repo.reorderDocumentImages).toHaveBeenCalledWith(documentId, reorderData.images);
    });

    it("deve rejeitar reordenação em documento de outro usuário", async () => {
      const reorderData = {
        images: [
          { image_id: imageId, n_global: 1 }
        ]
      };

      mockSupabaseQuery.single.mockResolvedValue({ data: null });

      await expect(
        imageService.reorderDocumentImages(documentId, reorderData, userId)
      ).rejects.toThrow('Documento não encontrado');
    });
  });

  describe("unlinkImageFromDocument", () => {
    it("deve desvincular imagem e renumerar as restantes", async () => {
      // Mock verificação de propriedade do documento
      mockSupabaseQuery.single.mockResolvedValue({
        data: { id: documentId, owner_user_id: userId }
      });

      // Mock busca da vinculação
      (repo.readDocumentImage as jest.Mock).mockResolvedValue({
        id: 'link-id',
        document_id: documentId,
        image_id: imageId,
        n_global: 2
      });

      (repo.unlinkImageFromDocument as jest.Mock).mockResolvedValue(true);
      (repo.renumberImagesAfterRemoval as jest.Mock).mockResolvedValue(true);

      const result = await imageService.unlinkImageFromDocument(documentId, imageId, userId);

      expect(result).toBe(true);
      expect(repo.unlinkImageFromDocument).toHaveBeenCalledWith(documentId, imageId);
      expect(repo.renumberImagesAfterRemoval).toHaveBeenCalledWith(documentId, 2);
    });
  });

  describe("downloadDocumentImagesZip", () => {
    it("deve preparar dados para ZIP com imagens ordenadas", async () => {
      // Mock verificação de propriedade do documento
      mockSupabaseQuery.single.mockResolvedValue({
        data: { titulo: 'Documento Teste' }
      });

      const mockImages = [
        {
          n_global: 1,
          legenda: 'Primeira imagem',
          image: {
            original_filename: 'img1.jpg',
            storage_path: 'images/img1.jpg'
          }
        },
        {
          n_global: 2,
          legenda: 'Segunda imagem',
          image: {
            original_filename: 'img2.png',
            storage_path: 'images/img2.png'
          }
        }
      ];

      (repo.listDocumentImages as jest.Mock).mockResolvedValue(mockImages);

      const result = await imageService.downloadDocumentImagesZip(documentId, userId);

      expect(result).toEqual({
        document_title: 'Documento Teste',
        images: [
          {
            filename: '001_img1.jpg',
            storage_path: 'images/img1.jpg',
            legenda: 'Primeira imagem'
          },
          {
            filename: '002_img2.png',
            storage_path: 'images/img2.png',
            legenda: 'Segunda imagem'
          }
        ]
      });
    });

    it("deve rejeitar download quando documento não tem imagens", async () => {
      mockSupabaseQuery.single.mockResolvedValue({
        data: { titulo: 'Documento Vazio' },
        error: null
      });

      (repo.listDocumentImages as jest.Mock).mockResolvedValue([] as any);

      await expect(
        imageService.downloadDocumentImagesZip(documentId, userId)
      ).rejects.toThrow('Nenhuma imagem encontrada no documento');
    });
  });
});