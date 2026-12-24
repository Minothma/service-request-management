import { Controller, Get } from '@nestjs/common';

import { UserRole } from '../../generated/prisma/enums';

import { Roles } from '../auth/decorators/roles.decorator';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
  ) {}

  @Get('technicians')
  @Roles(UserRole.COORDINATOR)
  findEligibleTechnicians() {
    return this.usersService.findEligibleTechnicians();
  }
}