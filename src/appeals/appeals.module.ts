import { Module } from '@nestjs/common';
import { AppealsService } from './appeals.service';

@Module({ providers: [AppealsService], exports: [AppealsService] })
export class AppealsModule {}
