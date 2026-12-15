import { Controller, Get, Module } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('notifications')
@Controller('notifications')
export class NotificationsController {
  @Get()
  findAll() {
    return [];
  }
}

@Module({ controllers: [NotificationsController] })
export class NotificationsModule {}
