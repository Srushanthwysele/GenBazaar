import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { AuthModule } from './auth.module';
import { EliteModule } from './elite.module';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';

@Module({
  imports: [DatabaseModule, AuthModule, EliteModule],
  controllers: [ProductsController],
  providers: [ProductsService],
})
export class ProductsModule {}
