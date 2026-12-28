export function validateEnvironment(environment: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const required = ['DATABASE_URL', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'];

  for (const name of required) {
    if (!environment[name]?.trim()) {
      throw new Error(`${name} is required.`);
    }
  }

  if (environment.JWT_ACCESS_SECRET!.length < 32) {
    throw new Error('JWT_ACCESS_SECRET must be at least 32 characters long.');
  }
  if (environment.JWT_REFRESH_SECRET!.length < 32) {
    throw new Error('JWT_REFRESH_SECRET must be at least 32 characters long.');
  }
  if (environment.JWT_ACCESS_SECRET === environment.JWT_REFRESH_SECRET) {
    throw new Error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different.');
  }

  const port = Number(environment.PORT || 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
  }

  if (
    environment.CASH_ON_DELIVERY_ENABLED &&
    !['true', 'false'].includes(
      environment.CASH_ON_DELIVERY_ENABLED.toLowerCase(),
    )
  ) {
    throw new Error('CASH_ON_DELIVERY_ENABLED must be true or false.');
  }
  const deliveryFee = Number(environment.DELIVERY_FEE_INR || 0);
  if (!Number.isFinite(deliveryFee) || deliveryFee < 0) {
    throw new Error('DELIVERY_FEE_INR must be a non-negative number.');
  }
  const deliveryEstimateDays = Number(environment.DELIVERY_ESTIMATE_DAYS || 5);
  if (
    !Number.isInteger(deliveryEstimateDays) ||
    deliveryEstimateDays < 1 ||
    deliveryEstimateDays > 60
  ) {
    throw new Error('DELIVERY_ESTIMATE_DAYS must be between 1 and 60.');
  }
  if (
    environment.DELIVERY_SERVICEABLE_PINCODES &&
    environment.DELIVERY_SERVICEABLE_PINCODES
      .split(',')
      .some((pin) => !/^\d{6}$/.test(pin.trim()))
  ) {
    throw new Error(
      'DELIVERY_SERVICEABLE_PINCODES must be a comma-separated list of six-digit PIN codes.',
    );
  }

  const nodeEnvironment = environment.NODE_ENV || 'development';
  if (!['development', 'test', 'production'].includes(nodeEnvironment)) {
    throw new Error('NODE_ENV must be development, test, or production.');
  }

  if (Boolean(environment.RESEND_API_KEY?.trim()) !== Boolean(environment.EMAIL_FROM?.trim())) {
    throw new Error('Configure both RESEND_API_KEY and EMAIL_FROM to enable email verification.');
  }

  try {
    new URL(environment.DATABASE_URL!);
  } catch {
    throw new Error('DATABASE_URL must be a valid PostgreSQL connection URL.');
  }

  const corsOrigins = environment.CORS_ORIGINS?.trim();
  const frontendUrl = environment.FRONTEND_URL?.trim();
  if (corsOrigins) {
    for (const origin of corsOrigins.split(',')) {
      try {
        new URL(origin.trim());
      } catch {
        throw new Error('CORS_ORIGINS contains an invalid URL.');
      }
    }
  }
  if (frontendUrl) {
    try {
      new URL(frontendUrl);
    } catch {
      throw new Error('FRONTEND_URL must be a valid URL.');
    }
  }

  return environment;
}
