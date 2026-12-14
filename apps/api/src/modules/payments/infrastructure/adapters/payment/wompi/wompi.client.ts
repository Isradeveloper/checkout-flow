import axios, { isAxiosError, type AxiosInstance } from 'axios';

import type { PaymentWompiCredentials } from '../../../../../../config/payment.config.js';

export const WOMPI_HTTP_TIMEOUT_MS = 15_000;

export type WompiApiErrorBody = {
  type?: string;
  reason?: string;
  messages?: Record<string, string[]>;
};

export type WompiApiEnvelope<T> = {
  data?: T;
  error?: WompiApiErrorBody;
};

export function formatWompiErrorDetail(
  status: number,
  body?: WompiApiErrorBody,
  rawResponse?: unknown,
): string {
  const parts: string[] = [`HTTP ${status}`];

  if (body?.type?.trim()) {
    parts.push(`type=${body.type.trim()}`);
  }
  if (body?.reason?.trim()) {
    parts.push(`reason=${body.reason.trim()}`);
  }
  if (body?.messages) {
    for (const [field, fieldMessages] of Object.entries(body.messages)) {
      for (const message of fieldMessages) {
        const trimmed = message.trim();
        if (trimmed) {
          parts.push(`${field}: ${trimmed}`);
        }
      }
    }
  }

  if (parts.length === 1 && rawResponse !== undefined) {
    try {
      parts.push(`body=${JSON.stringify(rawResponse)}`);
    } catch {
      parts.push('body=[unserializable]');
    }
  }

  return parts.join(' | ');
}

export class WompiRequestError extends Error {
  readonly body?: WompiApiErrorBody;
  readonly rawResponse?: unknown;

  constructor(
    readonly status: number,
    options?: { body?: WompiApiErrorBody; rawResponse?: unknown },
  ) {
    super(
      formatWompiErrorDetail(
        status,
        options?.body,
        options?.rawResponse,
      ),
    );
    this.name = 'WompiRequestError';
    this.body = options?.body;
    this.rawResponse = options?.rawResponse;
  }
}

function trimTrailingSlash(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, '');
}

export function createWompiAxiosInstance(
  credentials: PaymentWompiCredentials,
): AxiosInstance {
  return axios.create({
    baseURL: trimTrailingSlash(credentials.baseUrl),
    timeout: WOMPI_HTTP_TIMEOUT_MS,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${credentials.privateKey}`,
    },
  });
}

function toWompiRequestError(error: unknown): WompiRequestError {
  if (isAxiosError(error)) {
    const rawResponse = error.response?.data;
    const envelope = rawResponse as WompiApiEnvelope<unknown> | undefined;
    const body = envelope?.error;
    const status = error.response?.status ?? 0;

    return new WompiRequestError(status, { body, rawResponse });
  }

  if (error instanceof WompiRequestError) {
    return error;
  }

  return new WompiRequestError(0);
}

export type WompiHttpClient = {
  post: <T>(path: string, body: unknown) => Promise<WompiApiEnvelope<T>>;
  get: <T>(path: string) => Promise<WompiApiEnvelope<T>>;
};

export function createWompiHttpClient(
  credentials: PaymentWompiCredentials,
): WompiHttpClient {
  const api = createWompiAxiosInstance(credentials);

  return {
    async post<T>(path: string, body: unknown) {
      try {
        const { data } = await api.post<WompiApiEnvelope<T>>(path, body);
        return data ?? {};
      } catch (error) {
        throw toWompiRequestError(error);
      }
    },
    async get<T>(path: string) {
      try {
        const { data } = await api.get<WompiApiEnvelope<T>>(path);
        return data ?? {};
      } catch (error) {
        throw toWompiRequestError(error);
      }
    },
  };
}