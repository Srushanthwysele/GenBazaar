import { Module } from '@nestjs/common';
import { AuthModule } from './auth.module';
import { VirtualTryOnController } from './virtual-try-on.controller';
import { VirtualTryOnService } from './virtual-try-on.service';
import { HuggingFaceTryOnProvider } from './virtual-try-on-huggingface.provider';
import { LocalVirtualTryOnProvider } from './local-virtual-try-on.provider';
import { EliteModule } from './elite.module';

@Module({
  imports: [AuthModule, EliteModule],
  controllers: [VirtualTryOnController],
  providers: [VirtualTryOnService, HuggingFaceTryOnProvider, LocalVirtualTryOnProvider],
})
export class VirtualTryOnModule {}
