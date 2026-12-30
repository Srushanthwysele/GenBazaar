import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { AuthUser } from './auth/auth-user.interface';
import { OptionalCurrentUser } from './auth/optional-current-user.decorator';
import { OptionalJwtAuthGuard } from './auth/optional-jwt-auth.guard';
import { ProductQueryDto } from './dto/product-query.dto';
import { ProductsService } from './products.service';

@Controller('products')
@UseGuards(OptionalJwtAuthGuard)
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  findAll(
    @Query() query: ProductQueryDto,
    @OptionalCurrentUser() user?: AuthUser,
  ) {
    return this.productsService.findAll(query, user?.id);
  }

  @Get('categories')
  getCategories() {
    return this.productsService.getCategories();
  }

  @Get('featured')
  getFeatured(@OptionalCurrentUser() user?: AuthUser) {
    return this.productsService.getFeatured(user?.id);
  }

  @Get(':id/recommendations')
  getRecommendations(
    @Param('id', new ParseUUIDPipe()) id: string,
    @OptionalCurrentUser() user?: AuthUser,
  ) {
    return this.productsService.getRecommendations(id, user?.id);
  }

  @Get(':id')
  findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
    @OptionalCurrentUser() user?: AuthUser,
  ) {
    return this.productsService.findOne(id, user?.id);
  }
}
