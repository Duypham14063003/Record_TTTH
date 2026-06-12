import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class TeacherCatalogService {
  private readonly upstreamApiUrl: string;

  constructor(
    private config: ConfigService,
    private httpService: HttpService,
    private prisma: PrismaService,
  ) {
    this.upstreamApiUrl = this.config.get('UPSTREAM_API_URL');
  }

  /**
   * Get classes for a teacher from upstream API
   */
  async getTeacherClasses(sessionId: string): Promise<any[]> {
    const accessToken = await this.getUpstreamAccessToken(sessionId);

    const response = await firstValueFrom(
      this.httpService.get(`${this.upstreamApiUrl}/teacher-catalog/classes`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }),
    );

    return this.extractItems(response.data).map((cls: any) => ({
      id: String(cls.id ?? cls.classId ?? cls.externalId),
      name: cls.name ?? cls.className ?? '',
      externalId: String(cls.externalId ?? cls.id ?? cls.classId),
    }));
  }

  /**
   * Get lectures for a class from upstream API
   */
  async getClassLectures(classId: string, sessionId: string): Promise<any[]> {
    const accessToken = await this.getUpstreamAccessToken(sessionId);

    const response = await firstValueFrom(
      this.httpService.get(
        `${this.upstreamApiUrl}/teacher-catalog/classes/${classId}/lectures`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        },
      ),
    );

    return this.extractItems(response.data).map((lecture: any) => ({
      id: String(lecture.id ?? lecture.lectureId ?? lecture.externalId),
      name: lecture.name ?? lecture.lectureName ?? '',
      externalId: String(
        lecture.externalId ?? lecture.id ?? lecture.lectureId,
      ),
    }));
  }

  private async getUpstreamAccessToken(sessionId: string): Promise<string> {
    const session = await this.prisma.desktopSession.findUnique({
      where: { id: sessionId },
      select: { upstreamAccessToken: true, revokedAt: true, expiresAt: true },
    });

    if (
      !session ||
      session.revokedAt ||
      session.expiresAt <= new Date() ||
      !session.upstreamAccessToken
    ) {
      throw new UnauthorizedException('Desktop session is missing upstream access token');
    }

    return session.upstreamAccessToken;
  }

  private extractItems(data: any): any[] {
    if (Array.isArray(data)) {
      return data;
    }

    if (Array.isArray(data?.items)) {
      return data.items;
    }

    if (Array.isArray(data?.data)) {
      return data.data;
    }

    return [];
  }
}
