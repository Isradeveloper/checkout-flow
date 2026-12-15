import axios, { isAxiosError, type AxiosInstance } from 'axios';

import type { PaymentExternalGatewayCredentials } from '../../../../../../config/payment.config.js';

export const EXTERNAL_GATEWAY_HTTP_TIMEOUT_MS = 15_000;

export type ExternalGatewayApiErrorBody = {
  type?: string;
  reason?: string;
  messages?: Record<string, string[]>;
};

export type ExternalGatewayApiEnvelope<T> = {
  data?: T;
  error?: ExternalGatewayApiErrorBody;
};

export function formatExternalGatewayErrorDetail(
  status: number,
  body?: ExternalGatewayApiErrorBody,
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

export class ExternalGatewayRequestError extends Error {
  readonly body?: ExternalGatewayApiErrorBody;
  readonly rawResponse?: unknown;

  constructor(
    readonly status: number,
    options?: { body?: ExternalGatewayApiErrorBody; rawResponse?: unknown },
  ) {
    super(
      formatExternalGatewayErrorDetail(
        status,
        options?.body,
        options?.rawResponse,
      ),
    );
    this.name = 'ExternalGatewayRequestError';
    this.body = options?.body;
    this.rawResponse = options?.rawResponse;
  }
}

function trimTrailingSlash(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, '');
}

export function createExternalGatewayAxiosInstance(
  credentials: PaymentExternalGatewayCredentials,
): AxiosInstance {
  return axios.create({
    baseURL: trimTrailingSlash(credentials.baseUrl),
    timeout: EXTERNAL_GATEWAY_HTTP_TIMEOUT_MS,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${credentials.privateKey}`,
    },
  });
}

function toExternalGatewayRequestError(error: unknown): ExternalGatewayRequestError {
  if (isAxiosError(error)) {
    const rawResponse = error.response?.data;
    const envelope = rawResponse as ExternalGatewayApiEnvelope<unknown> | undefined;
    const body = envelope?.error;
    const status = error.response?.status ?? 0;

    return new ExternalGatewayRequestError(status, { body, rawResponse });
  }

  if (error instanceof ExternalGatewayRequestError) {
    return error;
  }

  return new ExternalGatewayRequestError(0);
}

export type ExternalGatewayHttpClient = {
  post: <T>(path: string, body: unknown) => Promise<ExternalGatewayApiEnvelope<T>>;
  get: <T>(path: string) => Promise<ExternalGatewayApiEnvelope<T>>;
};

export function createExternalGatewayHttpClient(
  credentials: PaymentExternalGatewayCredentials,
): ExternalGatewayHttpClient {
  const api = createExternalGatewayAxiosInstance(credentials);

  return {
    async post<T>(path: string, body: unknown) {
      try {
        const { data } = await api.post<ExternalGatewayApiEnvelope<T>>(path, body);
        return data ?? {};
      } catch (error) {
        throw toExternalGatewayRequestError(error);
      }
    },
    async get<T>(path: string) {
      try {
        const { data } = await api.get<ExternalGatewayApiEnvelope<T>>(path);
        return data ?? {};
      } catch (error) {
        throw toExternalGatewayRequestError(error);
      }
    },
  };
}