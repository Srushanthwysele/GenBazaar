import { BadRequestException, Controller, ForbiddenException, Post, UploadedFile, UseGuards, UseInterceptors, Body } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from './auth/current-user.decorator';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import type { AuthUser } from './auth/auth-user.interface';
import { SellersService } from './sellers.service';

type SellerDocumentUpload = { buffer: Buffer; mimetype: string; originalname: string; size: number };

@Controller('sellers')
@UseGuards(JwtAuthGuard)
export class SellersController {
  constructor(private readonly sellers: SellersService) {}

  @Post('me/documents')
  @UseInterceptors(FileInterceptor('file', {
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: (_request, file, callback) => {
      if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.mimetype)) {
        callback(new BadRequestException('Upload a PDF, JPG or PNG file under 5 MB.'), false);
        return;
      }
      callback(null, true);
    },
  }))
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  uploadDocument(@CurrentUser() user: AuthUser, @UploadedFile() file: SellerDocumentUpload, @Body('documentType') documentType: string) {
    if (user.role !== 'seller') throw new ForbiddenException('Seller access is required.');
    if (!file) throw new BadRequestException('Choose a PDF, JPG or PNG document under 5 MB.');
    return this.sellers.saveVerificationDocument(user.id, documentType, file);
  }
}
