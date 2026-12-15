import { Controller, Get, Module } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('reviews')
@Controller('reviews')
export class ReviewsController {
  @Get()
  findAll() {
    return [];
  }
}

@Module({ controllers: [ReviewsController] })
export class ReviewsModule {}
