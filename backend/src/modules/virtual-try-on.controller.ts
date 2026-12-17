import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from './auth/current-user.decorator';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import type { AuthUser } from './auth/auth-user.interface';
import { CreateVirtualTryOnDto, UpdateVirtualTryOnSettingsDto } from './virtual-try-on.dto';
import { VirtualTryOnService } from './virtual-try-on.service';

interface TryOnUpload {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
}

const photoUpload = FileInterceptor('photo', {
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (_request, file, callback) => {
    const supported = ['image/jpeg', 'image/png', 'image/webp'];
    if (!supported.includes(file.mimetype)) {
      callback(new BadRequestException('Upload a JPG, PNG or WEBP photo.'), false);
      return;
    }
    callback(null, true);
  },
});

@Controller('virtual-try-on')
export class VirtualTryOnController {
  constructor(private readonly tryOn: VirtualTryOnService) {}

  @Get('config')
  config() {
    return this.tryOn.getPublicConfig();
  }

  @Post('requests')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(photoUpload)
  @Throttle({ default: { limit: 6, ttl: 60_000 } })
  create(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateVirtualTryOnDto,
    @UploadedFile() photo?: TryOnUpload,
  ) {
    if (user.role !== 'customer') throw new ForbiddenException('Customer access is required.');
    return this.tryOn.createRequest(user, body, photo);
  }

  @Get('requests/:id')
  @UseGuards(JwtAuthGuard)
  getStatus(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.tryOn.getStatus(user, id);
  }

  @Get('requests/:id/result')
  @UseGuards(JwtAuthGuard)
  getResult(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.tryOn.getResult(user, id);
  }

  @Post('requests/:id/regenerate')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(photoUpload)
  @Throttle({ default: { limit: 6, ttl: 60_000 } })
  regenerate(
    @CurrentUser() user: AuthUser,
    @Param('id') parentId: string,
    @Body() body: CreateVirtualTryOnDto,
    @UploadedFile() photo?: TryOnUpload,
  ) {
    return this.tryOn.createRequest(user, body, photo, parentId);
  }

  @Delete('requests/:id/photo')
  @UseGuards(JwtAuthGuard)
  deletePhoto(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.tryOn.deleteCustomerPhoto(user, id);
  }

  @Post('requests/:id/feedback')
  @UseGuards(JwtAuthGuard)
  feedback(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body('feedback') feedback: string) {
    return this.tryOn.setFeedback(user, id, feedback);
  }

  @Get('admin/analytics')
  @UseGuards(JwtAuthGuard)
  analytics(@CurrentUser() user: AuthUser) {
    return this.tryOn.getAnalytics(user);
  }

  @Get('admin/settings')
  @UseGuards(JwtAuthGuard)
  settings(@CurrentUser() user: AuthUser) {
    return this.tryOn.getAdminSettings(user);
  }

  @Patch('admin/settings')
  @UseGuards(JwtAuthGuard)
  settingsPatch(@CurrentUser() user: AuthUser, @Body() updates: UpdateVirtualTryOnSettingsDto) {
    return this.tryOn.updateSettings(user, updates);
  }
}
