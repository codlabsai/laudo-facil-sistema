import { FastifyInstance } from 'fastify';
import { buildTestApp } from '../helpers/app';
import * as TextBlocksService from '../../src/modules/text_blocks/service';

// Mock do TextBlocksService
jest.mock('../../src/modules/text_blocks/service');

describe('Text Blocks Controller', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildTestApp({ disableAuth: true, mockUserId: 'mock-user-id' });
  }, 30000);

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Mock das funções do TextBlocksService
    (TextBlocksService.create as jest.Mock).mockResolvedValue({
      id: 'mock-id',
      titulo: 'Test Block',
      conteudo: 'Test content',
      escopo: 'usuario',
      owner_user_id: 'mock-user-id',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });

    (TextBlocksService.list as jest.Mock).mockResolvedValue([
      {
        id: 'block1',
        titulo: 'Block 1',
        conteudo: 'Content 1',
        escopo: 'usuario',
        owner_user_id: 'mock-user-id',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
    ]);

    (TextBlocksService.read as jest.Mock).mockResolvedValue({
      id: 'mock-id',
      titulo: 'Test Block',
      conteudo: 'Test content',
      escopo: 'usuario',
      owner_user_id: 'mock-user-id',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });

    (TextBlocksService.update as jest.Mock).mockResolvedValue({
      id: 'mock-id',
      titulo: 'Updated Block',
      conteudo: 'Updated content',
      escopo: 'usuario',
      owner_user_id: 'mock-user-id',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });

    (TextBlocksService.remove as jest.Mock).mockResolvedValue(true);
  });

  it('should create a new text block', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/text-blocks',
      headers: {
        'content-type': 'application/json'
      },
      payload: {
        titulo: 'Test Block',
        conteudo: 'Test content',
        escopo: 'usuario'
      }
    });

    expect(response.statusCode).toBe(201);
    const body = JSON.parse(response.body);
    expect(body.success).toBe(true);
    expect(body.data).toHaveProperty('id');
    expect(body.data.titulo).toBe('Test Block');
    expect(body.data.conteudo).toBe('Test content');
  });

  it('should list text blocks', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/text-blocks'
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data).toHaveLength(1);
  });

  it('should get text block by id', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/text-blocks/mock-id'
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.success).toBe(true);
    expect(body.data.id).toBe('mock-id');
  });

  it('should return 404 for non-existent text block', async () => {
    (TextBlocksService.read as jest.Mock).mockResolvedValue(null);
    
    const response = await app.inject({
      method: 'GET',
      url: '/text-blocks/non-existent-id'
    });

    expect(response.statusCode).toBe(404);
  });

  it('should update text block', async () => {
    const response = await app.inject({
      method: 'PATCH',
      url: '/text-blocks/mock-id',
      headers: {
        'content-type': 'application/json'
      },
      payload: {
        titulo: 'Updated Block',
        conteudo: 'Updated content'
      }
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.success).toBe(true);
    expect(body.data.titulo).toBe('Updated Block');
    expect(body.data.conteudo).toBe('Updated content');
  });

  it('should return 404 when updating non-existent text block', async () => {
    (TextBlocksService.update as jest.Mock).mockResolvedValue(null);
    
    const response = await app.inject({
      method: 'PATCH',
      url: '/text-blocks/non-existent-id',
      headers: {
        'content-type': 'application/json'
      },
      payload: {
        titulo: 'Updated Block'
      }
    });

    expect(response.statusCode).toBe(404);
  });

  it('should delete text block', async () => {
    const response = await app.inject({
      method: 'DELETE',
      url: '/text-blocks/mock-id'
    });

    expect(response.statusCode).toBe(204);
  });

  it('should return 404 when deleting non-existent text block', async () => {
    (TextBlocksService.remove as jest.Mock).mockResolvedValue(false);
    
    const response = await app.inject({
      method: 'DELETE',
      url: '/text-blocks/non-existent-id'
    });

    expect(response.statusCode).toBe(404);
  });
});