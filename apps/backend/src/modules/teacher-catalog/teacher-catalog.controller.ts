import { Controller, Get, Param, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TeacherCatalogService } from './teacher-catalog.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Teacher Catalog')
@Controller('teacher-catalog')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class TeacherCatalogController {
  constructor(private catalogService: TeacherCatalogService) {}

  @Get('classes')
  @ApiOperation({ summary: 'Get classes for current teacher' })
  async getClasses(@Req() req: any) {
    return this.catalogService.getTeacherClasses(req.user.sessionId);
  }

  @Get('classes/:classId/lectures')
  @ApiOperation({ summary: 'Get lectures for a class' })
  async getLectures(@Param('classId') classId: string, @Req() req: any) {
    return this.catalogService.getClassLectures(classId, req.user.sessionId);
  }
}
