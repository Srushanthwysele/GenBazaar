import { Controller, Get, Module } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('delivery')
@Controller('delivery')
export class DeliveryController {
  @Get('options')
  options() {
    return [];
  }
}

@Module({ controllers: [DeliveryController] })
export class DeliveryModule {}
