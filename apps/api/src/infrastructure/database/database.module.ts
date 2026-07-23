import { Module } from '@nestjs/common';
import { PrismaModule } from '@baos/database';

@Module({
  imports: [PrismaModule],
  exports: [PrismaModule],
})
export class DatabaseModule {}
