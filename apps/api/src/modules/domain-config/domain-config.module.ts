import { Module } from '@nestjs/common';
import { DomainProfileService } from './application/domain-profile.service';
import { DomainProfileRepository } from './infrastructure/domain-profile.repository';

@Module({
  providers: [DomainProfileRepository, DomainProfileService],
  exports: [DomainProfileRepository, DomainProfileService],
})
export class DomainConfigModule {}
