import Joi from 'joi';

process.loadEnvFile();

export const envValidationSchema = Joi.object({
  DATABASE_URL: Joi.string().uri().required(),
  NODE_ENV: Joi.string().default('development'),
});

interface EnvVars {
  DATABASE_URL: string;
  NODE_ENV: string;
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
