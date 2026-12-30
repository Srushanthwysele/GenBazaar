import { Module } from '@nestjs/common';
import { CartController } from './cart.controller';
import { CartService } from './cart.service';
import { EliteModule } from './elite.module';

@Module({
  imports: [EliteModule],
  controllers: [CartController],
  providers: [CartService],
})
export class CartModule {}
