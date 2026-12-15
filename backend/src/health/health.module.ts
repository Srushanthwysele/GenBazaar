import { Controller, Get, Module } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('health')
@Controller('health')
export class HealthController {
  @Get()
  getHealth() {
    return { status: 'ok', service: 'localkart-backend' };
  }
}

@Module({
  controllers: [HealthController],
})
export class HealthModule {}
