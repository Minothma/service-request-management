import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';
import { compare, hash } from 'bcryptjs';
import { randomBytes } from 'node:crypto';

import { PrismaService } from '../../database/prisma.service';
import { LoginDto } from './dto/login.dto';
import { AuthenticatedUser } from './auth.types';
import { JWT_EXPIRATION_SECONDS } from './auth.constants';

@Injectable()
export class AuthService {
  private readonly dummyHashPromise = hash(
    randomBytes(32).toString('hex'),
    12,
  );

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: LoginDto) {
    if (Buffer.byteLength(dto.password, 'utf8') > 72) {
      throw new UnauthorizedException(
        'Invalid email or password',
      );
    }

    const user = await this.prisma.user.findUnique({
      where: {
        email: dto.email,
      },
    });

    const passwordHash =
      user?.passwordHash ?? (await this.dummyHashPromise);

    const isPasswordValid = await compare(
      dto.password,
      passwordHash,
    );

    if (!user || !user.isActive || !isPasswordValid) {
      throw new UnauthorizedException(
        'Invalid email or password',
      );
    }

    const authenticatedUser: AuthenticatedUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };

    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
    });

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: JWT_EXPIRATION_SECONDS,
      user: authenticatedUser,
    };
  }
}