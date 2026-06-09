import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { BunnyService } from './bunny.service';

@Module({
  imports: [HttpModule],
  providers: [BunnyService],
  exports: [BunnyService],
})
export class BunnyModule {}
