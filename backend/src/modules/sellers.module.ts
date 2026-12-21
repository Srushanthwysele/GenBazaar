import { Module } from '@nestjs/common';
import { AuthModule } from './auth.module';
import { SellersController } from './sellers.controller';
import { SellerInventoryController } from './seller-inventory.controller';
import { SellersService } from './sellers.service';

@Module({
  imports: [AuthModule],
  controllers: [SellersController, SellerInventoryController],
  providers: [SellersService],
})
export class SellersModule {}
