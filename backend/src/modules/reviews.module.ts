import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Module,
  Param,
  ParseUUIDPipe,
  Post,
  StreamableFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { AuthUser } from './auth/auth-user.interface';
import { CurrentUser } from './auth/current-user.decorator';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { OptionalCurrentUser } from './auth/optional-current-user.decorator';
import { OptionalJwtAuthGuard } from './auth/optional-jwt-auth.guard';
import { AuthModule } from './auth.module';
import { EliteModule } from './elite.module';
import { CreateReviewDto } from './dto/create-review.dto';
import { ReviewsService } from './reviews.service';

type ReviewPhotoUpload = {
  buffer: Buffer;
  mimetype: string;
  size: number;
};

@ApiTags('reviews')
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get('photos/:key')
  async getPhoto(@Param('key') key: string) {
    const photo = await this.reviews.getPhoto(key);
    return new StreamableFile(photo.buffer, { type: photo.mimeType });
  }

  @Get('products/:productId')
  @UseGuards(OptionalJwtAuthGuard)
  findByProduct(
    @Param('productId', new ParseUUIDPipe()) productId: string,
    @OptionalCurrentUser() user?: AuthUser,
  ) {
    return this.reviews.findByProduct(productId, user?.id);
  }

  @Get('products/:productId/eligible-order-items')
  @UseGuards(JwtAuthGuard)
  eligibleOrderItems(
    @CurrentUser() user: AuthUser,
    @Param('productId', new ParseUUIDPipe()) productId: string,
  ) {
    this.assertCustomer(user);
    return this.reviews.getEligibleOrderItems(user.id, productId);
  }

  @Post('products/:productId')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FilesInterceptor('photos', 4, {
      limits: { fileSize: 5 * 1024 * 1024, files: 4 },
      fileFilter: (_request, file, callback) => {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
          callback(new BadRequestException('Choose JPG, PNG or WebP photos under 5 MB.'), false);
          return;
        }
        callback(null, true);
      },
    }),
  )
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.CREATED)
  create(
    @CurrentUser() user: AuthUser,
    @Param('productId', new ParseUUIDPipe()) productId: string,
    @Body() input: CreateReviewDto,
    @UploadedFiles() photos: ReviewPhotoUpload[] = [],
  ) {
    this.assertCustomer(user);
    return this.reviews.create(user.id, productId, input, photos);
  }

  private assertCustomer(user: AuthUser) {
    if (user.role !== 'customer') {
      throw new ForbiddenException('Customer access is required.');
    }
  }
}

@Module({
  imports: [AuthModule, EliteModule],
  controllers: [ReviewsController],
  providers: [ReviewsService],
})
export class ReviewsModule {}
