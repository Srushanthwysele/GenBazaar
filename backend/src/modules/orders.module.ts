import { Module } from '@nestjs/common';
import { AuthModule } from './auth.module';
import { CheckoutModule } from './checkout.module';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { SellerOrdersController } from './seller-orders.controller';

@Module({
  imports: [AuthModule, CheckoutModule],
  controllers: [OrdersController, SellerOrdersController],
  providers: [OrdersService],
})
export class OrdersModule {}
