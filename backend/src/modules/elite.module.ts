import { Controller, Get, Module } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { DatabaseModule } from '../database/database.module';
import { EliteAccessService } from './elite-access.service';

@ApiTags('elite')
@Controller('elite')
class EliteController {
  constructor(private readonly eliteAccess: EliteAccessService) {}

  @Get('policy')
  policy() {
    return this.eliteAccess.getPolicy();
  }
}

@Module({
  imports: [DatabaseModule],
  controllers: [EliteController],
  providers: [EliteAccessService],
  exports: [EliteAccessService],
})
export class EliteModule {}
