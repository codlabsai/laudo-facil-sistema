import { describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import { buildTestApp } from '../helpers/app';
import { FastifyInstance } from 'fastify';

// Mock do Supabase
jest.mock('../../src/config/supabase', () => ({
  supabase: {
    from: jest.fn(),
    auth: {
      admin: {
        createUser: jest.fn()
      }
    }
  }
}));

// Mock do service de save-template
jest.mock('../../src/modules/documents/save-template.service', () => ({
  saveDocumentAsTemplate: jest.fn(),
  listTemplatesFromDocuments: jest.fn()
}));

import * as saveTemplateService from '../../src/modules/documents/save-template.service';

describe('Save Document as Template', () => {
  let app: FastifyInstance;
  const userId = '550e8400-e29b-41d4-a716-446655440000';
  const documentId = '550e8400-e29b-41d4-a716-446655440001';
  const templateId = '550e8400-e29b-41d4-a716-446655440002';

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

  describe('POST /documents/:id/save-as-template', () => {
    it('deve converter documento em template com sucesso', async () => {
      const mockTemplate = {
        id: templateId,
        nome: 'Template de Teste',
        titulo: 'Template Criado a Partir de Documento',
        sections_copied: 2
      };

      (saveTemplateService.saveDocumentAsTemplate as jest.Mock).mockResolvedValue({
        template_id: templateId,
        nome: 'Template de Teste',
        titulo: 'Template Criado a Partir de Documento',
        sections_copied: 2,
        message: '2 seções copiadas com sucesso'
      });

      const response = await app.inject({
        method: 'POST',
        url: `/documents/${documentId}/save-as-template`,
        headers: {
          authorization: `Bearer mock-token-${userId}`
        },
        payload: {
          nome: 'Template de Teste',
          titulo: 'Template Criado a Partir de Documento',
          copy_descriptions: true
        }
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.payload);
      
      expect(body.template_id).toBeDefined();
      expect(body.nome).toBe('Template de Teste');
      expect(body.titulo).toBe('Template Criado a Partir de Documento');
      expect(body.sections_copied).toBe(2);
      expect(body.message).toContain('2 seções copiadas');

      expect(saveTemplateService.saveDocumentAsTemplate).toHaveBeenCalledWith(
          documentId,
          {
            nome: 'Template de Teste',
            titulo: 'Template Criado a Partir de Documento',
            copy_descriptions: true
          },
          userId
        );
    });

    it('deve copiar seções com estrutura hierárquica correta', async () => {
      (saveTemplateService.saveDocumentAsTemplate as jest.Mock).mockResolvedValue({
        template_id: templateId,
        nome: 'Template Hierárquico',
        titulo: 'Template com Seções Hierárquicas',
        sections_copied: 2,
        message: '2 seções copiadas com sucesso'
      });

      const response = await app.inject({
        method: 'POST',
        url: `/documents/${documentId}/save-as-template`,
        headers: {
          authorization: `Bearer mock-token-${userId}`
        },
        payload: {
          nome: 'Template Hierárquico',
          titulo: 'Template com Seções Hierárquicas',
          copy_descriptions: true
        }
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.payload);
      expect(body.sections_copied).toBe(2);

      expect(saveTemplateService.saveDocumentAsTemplate).toHaveBeenCalledWith(
          documentId,
          {
            nome: 'Template Hierárquico',
            titulo: 'Template com Seções Hierárquicas',
            copy_descriptions: true
          },
          userId
        );
    });

    it('deve converter sem copiar descrições quando copy_descriptions=false', async () => {
      (saveTemplateService.saveDocumentAsTemplate as jest.Mock).mockResolvedValue({
        template_id: templateId,
        nome: 'Template Sem Descrições',
        titulo: 'Template Sem Descrições',
        sections_copied: 2,
        message: '2 seções copiadas sem descrições'
      });

      const response = await app.inject({
        method: 'POST',
        url: `/documents/${documentId}/save-as-template`,
        headers: {
          authorization: `Bearer mock-token-${userId}`
        },
        payload: {
          nome: 'Template Sem Descrições',
          titulo: 'Template Sem Descrições',
          copy_descriptions: false
        }
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.payload);
      expect(body.sections_copied).toBe(2);

      expect(saveTemplateService.saveDocumentAsTemplate).toHaveBeenCalledWith(
          documentId,
          expect.objectContaining({ copy_descriptions: false }),
          userId
        );
    });

    it('deve falhar ao tentar converter documento inexistente', async () => {
      (saveTemplateService.saveDocumentAsTemplate as jest.Mock).mockRejectedValue(
        new Error('Documento não encontrado')
      );

      const response = await app.inject({
        method: 'POST',
        url: '/documents/00000000-0000-0000-0000-000000000000/save-as-template',
        headers: {
          authorization: `Bearer mock-token-${userId}`
        },
        payload: {
          nome: 'template-inexistente',
          titulo: 'Template Inexistente',
          copy_descriptions: true
        }
      });

      expect(response.statusCode).toBe(500);
    });

    it('deve falhar ao tentar converter documento de outro usuário', async () => {
      (saveTemplateService.saveDocumentAsTemplate as jest.Mock).mockRejectedValue(
        new Error('Apenas o proprietário pode converter o documento em template')
      );

      const otherUserId = '550e8400-e29b-41d4-a716-446655440005';
      const response = await app.inject({
        method: 'POST',
        url: `/documents/${documentId}/save-as-template`,
        headers: {
          authorization: `Bearer mock-token-${otherUserId}`
        },
        payload: {
          nome: 'template-nao-autorizado',
          titulo: 'Template Não Autorizado',
          copy_descriptions: true
        }
      });

      expect(response.statusCode).toBe(500);
    });

    it('deve falhar ao tentar converter documento em rascunho', async () => {
      (saveTemplateService.saveDocumentAsTemplate as jest.Mock).mockRejectedValue(
        new Error('Não é possível converter documento em rascunho para template')
      );

      const response = await app.inject({
        method: 'POST',
        url: `/documents/${documentId}/save-as-template`,
        headers: {
          authorization: `Bearer mock-token-${userId}`
        },
        payload: {
          nome: 'template-rascunho',
          titulo: 'Template de Rascunho',
          copy_descriptions: true
        }
      });

      expect(response.statusCode).toBe(500);
    });

    it('deve falhar ao tentar converter documento sem seções', async () => {
      (saveTemplateService.saveDocumentAsTemplate as jest.Mock).mockRejectedValue(
        new Error('Documento deve ter pelo menos uma seção para ser convertido em template')
      );

      const response = await app.inject({
        method: 'POST',
        url: `/documents/${documentId}/save-as-template`,
        headers: {
          authorization: `Bearer mock-token-${userId}`
        },
        payload: {
          nome: 'template-sem-secoes',
          titulo: 'Template Sem Seções',
          copy_descriptions: true
        }
      });

      expect(response.statusCode).toBe(500);
    });

    it('deve validar dados de entrada', async () => {
      const response = await app.inject({
        method: 'POST',
        url: `/documents/${documentId}/save-as-template`,
        headers: {
          authorization: `Bearer mock-token-${userId}`
        },
        payload: {
          // nome missing
          titulo: 'Template Inválido',
          copy_descriptions: true
        }
      });

      expect(response.statusCode).toBe(400);
    });
  });
});