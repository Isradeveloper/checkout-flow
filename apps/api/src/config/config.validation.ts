import Joi from 'joi';
import {
  PaymentGatewayMode,
  type PaymentGatewayMode as PaymentGatewayModeType,
} from './payment.config.js';

// Local dev loads variables from a `.env` file; in Docker/ECS they
// come from the process environment, so a missing file must not crash boot.
try {
  process.loadEnvFile();
} catch {
  // No .env file — rely on process.env (container / App Runner secrets).
}

export const envValidationSchema = Joi.object({
  DATABASE_URL: Joi.string().uri().required(),
  NODE_ENV: Joi.string().default('development'),

  // Payment
  PAYMENT_GATEWAY: Joi.string().valid(PaymentGatewayMode.STUB, PaymentGatewayMode.EXTERNAL_GATEWAY).required(),
  
  EXTERNAL_GATEWAY_PRIVATE_KEY: Joi.string().trim().empty('').optional(),
  EXTERNAL_GATEWAY_INTEGRITY_SECRET: Joi.string().trim().empty('').optional(),
  EXTERNAL_GATEWAY_EVENTS_SECRET: Joi.string().trim().empty('').optional(),
  EXTERNAL_GATEWAY_BASE_URL: Joi.string().uri().empty('').optional(),

  SWAGGER_API_URL: Joi.string().uri().empty('').optional(),
});

export interface EnvVars {
  DATABASE_URL: string;
  NODE_ENV: string;
  PAYMENT_GATEWAY: PaymentGatewayModeType;
  EXTERNAL_GATEWAY_PRIVATE_KEY?: string;
  EXTERNAL_GATEWAY_INTEGRITY_SECRET?: string;
  EXTERNAL_GATEWAY_EVENTS_SECRET?: string;
  EXTERNAL_GATEWAY_BASE_URL?: string;
  SWAGGER_API_URL?: string;
}

const validationResult = envValidationSchema.validate(process.env, {
  allowUnknown: true,
  stripUnknown: false,
});

if (validationResult.error) {
  throw new Error(
    `Config validation error: ${validationResult.error.message}`,
  );
}

export const envVars = validationResult.value as EnvVars;
