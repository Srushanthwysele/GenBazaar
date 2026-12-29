import {
  BadRequestException,
  Controller,
  ForbiddenException,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Post,
  StreamableFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from './auth/current-user.decorator';
import type { AuthUser } from './auth/auth-user.interface';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { MediaService, type ProductImageUpload } from './media.service';

@ApiTags('media')
@Controller('media')
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @Post('products')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @UseInterceptors(
    FilesInterceptor('files', 5, {
      limits: { fileSize: 5 * 1024 * 1024, files: 5 },
      fileFilter: (_request, file, callback) => {
        if (
          !['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)
        ) {
          callback(
            new BadRequestException(
              'Only JPG, PNG and WEBP images are supported.',
            ),
            false,
          );
          return;
        }
        callback(null, true);
      },
    }),
  )
  uploadProductImages(
    @CurrentUser() user: AuthUser,
    @UploadedFiles() files: ProductImageUpload[],
  ) {
    if (user.role !== 'seller') {
      throw new ForbiddenException('Seller access is required.');
    }
    if (!files?.length) {
      throw new BadRequestException('Choose at least one product image.');
    }
    return this.media.saveProductImages(user.id, files);
  }

  @Get('products/:sellerId/:fileName')
  @Header('Cross-Origin-Resource-Policy', 'cross-origin')
  async getProductImage(
    @Param('sellerId', new ParseUUIDPipe()) sellerId: string,
    @Param('fileName') fileName: string,
  ) {
    const image = await this.media.getProductImage(sellerId, fileName);
    return new StreamableFile(image.stream, {
      type: image.mimeType,
      disposition: 'inline',
    });
  }
}
