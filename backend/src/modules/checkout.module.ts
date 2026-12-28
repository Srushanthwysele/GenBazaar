import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { DeliveryModule } from './delivery.module';
import { CheckoutController } from './checkout.controller';
import { CheckoutService } from './checkout.service';
import { InventoryReservationService } from './inventory-reservation.service';

@Module({
  imports: [DatabaseModule, DeliveryModule],
  controllers: [CheckoutController],
  providers: [CheckoutService, InventoryReservationService],
  exports: [CheckoutService, InventoryReservationService],
})
export class CheckoutModule {}
