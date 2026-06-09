import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './modules/auth/auth.module';
import { RecordingsModule } from './modules/recordings/recordings.module';
import { UploadsModule } from './modules/uploads/uploads.module';
import { TeacherCatalogModule } from './modules/teacher-catalog/teacher-catalog.module';
import { BunnyModule } from './modules/bunny/bunny.module';
import { PrismaModule } from './common/prisma/prisma.module';
import { HealthModule } from './modules/health/health.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    PrismaModule,
    AuthModule,
    RecordingsModule,
    UploadsModule,
    TeacherCatalogModule,
    BunnyModule,
    HealthModule,
  ],
})
export class AppModule {}
