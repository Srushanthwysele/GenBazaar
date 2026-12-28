import {
  Controller,
  ForbiddenException,
  Get,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from './auth/auth-user.interface';
import { CurrentUser } from './auth/current-user.decorator';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import {
  SellerDashboardOrdersQueryDto,
  SellerDashboardQueryDto,
} from './dto/seller-dashboard-query.dto';
import { SellerDashboardService } from './seller-dashboard.service';

@ApiTags('seller-dashboard')
@ApiBearerAuth()
@Controller('seller/dashboard')
@UseGuards(JwtAuthGuard)
export class SellerDashboardController {
  constructor(private readonly dashboard: SellerDashboardService) {}

  @Get('summary')
  summary(
    @CurrentUser() user: AuthUser,
    @Query() query: SellerDashboardQueryDto,
  ) {
    this.assertSeller(user);
    return this.dashboard.getSummary(user.id, query);
  }

  @Get('recent-orders')
  recentOrders(
    @CurrentUser() user: AuthUser,
    @Query() query: SellerDashboardOrdersQueryDto,
  ) {
    this.assertSeller(user);
    return this.dashboard.getRecentOrders(user.id, query);
  }

  private assertSeller(user: AuthUser) {
    if (user.role !== 'seller') {
      throw new ForbiddenException('Seller access is required.');
    }
  }
}
