import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../database/prisma.service';
import { UserRole } from '../../generated/prisma/enums';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  async findEligibleTechnicians() {
    return this.prisma.user.findMany({
      where: {
        role: UserRole.TECHNICIAN,
        isActive: true,
      },

      select: {
        id: true,
        name: true,
      },

      orderBy: [
        { name: 'asc' },
        { id: 'asc' },
      ],
    });
  }
}