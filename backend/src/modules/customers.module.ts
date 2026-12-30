import { Module } from '@nestjs/common';
import { CustomersController } from './customers.controller';
import { CustomersService } from './customers.service';
import { EliteModule } from './elite.module';

@Module({
  imports: [EliteModule],
  controllers: [CustomersController],
  providers: [CustomersService],
})
export class CustomersModule {}
