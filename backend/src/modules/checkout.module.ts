import { Module } from '@nestjs/common';
import { CheckoutController } from './checkout.controller';
import { CheckoutService } from './checkout.service';
import { InventoryReservationService } from './inventory-reservation.service';

@Module({
  controllers: [CheckoutController],
  providers: [CheckoutService, InventoryReservationService],
  exports: [CheckoutService, InventoryReservationService],
})
export class CheckoutModule {}
