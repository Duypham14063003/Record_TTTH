import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { TeacherCatalogController } from './teacher-catalog.controller';
import { TeacherCatalogService } from './teacher-catalog.service';

@Module({
  imports: [HttpModule],
  controllers: [TeacherCatalogController],
  providers: [TeacherCatalogService],
  exports: [TeacherCatalogService],
})
export class TeacherCatalogModule {}
