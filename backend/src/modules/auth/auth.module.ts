import { Module } from '@nestjs/common';
import {
  ConfigModule,
  ConfigService,
} from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';

import { DatabaseModule } from '../../database/database.module';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { APP_GUARD } from '@nestjs/core';
import { RolesGuard } from './guards/roles.guard';

import {
  getJwtSecret,
  JWT_AUDIENCE,
  JWT_ISSUER,
  JWT_EXPIRATION_SECONDS,
} from './auth.constants';

@Module({
  imports: [
    ConfigModule,

    DatabaseModule,

    PassportModule.register({
      defaultStrategy: 'jwt',
    }),

    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],

      useFactory: (configService: ConfigService) => ({
        secret: getJwtSecret(configService),

        signOptions: {
          algorithm: 'HS256',
          expiresIn: JWT_EXPIRATION_SECONDS,
          issuer: JWT_ISSUER,
          audience: JWT_AUDIENCE,
        },
      }),
    }),
  ],

  controllers: [AuthController],

  providers: [
    AuthService,
    JwtStrategy,
    JwtAuthGuard,
    RolesGuard,

    {
      provide: APP_GUARD,
      useExisting: JwtAuthGuard,
    },

    {
      provide: APP_GUARD,
      useExisting: RolesGuard,
    },
  ],

  exports: [JwtAuthGuard],
})
export class AuthModule {}