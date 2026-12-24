import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  Query,
  Param,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';

import { UserRole } from '../../generated/prisma/enums';

import { Roles } from '../auth/decorators/roles.decorator';

import { CustomersService } from './customers.service';

import { CreateCustomerDto } from './dto/create-customer.dto';
import { CustomerQueryDto } from './dto/customer-query.dto';
import { CheckDuplicatesDto } from './dto/check-duplicates.dto';
import { CreateServiceLocationDto } from './dto/create-service-location.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';

@Controller('customers')
@Roles(
  UserRole.INTAKE_STAFF,
  UserRole.COORDINATOR,
)
export class CustomersController {
  constructor(
    private readonly customersService: CustomersService,
  ) {}

  // 01. Register customer

  @Post()
  @Roles(UserRole.INTAKE_STAFF)
  create(
    @Body() dto: CreateCustomerDto,
  ) {
    return this.customersService.create(dto);
  }

  // 02. Check possible duplicate contacts

  @Post('check-duplicates')
  @Roles(UserRole.INTAKE_STAFF)
  @HttpCode(HttpStatus.OK)
  checkDuplicates(
    @Body() dto: CheckDuplicatesDto,
  ) {
    return this.customersService.checkDuplicates(dto);
  }

  // 03. List and search customers

  @Get()
  findAll(
    @Query() query: CustomerQueryDto,
  ) {
    return this.customersService.findAll(query);
  }

  // 04. Get customer details

  @Get(':id')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.customersService.findOne(id);
  }

  // 05. Create service location

  @Post(':id/locations')
  @Roles(UserRole.INTAKE_STAFF)
  createLocation(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateServiceLocationDto,
  ) {
    return this.customersService.createLocation(
      id,
      dto,
    );
  }

  // 06. Get customer service locations

  @Get(':id/locations')
  findLocations(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.customersService.findLocations(id);
  }

  // 07. Update customer details and status

  @Patch(':id')
  @Roles(UserRole.INTAKE_STAFF)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCustomerDto,
  ) {
    return this.customersService.update(
      id,
      dto,
    );
  }
}