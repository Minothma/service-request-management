import {
  Controller,
  Post,
  Patch,
  Get,
  Body,
  Query,
  Param,
  ParseUUIDPipe,
  Res,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';

import type { Response } from 'express';

import { UserRole } from '../../generated/prisma/enums';

import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

import type { AuthenticatedUser } from '../auth/auth.types';

import { RequestsService } from './requests.service';
import { RequestLifecycleService } from './request-lifecycle.service';
import { RequestQueueService } from './request-queue.service';

import { CreateRequestDto } from './dto/create-request.dto';
import { UpdateRequestStatusDto } from './dto/update-request-status.dto';
import { UpdateRequestDto } from './dto/update-request.dto';
import { RecordProgressDto } from './dto/record-progress.dto';
import { RequestQueryDto } from './dto/request-query.dto';

@Controller('requests')
export class RequestsController {
  constructor(
    private readonly requestsService: RequestsService,
    private readonly lifecycleService: RequestLifecycleService,
    private readonly queueService: RequestQueueService,
  ) {}

  // ========================================================
  // 01. Create service request
  // ========================================================

  @Post()
  @Roles(UserRole.INTAKE_STAFF)
  async create(
    @Body() dto: CreateRequestDto,

    @CurrentUser()
    actor: AuthenticatedUser,

    @Res({ passthrough: true })
    response: Response,
  ) {
    const result = await this.requestsService.create(
      dto,
      actor,
    );

    response.status(
      result.replayed
        ? HttpStatus.OK
        : HttpStatus.CREATED,
    );

    return result;
  }

  // ========================================================
  // 02. Retrieve request queue
  // ========================================================

  @Get()
  @Roles(
    UserRole.INTAKE_STAFF,
    UserRole.COORDINATOR,
    UserRole.TECHNICIAN,
  )
  findAll(
    @Query() query: RequestQueryDto,

    @CurrentUser()
    actor: AuthenticatedUser,
  ) {
    return this.queueService.findAll(
      query,
      actor,
    );
  }

  // ========================================================
  // 03. Change request lifecycle status
  // ========================================================

  @Patch(':id/status')
  @Roles(
    UserRole.INTAKE_STAFF,
    UserRole.COORDINATOR,
    UserRole.TECHNICIAN,
  )
  changeStatus(
    @Param('id', ParseUUIDPipe) id: string,

    @Body() dto: UpdateRequestStatusDto,

    @CurrentUser()
    actor: AuthenticatedUser,
  ) {
    return this.lifecycleService.changeStatus(
      id,
      dto,
      actor,
    );
  }

  // ========================================================
  // 04. Correct request details
  // ========================================================

  @Patch(':id')
  @Roles(UserRole.INTAKE_STAFF)
  updateRequest(
    @Param('id', ParseUUIDPipe) id: string,

    @Body() dto: UpdateRequestDto,

    @CurrentUser()
    actor: AuthenticatedUser,
  ) {
    return this.lifecycleService.updateRequest(
      id,
      dto,
      actor,
    );
  }

  // ========================================================
  // 05. Record technician progress
  // ========================================================

  @Post(':id/progress')
  @Roles(UserRole.TECHNICIAN)
  @HttpCode(HttpStatus.OK)
  recordProgress(
    @Param('id', ParseUUIDPipe) id: string,

    @Body() dto: RecordProgressDto,

    @CurrentUser()
    actor: AuthenticatedUser,
  ) {
    return this.lifecycleService.recordProgress(
      id,
      dto,
      actor,
    );
  }

  // ========================================================
  // 06. Retrieve request details and event history
  // ========================================================

  @Get(':id')
  @Roles(
    UserRole.INTAKE_STAFF,
    UserRole.COORDINATOR,
    UserRole.TECHNICIAN,
  )
  findOne(
    @Param('id', ParseUUIDPipe) id: string,

    @CurrentUser()
    actor: AuthenticatedUser,
  ) {
    return this.lifecycleService.findOne(
      id,
      actor,
    );
  }
}