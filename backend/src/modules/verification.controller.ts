import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from './auth/current-user.decorator';
import type { AuthUser } from './auth/auth-user.interface';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { VerificationReviewDto } from './dto/verification-review.dto';
import { VerificationService } from './verification.service';
import type { VerificationDocumentUpload } from './verification-document-storage.service';

const verificationUpload = FileInterceptor('file', {
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_request, file, callback) => {
    if (
      !['application/pdf', 'image/jpeg', 'image/png'].includes(file.mimetype)
    ) {
      callback(
        new BadRequestException('Upload a PDF, JPG or PNG file under 5 MB.'),
        false,
      );
      return;
    }
    callback(null, true);
  },
});

function assertSeller(user: AuthUser): void {
  if (user.role !== 'seller') {
    throw new ForbiddenException('Seller access is required.');
  }
}

function safeFilename(filename: string): string {
  return filename.replace(/[\r\n"\\]/g, '_').slice(0, 180) || 'document';
}

@ApiTags('seller-verification')
@ApiBearerAuth()
@Controller('verification/me')
@UseGuards(JwtAuthGuard)
export class SellerVerificationController {
  constructor(private readonly verification: VerificationService) {}

  @Get()
  status(@CurrentUser() user: AuthUser) {
    assertSeller(user);
    return this.verification.getSellerStatus(user.id);
  }

  @Get('requirements')
  requirements(@CurrentUser() user: AuthUser) {
    assertSeller(user);
    return this.verification.getSellerRequirements(user.id);
  }

  @Get('documents')
  documents(@CurrentUser() user: AuthUser) {
    assertSeller(user);
    return this.verification.getSellerDocuments(user.id);
  }

  @Get('history')
  async history(@CurrentUser() user: AuthUser) {
    assertSeller(user);
    const status = await this.verification.getSellerStatus(user.id);
    return status.history;
  }

  @Get('documents/:documentId')
  document(
    @CurrentUser() user: AuthUser,
    @Param('documentId', new ParseUUIDPipe()) documentId: string,
  ) {
    assertSeller(user);
    return this.verification.getSellerDocumentMetadata(user.id, documentId);
  }

  @Get('documents/:documentId/content')
  @Header('Cache-Control', 'private, no-store')
  async documentContent(
    @CurrentUser() user: AuthUser,
    @Param('documentId', new ParseUUIDPipe()) documentId: string,
  ) {
    assertSeller(user);
    const document = await this.verification.getSellerDocumentStream(
      user.id,
      documentId,
    );
    return new StreamableFile(document.stream, {
      type: document.mimeType,
      disposition: `attachment; filename="${safeFilename(document.name)}"`,
    });
  }

  @Post('submit')
  submit(@CurrentUser() user: AuthUser) {
    assertSeller(user);
    return this.verification.submitSellerVerification(user.id);
  }

  @Post('documents/:documentId/replace')
  @UseInterceptors(verificationUpload)
  replaceDocument(
    @CurrentUser() user: AuthUser,
    @Param('documentId', new ParseUUIDPipe()) documentId: string,
    @UploadedFile() file: VerificationDocumentUpload | undefined,
  ) {
    assertSeller(user);
    if (!file) {
      throw new BadRequestException(
        'Choose a PDF, JPG or PNG document under 5 MB.',
      );
    }
    return this.verification.uploadReplacement(user.id, documentId, file);
  }
}

@ApiTags('admin-verification')
@ApiBearerAuth()
@Controller('admin/verification')
@UseGuards(JwtAuthGuard)
export class AdminVerificationController {
  constructor(private readonly verification: VerificationService) {}

  @Get()
  submissions(@CurrentUser() user: AuthUser) {
    this.assertReviewer(user);
    return this.verification.listAdminSubmissions();
  }

  @Get('documents/:documentId')
  document(
    @CurrentUser() user: AuthUser,
    @Param('documentId', new ParseUUIDPipe()) documentId: string,
  ) {
    this.assertReviewer(user);
    return this.verification.getAdminDocumentMetadata(documentId);
  }

  @Patch('documents/:documentId/review')
  reviewDocument(
    @CurrentUser() user: AuthUser,
    @Param('documentId', new ParseUUIDPipe()) documentId: string,
    @Body() input: VerificationReviewDto,
  ) {
    this.assertReviewer(user);
    return this.verification.reviewDocument(documentId, input, user);
  }

  @Patch(':submissionId/review')
  reviewSubmission(
    @CurrentUser() user: AuthUser,
    @Param('submissionId', new ParseUUIDPipe()) submissionId: string,
    @Body() input: VerificationReviewDto,
  ) {
    this.assertReviewer(user);
    return this.verification.reviewSubmission(submissionId, input, user);
  }

  private assertReviewer(user: AuthUser): void {
    if (
      user.role !== 'admin' ||
      user.status !== 'active' ||
      !['super_admin', 'verification_admin'].includes(user.adminRole ?? '')
    ) {
      throw new ForbiddenException(
        'An authorized verification Admin account is required.',
      );
    }
  }
}
