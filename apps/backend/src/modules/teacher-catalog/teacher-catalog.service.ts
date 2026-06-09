import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class TeacherCatalogService {
  private readonly upstreamApiUrl: string;

  constructor(
    private config: ConfigService,
    private httpService: HttpService,
  ) {
    this.upstreamApiUrl = this.config.get('UPSTREAM_API_URL');
  }

  /**
   * Get classes for a teacher from upstream API
   */
  async getTeacherClasses(teacherId: string): Promise<any[]> {
    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.upstreamApiUrl}/teachers/${teacherId}/classes`),
      );

      // Normalize response to desktop format
      return response.data.map((cls: any) => ({
        id: cls.id || cls.classId,
        name: cls.name || cls.className,
        externalId: cls.id || cls.classId,
      }));
    } catch (error) {
      console.error('Failed to fetch teacher classes:', error);
      // Return mock data for development
      return [
        { id: '1', name: 'Toán 10A1', externalId: 'class-1' },
        { id: '2', name: 'Toán 10A2', externalId: 'class-2' },
        { id: '3', name: 'Toán 11B1', externalId: 'class-3' },
      ];
    }
  }

  /**
   * Get lectures for a class from upstream API
   */
  async getClassLectures(classId: string): Promise<any[]> {
    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.upstreamApiUrl}/classes/${classId}/lectures`),
      );

      // Normalize response
      return response.data.map((lecture: any) => ({
        id: lecture.id || lecture.lectureId,
        name: lecture.name || lecture.lectureName,
        externalId: lecture.id || lecture.lectureId,
        classId,
      }));
    } catch (error) {
      console.error('Failed to fetch class lectures:', error);
      // Return mock data for development
      return [
        { id: '1', name: 'Bài 1: Hàm số bậc nhất', externalId: 'lecture-1', classId },
        { id: '2', name: 'Bài 2: Hàm số bậc hai', externalId: 'lecture-2', classId },
        { id: '3', name: 'Bài 3: Phương trình bậc hai', externalId: 'lecture-3', classId },
      ];
    }
  }
}
