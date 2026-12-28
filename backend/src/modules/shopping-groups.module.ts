import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { CheckoutModule } from './checkout.module';
import { ShoppingGroupsController } from './shopping-groups.controller';
import { ShoppingGroupsService } from './shopping-groups.service';

@Module({
  imports: [DatabaseModule, CheckoutModule],
  controllers: [ShoppingGroupsController],
  providers: [ShoppingGroupsService],
})
export class ShoppingGroupsModule {}
