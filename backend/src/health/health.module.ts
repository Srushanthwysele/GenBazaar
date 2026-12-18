import { Controller, Get, Module, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../database/prisma.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async getHealth() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return {
        status: 'ok',
        service: 'localkart-backend',
        database: 'connected',
      };
    } catch {
      throw new ServiceUnavailableException({
        status: 'unhealthy',
        service: 'localkart-backend',
        database: 'disconnected',
      });
    }
  }
}

@Module({
  controllers: [HealthController],
})
export class HealthModule {}
