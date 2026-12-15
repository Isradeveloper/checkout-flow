import { PaymentProviderCode } from '@checkout-flow/catalog';

export const PaymentGatewayMode = {
  STUB: 'stub',
  EXTERNAL_GATEWAY: 'external_gateway',
} as const;

export type PaymentGatewayMode =
  (typeof PaymentGatewayMode)[keyof typeof PaymentGatewayMode];

export type PaymentExternalGatewayCredentials = {
  privateKey: string;
  integritySecret: string;
  eventsSecret: string | null;
  baseUrl: string;
};

export type PaymentConfig = {
  requestedMode: PaymentGatewayMode;
  mode: PaymentGatewayMode;
  externalGateway: PaymentExternalGatewayCredentials | null;
  fallbackReason: string | null;
};

export const PAYMENT_CONFIG = Symbol('PAYMENT_CONFIG');

export type PaymentEnvInput = {
  PAYMENT_GATEWAY: PaymentGatewayMode;
  EXTERNAL_GATEWAY_PRIVATE_KEY?: string;
  EXTERNAL_GATEWAY_INTEGRITY_SECRET?: string;
  EXTERNAL_GATEWAY_EVENTS_SECRET?: string;
  EXTERNAL_GATEWAY_BASE_URL?: string;
};

function normalizeEnv(value?: string): string | null {
  const normalized = value?.trim();
  return normalized || null;
}

function resolveExternalGatewayCredentials(
  env: PaymentEnvInput,
): PaymentExternalGatewayCredentials | null {
  const privateKey = normalizeEnv(env.EXTERNAL_GATEWAY_PRIVATE_KEY);
  const integritySecret = normalizeEnv(env.EXTERNAL_GATEWAY_INTEGRITY_SECRET);
  const baseUrl = normalizeEnv(env.EXTERNAL_GATEWAY_BASE_URL);

  if (!privateKey || !integritySecret || !baseUrl) {
    return null;
  }

  return {
    privateKey,
    integritySecret,
    eventsSecret: normalizeEnv(env.EXTERNAL_GATEWAY_EVENTS_SECRET),
    baseUrl,
  };
}

export function resolvePaymentConfig(
  env: PaymentEnvInput,
): PaymentConfig {
  const requestedMode = env.PAYMENT_GATEWAY;

  if (requestedMode === PaymentGatewayMode.STUB) {
    return {
      requestedMode,
      mode: PaymentGatewayMode.STUB,
      externalGateway: null,
      fallbackReason: null,
    };
  }

  const externalGateway = resolveExternalGatewayCredentials(env);

  if (!externalGateway) {
    return {
      requestedMode,
      mode: PaymentGatewayMode.STUB,
      externalGateway: null,
      fallbackReason:
        'Missing required ExternalGateway configuration: private key, integrity secret or base URL.',
    };
  }

  return {
    requestedMode,
    mode: PaymentGatewayMode.EXTERNAL_GATEWAY,
    externalGateway,
    fallbackReason: null,
  };
}

export function resolvePaymentProviderCode(
  mode: PaymentGatewayMode,
): (typeof PaymentProviderCode)[keyof typeof PaymentProviderCode] {
  switch (mode) {
    case PaymentGatewayMode.EXTERNAL_GATEWAY:
      return PaymentProviderCode.EXTERNAL_GATEWAY;
    case PaymentGatewayMode.STUB:
      return PaymentProviderCode.FAKE;
    default: {
      const exhaustiveCheck: never = mode;
      throw new Error(`Unsupported payment gateway mode: ${exhaustiveCheck}`);
    }
  }
}
