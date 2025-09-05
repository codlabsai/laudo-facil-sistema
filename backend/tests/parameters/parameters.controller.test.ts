import { FastifyInstance } from 'fastify';
import { buildTestApp } from '../helpers/app';
import * as ParametersService from '../../src/modules/parameters/service';

// Mock do ParametersService
jest.mock('../../src/modules/parameters/service');

describe('Parameters Controller', () => {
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
    
    // Mock das funções do ParametersService
    (ParametersService.create as jest.Mock).mockResolvedValue({
      id: 'mock-id',
      nome: 'Test Parameter',
      tipo: 'texto',
      chave: 'test_key',
      descricao: 'A test parameter',
      escopo: 'usuario',
      owner_user_id: 'mock-user-id',
      bloqueado: false,
      valor: 'test-value',
      valor_ext: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });

    (ParametersService.list as jest.Mock).mockResolvedValue([
      {
        id: 'param1',
        chave: 'key1',
        valor: 'value1',
        escopo: 'usuario',
        owner_user_id: 'mock-user-id',
        bloqueado: false,
        valor_ext: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
    ]);

    (ParametersService.read as jest.Mock).mockResolvedValue({
      id: 'mock-id',
      chave: 'test-key',
      valor: 'test-value',
      escopo: 'usuario',
      owner_user_id: 'mock-user-id',
      bloqueado: false,
      valor_ext: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });

    (ParametersService.update as jest.Mock).mockResolvedValue({
      id: 'mock-id',
      chave: 'test-key',
      valor: 'updated-value',
      escopo: 'usuario',
      owner_user_id: 'mock-user-id',
      bloqueado: false,
      valor_ext: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });

    (ParametersService.remove as jest.Mock).mockResolvedValue(true);
  });

  it('should create a new parameter', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/parameters',
      headers: {
        'content-type': 'application/json'
      },
      payload: {
        nome: 'Test Parameter',
        tipo: 'texto',
        chave: 'test_key',
        descricao: 'A test parameter',
        escopo: 'usuario',
        valor: 'test-value'
      }
    });

    expect(response.statusCode).toBe(201);
    const body = JSON.parse(response.body);
    expect(body.success).toBe(true);
    expect(body.data).toHaveProperty('id');
    expect(body.data.chave).toBe('test_key');
    expect(body.data.valor).toBe('test-value');
  });

  it('should list parameters', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/parameters'
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data).toHaveLength(1);
  });

  it('should get parameter by id', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/parameters/mock-id'
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.success).toBe(true);
    expect(body.data.id).toBe('mock-id');
  });

  it('should return 404 for non-existent parameter', async () => {
    (ParametersService.read as jest.Mock).mockResolvedValue(null);
    
    const response = await app.inject({
      method: 'GET',
      url: '/parameters/non-existent-id'
    });

    expect(response.statusCode).toBe(404);
  });

  it('should update parameter', async () => {
    const response = await app.inject({
      method: 'PATCH',
      url: '/parameters/mock-id',
      headers: {
        'content-type': 'application/json'
      },
      payload: {
        valor: 'updated-value'
      }
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.success).toBe(true);
    expect(body.data.valor).toBe('updated-value');
  });

  it('should return 404 when updating non-existent parameter', async () => {
    (ParametersService.update as jest.Mock).mockResolvedValue(null);
    
    const response = await app.inject({
      method: 'PATCH',
      url: '/parameters/non-existent-id',
      headers: {
        'content-type': 'application/json'
      },
      payload: {
        valor: 'updated-value'
      }
    });

    expect(response.statusCode).toBe(404);
  });

  it('should delete parameter', async () => {
    const response = await app.inject({
      method: 'DELETE',
      url: '/parameters/mock-id'
    });

    expect(response.statusCode).toBe(204);
  });

  it('should return 404 when deleting non-existent parameter', async () => {
    (ParametersService.remove as jest.Mock).mockResolvedValue(false);
    
    const response = await app.inject({
      method: 'DELETE',
      url: '/parameters/non-existent-id'
    });

    expect(response.statusCode).toBe(404);
  });
});