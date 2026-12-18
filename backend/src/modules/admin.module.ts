import {
  Controller,
  ForbiddenException,
  Get,
  Module,
  Param,
  ParseUUIDPipe,
  Patch,
  Body,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from './auth/current-user.decorator';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { AuthModule } from './auth.module';
import type { AuthUser } from './auth/auth-user.interface';
import {
  UpdateAdminCustomerStatusDto,
  UpdateAdminSellerStatusDto,
} from './dto/admin-management.dto';
import { AdminService } from './admin.service';

@ApiTags('admin')
@ApiBearerAuth()
@Controller('admin')
@UseGuards(JwtAuthGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  dashboard(@CurrentUser() user: AuthUser) {
    this.assertAdmin(user);
    return {};
  }

  @Get('customers')
  customers(@CurrentUser() user: AuthUser) {
    this.assertAdmin(user, ['super_admin', 'operations_admin']);
    return this.adminService.listCustomers();
  }

  @Patch('customers/:id/status')
  updateCustomerStatus(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) customerId: string,
    @Body() input: UpdateAdminCustomerStatusDto,
  ) {
    this.assertAdmin(user, ['super_admin', 'operations_admin']);
    return this.adminService.updateCustomerStatus(customerId, input, user);
  }

  @Get('sellers')
  sellers(@CurrentUser() user: AuthUser) {
    this.assertAdmin(user);
    return this.adminService.listSellers();
  }

  @Patch('sellers/:id/status')
  updateSellerStatus(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) sellerId: string,
    @Body() input: UpdateAdminSellerStatusDto,
  ) {
    this.assertAdmin(user);
    return this.adminService.updateSellerStatus(sellerId, input, user);
  }

  private assertAdmin(
    user: AuthUser,
    allowedRoles = ['super_admin', 'verification_admin', 'operations_admin'],
  ): void {
    if (
      user.role !== 'admin' ||
      user.status !== 'active' ||
      !allowedRoles.includes(user.adminRole ?? '')
    ) {
      throw new ForbiddenException('An authorized Admin account is required.');
    }
  }
}

@Module({
  imports: [AuthModule],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
