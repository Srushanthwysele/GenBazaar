import { Controller, Get, Module } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('admin')
@Controller('admin')
export class AdminController {
  @Get('dashboard')
  dashboard() {
    return {};
  }
}

@Module({ controllers: [AdminController] })
export class AdminModule {}
