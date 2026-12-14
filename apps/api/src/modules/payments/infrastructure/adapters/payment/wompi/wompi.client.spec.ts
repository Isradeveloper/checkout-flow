import axios from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  WOMPI_HTTP_TIMEOUT_MS,
  createWompiAxiosInstance,
  createWompiHttpClient,
  formatWompiErrorDetail,
  WompiRequestError,
} from './wompi.client.js';

const credentials = {
  privateKey: 'prv_test',
  integritySecret: 'secret',
  eventsSecret: null,
  baseUrl: 'https://sandbox.test/v1///',
};

vi.mock('axios', () => {
  const post = vi.fn();
  const get = vi.fn();
  return {
    default: {
      create: vi.fn(() => ({ post, get })),
      isAxiosError: (e: unknown) =>
        typeof e === 'object' && e !== null && (e as { isAxiosError?: boolean }).isAxiosError === true,
    },
    isAxiosError: (e: unknown) =>
      typeof e === 'object' && e !== null && (e as { isAxiosError?: boolean }).isAxiosError === true,
    __mock: { post, get },
  };
});

const mockedAxios = axios as unknown as {
  create: ReturnType<typeof vi.fn>;
};
const mockInstance = () =>
  (mockedAxios.create.mock.results[0]?.value ?? {}) as {
    post: ReturnType<typeof vi.fn>;
    get: ReturnType<typeof vi.fn>;
  };

describe('formatWompiErrorDetail', () => {
  it('includes type, reason and field messages', () => {
    const detail = formatWompiErrorDetail(422, {
      type: 'INPUT_VALIDATION_ERROR',
      reason: 'duplicate',
      messages: { reference: ['  ya usada  ', ' '] },
    });
    expect(detail).toContain('type=INPUT_VALIDATION_ERROR');
    expect(detail).toContain('reason=duplicate');
    expect(detail).toContain('reference: ya usada');
  });

  it('falls back to JSON body and unserializable marker', () => {
    expect(formatWompiErrorDetail(500, undefined, { a: 1 })).toContain('body={"a":1}');
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    expect(formatWompiErrorDetail(500, undefined, circular)).toContain('body=[unserializable]');
  });

  it('exposes status/body/raw on WompiRequestError', () => {
    const error = new WompiRequestError(404, { body: { type: 'NOT_FOUND' }, rawResponse: { x: 1 } });
    expect(error.status).toBe(404);
    expect(error.body?.type).toBe('NOT_FOUND');
    expect(error.rawResponse).toEqual({ x: 1 });
    expect(error.name).toBe('WompiRequestError');
  });
});

describe('createWompiAxiosInstance', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('trims trailing slashes and sets timeout/auth header', () => {
    createWompiAxiosInstance(credentials);
    expect(mockedAxios.create).toHaveBeenCalledWith({
      baseURL: 'https://sandbox.test/v1',
      timeout: WOMPI_HTTP_TIMEOUT_MS,
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer prv_test',
      },
    });
    expect(WOMPI_HTTP_TIMEOUT_MS).toBe(15_000);
  });
});

describe('createWompiHttpClient', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('post returns envelope data', async () => {
    const client = createWompiHttpClient(credentials);
    const instance = mockInstance();
    instance.post.mockResolvedValue({ data: { data: { id: '1' } } });

    await expect(client.post('/transactions', { a: 1 })).resolves.toEqual({ data: { id: '1' } });
    expect(instance.post).toHaveBeenCalledWith('/transactions', { a: 1 });
  });

  it('post returns {} when response has no data', async () => {
    const client = createWompiHttpClient(credentials);
    mockInstance().post.mockResolvedValue({ data: undefined });
    await expect(client.post('/x', {})).resolves.toEqual({});
  });

  it('get returns envelope data', async () => {
    const client = createWompiHttpClient(credentials);
    const instance = mockInstance();
    instance.get.mockResolvedValue({ data: { data: { id: '2' } } });
    await expect(client.get('/transactions/2')).resolves.toEqual({ data: { id: '2' } });
  });

  it('maps axios errors to WompiRequestError with status/body', async () => {
    const client = createWompiHttpClient(credentials);
    const axiosError = {
      isAxiosError: true,
      response: {
        status: 422,
        data: { error: { type: 'VALIDATION', messages: { ref: ['dup'] } } },
      },
    };
    mockInstance().post.mockRejectedValue(axiosError);

    await expect(client.post('/transactions', {})).rejects.toMatchObject({
      status: 422,
      body: { type: 'VALIDATION', messages: { ref: ['dup'] } },
    });
  });

  it('maps axios errors without response to status 0', async () => {
    const client = createWompiHttpClient(credentials);
    mockInstance().get.mockRejectedValue({ isAxiosError: true, response: undefined });

    await expect(client.get('/x')).rejects.toMatchObject({ status: 0 });
  });

  it('passes through WompiRequestError untouched', async () => {
    const client = createWompiHttpClient(credentials);
    const original = new WompiRequestError(418);
    mockInstance().post.mockRejectedValue(original);

    await expect(client.post('/x', {})).rejects.toBe(original);
  });

  it('wraps unknown errors as status 0', async () => {
    const client = createWompiHttpClient(credentials);
    mockInstance().post.mockRejectedValue(new Error('boom'));

    await expect(client.post('/x', {})).rejects.toMatchObject({ status: 0 });
  });
});
