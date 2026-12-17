import { Controller, Get, Module } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('subscriptions')
@Controller('subscriptions')
export class SubscriptionsController {
  @Get('plans')
  plans() {
    return [];
  }
}

@Module({ controllers: [SubscriptionsController] })
export class SubscriptionsModule {}
