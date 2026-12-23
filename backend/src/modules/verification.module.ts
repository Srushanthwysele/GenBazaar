import { Module } from '@nestjs/common';
import { AuthModule } from './auth.module';
import { SellersModule } from './sellers.module';
import {
  AdminVerificationController,
  SellerVerificationController,
} from './verification.controller';
import { VerificationService } from './verification.service';

@Module({
  imports: [AuthModule, SellersModule],
  controllers: [SellerVerificationController, AdminVerificationController],
  providers: [VerificationService],
  exports: [VerificationService],
})
export class VerificationModule {}
