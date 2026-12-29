import {
  ArgumentsHost,
  Catch,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { BaseExceptionFilter, HttpAdapterHost } from '@nestjs/core';

function isDatabaseUnreachable(
  exception: unknown,
): exception is Error & { code: 'P1001' } {
  return (
    exception instanceof Error &&
    'code' in exception &&
    exception.code === 'P1001'
  );
}

@Catch()
export class DatabaseUnavailableExceptionFilter extends BaseExceptionFilter {
  private readonly logger = new Logger(DatabaseUnavailableExceptionFilter.name);

  constructor(adapterHost: HttpAdapterHost) {
    super(adapterHost.httpAdapter);
  }

  catch(exception: unknown, host: ArgumentsHost) {
    if (!isDatabaseUnreachable(exception)) {
      super.catch(exception, host);
      return;
    }

    const safeStack = exception.stack
      ?.split(/\r?\n/)
      .filter((line) => /^\s*at /.test(line))
      .join('\n');
    this.logger.error(
      'PostgreSQL is unreachable (Prisma P1001). Check backend DATABASE_URL connectivity.',
      safeStack,
    );

    super.catch(
      new ServiceUnavailableException({
        statusCode: 503,
        code: 'DATABASE_UNAVAILABLE',
        message: 'The database is temporarily unavailable. Please retry.',
      }),
      host,
    );
  }
}
