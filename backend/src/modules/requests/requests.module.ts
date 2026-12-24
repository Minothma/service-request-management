import { Module } from '@nestjs/common';

import { DatabaseModule } from '../../database/database.module';

import { ClockModule } from '../../common/clock/clock.module';

import { RequestsController } from './requests.controller';

import { RequestsService } from './requests.service';

import { RequestLifecycleService } from './request-lifecycle.service';

import { RequestQueueService } from './request-queue.service';

@Module({
  imports: [
    DatabaseModule,
    ClockModule,
  ],

  controllers: [
    RequestsController,
  ],

  providers: [
    RequestsService,
    RequestLifecycleService,
    RequestQueueService,
  ],
})
export class RequestsModule {}