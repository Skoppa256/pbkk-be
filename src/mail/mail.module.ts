import { Module } from '@nestjs/common';
import { MailService } from './mail.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
