import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from './auth/current-user.decorator';
import type { AuthUser } from './auth/auth-user.interface';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { BusinessProfileDto } from './dto/business-profile.dto';
import { BusinessesService } from './businesses.service';

@ApiTags('seller-business-profile')
@ApiBearerAuth()
@Controller('businesses')
@UseGuards(JwtAuthGuard)
export class BusinessesController {
  constructor(private readonly businesses: BusinessesService) {}

  @Get('me/profile')
  getProfile(@CurrentUser() user: AuthUser) {
    this.assertSeller(user);
    return this.businesses.getProfile(user.id);
  }

  @Post('me/profile')
  createProfile(
    @CurrentUser() user: AuthUser,
    @Body() input: BusinessProfileDto,
  ) {
    this.assertSeller(user);
    return this.businesses.createProfile(user.id, input);
  }

  @Post('me/activation-request')
  requestActivation(@CurrentUser() user: AuthUser) {
    this.assertSeller(user);
    return this.businesses.requestActivation(user.id);
  }

  @Patch('me/profile')
  updateProfile(
    @CurrentUser() user: AuthUser,
    @Body() input: BusinessProfileDto,
  ) {
    this.assertSeller(user);
    return this.businesses.updateProfile(user.id, input);
  }

  private assertSeller(user: AuthUser): void {
    if (user.role !== 'seller') {
      throw new ForbiddenException('Seller access is required.');
    }
  }
}
