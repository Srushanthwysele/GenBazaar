import { Module } from '@nestjs/common';
import { AuthModule } from './auth.module';
import { SellersController } from './sellers.controller';
import { SellerInventoryController } from './seller-inventory.controller';
import { SellersService } from './sellers.service';
import { SellerProductsController } from './seller-products.controller';
import { SellerProductsService } from './seller-products.service';
import { VerificationDocumentStorageService } from './verification-document-storage.service';

@Module({
  imports: [AuthModule],
  controllers: [
    SellersController,
    SellerInventoryController,
    SellerProductsController,
  ],
  providers: [
    SellersService,
    SellerProductsService,
    VerificationDocumentStorageService,
  ],
  exports: [SellersService, VerificationDocumentStorageService],
})
export class SellersModule {}
