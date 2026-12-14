import { PaymentProviderCode } from '@checkout-flow/catalog';

export const PaymentGatewayMode = {
  STUB: 'stub',
  WOMPI: 'wompi',
} as const;

export type PaymentGatewayMode =
  (typeof PaymentGatewayMode)[keyof typeof PaymentGatewayMode];

export type PaymentWompiCredentials = {
  privateKey: string;
  integritySecret: string;
  eventsSecret: string | null;
  baseUrl: string;
};

export type PaymentConfig = {
  requestedMode: PaymentGatewayMode;
  mode: PaymentGatewayMode;
  wompi: PaymentWompiCredentials | null;
  fallbackReason: string | null;
};

export const PAYMENT_CONFIG = Symbol('PAYMENT_CONFIG');

export type PaymentEnvInput = {
  PAYMENT_GATEWAY: PaymentGatewayMode;
  WOMPI_PRIVATE_KEY?: string;
  WOMPI_INTEGRITY_SECRET?: string;
  WOMPI_EVENTS_SECRET?: string;
  WOMPI_BASE_URL?: string;
};

function normalizeEnv(value?: string): string | null {
  const normalized = value?.trim();
  return normalized || null;
}

function resolveWompiCredentials(
  env: PaymentEnvInput,
): PaymentWompiCredentials | null {
  const privateKey = normalizeEnv(env.WOMPI_PRIVATE_KEY);
  const integritySecret = normalizeEnv(env.WOMPI_INTEGRITY_SECRET);
  const baseUrl = normalizeEnv(env.WOMPI_BASE_URL);

  if (!privateKey || !integritySecret || !baseUrl) {
    return null;
  }

  return {
    privateKey,
    integritySecret,
    eventsSecret: normalizeEnv(env.WOMPI_EVENTS_SECRET),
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
      wompi: null,
      fallbackReason: null,
    };
  }

  const wompi = resolveWompiCredentials(env);

  if (!wompi) {
    return {
      requestedMode,
      mode: PaymentGatewayMode.STUB,
      wompi: null,
      fallbackReason:
        'Missing required Wompi configuration: private key, integrity secret or base URL.',
    };
  }

  return {
    requestedMode,
    mode: PaymentGatewayMode.WOMPI,
    wompi,
    fallbackReason: null,
  };
}

export function resolvePaymentProviderCode(
  mode: PaymentGatewayMode,
): (typeof PaymentProviderCode)[keyof typeof PaymentProviderCode] {
  switch (mode) {
    case PaymentGatewayMode.WOMPI:
      return PaymentProviderCode.WOMPI;
    case PaymentGatewayMode.STUB:
      return PaymentProviderCode.FAKE;
    default: {
      const exhaustiveCheck: never = mode;
      throw new Error(`Unsupported payment gateway mode: ${exhaustiveCheck}`);
    }
  }
}
