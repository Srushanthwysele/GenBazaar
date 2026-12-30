import {
  Controller,
  ForbiddenException,
  Get,
  Header,
  Module,
  Param,
  ParseUUIDPipe,
  Patch,
  Body,
  UseGuards,
  StreamableFile,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from './auth/current-user.decorator';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { AuthModule } from './auth.module';
import type { AuthUser } from './auth/auth-user.interface';
import {
  BusinessActivationReviewDto,
} from './dto/business-activation-review.dto';
import {
  UpdateAdminCustomerStatusDto,
  UpdateAdminSellerDocumentDto,
  UpdateAdminSellerStatusDto,
} from './dto/admin-management.dto';
import { AdminService } from './admin.service';
import { AdminProductStatusDto } from './dto/admin-product-status.dto';
import { AdminProductCollectionTierDto } from './dto/admin-product-collection-tier.dto';
import { AdminEliteMembershipDto } from './dto/admin-elite-membership.dto';
import { VerificationModule } from './verification.module';
import { VerificationService } from './verification.service';

@ApiTags('admin')
@ApiBearerAuth()
@Controller('admin')
@UseGuards(JwtAuthGuard)
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly verificationService: VerificationService,
  ) {}

  @Get('dashboard')
  dashboard(@CurrentUser() user: AuthUser) {
    this.assertAdmin(user);
    return this.adminService.getDashboard();
  }

  @Get('products')
  products(@CurrentUser() user: AuthUser) {
    this.assertAdmin(user);
    return this.adminService.listProducts();
  }

  @Patch('products/:id/status')
  updateProductStatus(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) productId: string,
    @Body() input: AdminProductStatusDto,
  ) {
    this.assertAdmin(user, ['super_admin', 'operations_admin']);
    return this.adminService.updateProductStatus(
      productId,
      input.status,
      user,
      input.reason,
      input.expectedUpdatedAt,
    );
  }

  @Patch('products/:id/collection-tier')
  updateProductCollectionTier(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) productId: string,
    @Body() input: AdminProductCollectionTierDto,
  ) {
    this.assertAdmin(user, ['super_admin', 'operations_admin']);
    return this.adminService.updateProductCollectionTier(
      productId,
      input.collectionTier,
      user,
      input.expectedUpdatedAt,
    );
  }

  @Get('orders')
  orders(@CurrentUser() user: AuthUser) {
    this.assertAdmin(user);
    return this.adminService.listOrders();
  }

  @Get('reports')
  reports(@CurrentUser() user: AuthUser) {
    this.assertAdmin(user);
    return this.adminService.getReports();
  }

  @Get('audit')
  auditLogs(@CurrentUser() user: AuthUser) {
    this.assertAdmin(user, ['super_admin']);
    return this.adminService.listAuditLogs();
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

  @Patch('customers/:id/elite-membership')
  updateCustomerEliteMembership(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) customerId: string,
    @Body() input: AdminEliteMembershipDto,
  ) {
    this.assertAdmin(user, ['super_admin', 'operations_admin']);
    return this.adminService.updateEliteMembership(customerId, input.status, user);
  }

  @Get('sellers')
  sellers(@CurrentUser() user: AuthUser) {
    this.assertAdmin(user);
    return this.adminService.listSellers(
      ['super_admin', 'verification_admin'].includes(user.adminRole ?? ''),
    );
  }

  @Get('business-activation-requests')
  businessActivationRequests(@CurrentUser() user: AuthUser) {
    this.assertAdmin(user, ['super_admin', 'verification_admin']);
    return this.adminService.listBusinessActivationRequests();
  }

  @Patch('businesses/:id/activation')
  reviewBusinessActivation(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) businessId: string,
    @Body() input: BusinessActivationReviewDto,
  ) {
    this.assertAdmin(user, ['super_admin', 'verification_admin']);
    return this.adminService.reviewBusinessActivation(
      businessId,
      input,
      user,
    );
  }

  @Get('sellers/:id/documents/:documentId')
  @Header('Cache-Control', 'private, no-store')
  sellerDocument(@CurrentUser() user: AuthUser, @Param('id', new ParseUUIDPipe()) sellerId: string, @Param('documentId', new ParseUUIDPipe()) documentId: string) {
    this.assertAdmin(user, ['super_admin', 'verification_admin']);
    return this.verificationService
      .getAdminDocumentStream(documentId, sellerId)
      .then(
        ({ stream, name, mimeType }) =>
          new StreamableFile(stream, {
            type: mimeType,
            disposition: `attachment; filename="${name.replace(/[\r\n"\\]/g, '_')}"`,
          }),
      );
  }

  @Patch('sellers/:id/documents/:documentId')
  reviewSellerDocument(@CurrentUser() user: AuthUser, @Param('id', new ParseUUIDPipe()) sellerId: string, @Param('documentId', new ParseUUIDPipe()) documentId: string, @Body() input: UpdateAdminSellerDocumentDto) {
    this.assertAdmin(user, ['super_admin', 'verification_admin']);
    return this.adminService.updateSellerDocument(sellerId, documentId, input, user);
  }

  @Patch('sellers/:id/status')
  updateSellerStatus(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) sellerId: string,
    @Body() input: UpdateAdminSellerStatusDto,
  ) {
    this.assertAdmin(
      user,
      ['approve', 'reject'].includes(input.action)
        ? ['super_admin', 'verification_admin']
        : undefined,
    );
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
  imports: [AuthModule, VerificationModule],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
