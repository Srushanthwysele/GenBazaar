import { ArgumentsHost, Logger, UnauthorizedException } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { DatabaseUnavailableExceptionFilter } from './database-unavailable.filter';

describe('DatabaseUnavailableExceptionFilter', () => {
  const response = {};
  const reply = jest.fn();
  const adapterHost = {
    httpAdapter: {
      reply,
      isHeadersSent: jest.fn().mockReturnValue(false),
    },
  } as unknown as HttpAdapterHost;
  const host = {
    getArgByIndex: (index: number) => (index === 1 ? response : {}),
    switchToHttp: () => ({
      getResponse: () => response,
      getRequest: () => ({ url: '/api/v1/auth/login' }),
    }),
  } as unknown as ArgumentsHost;
  let filter: DatabaseUnavailableExceptionFilter;

  beforeEach(() => {
    jest.clearAllMocks();
    filter = new DatabaseUnavailableExceptionFilter(adapterHost);
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('returns 503 for Prisma database-connectivity failures', () => {
    const error = Object.assign(new Error('internal database endpoint'), {
      code: 'P1001',
    });

    filter.catch(error, host);

    expect(reply).toHaveBeenCalledWith(
      response,
      {
        statusCode: 503,
        code: 'DATABASE_UNAVAILABLE',
        message: 'The database is temporarily unavailable. Please retry.',
      },
      503,
    );
  });

  it('preserves existing client exceptions', () => {
    filter.catch(new UnauthorizedException('Invalid credentials.'), host);

    expect(reply).toHaveBeenCalledWith(
      response,
      {
        statusCode: 401,
        message: 'Invalid credentials.',
        error: 'Unauthorized',
      },
      401,
    );
  });
});
