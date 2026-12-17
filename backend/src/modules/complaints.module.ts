import { Controller, Get, Module } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('complaints')
@Controller('complaints')
export class ComplaintsController {
  @Get()
  findAll() {
    return [];
  }
}

@Module({ controllers: [ComplaintsController] })
export class ComplaintsModule {}
