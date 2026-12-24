import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class ClockService {
  private readonly fixedTime?: Date;

  constructor(
    configService: ConfigService,
  ) {
    const configuredTime =
      configService.get<string>('DEMO_CLOCK_ISO');

    if (configuredTime) {
      if (
        configService.get<string>('NODE_ENV') ===
        'production'
      ) {
        throw new Error(
          'Demonstration clock is not allowed in production',
        );
      }

      const parsedTime = new Date(configuredTime);

      if (
        Number.isNaN(parsedTime.getTime()) ||
        !configuredTime.endsWith('Z')
      ) {
        throw new Error(
          'DEMO_CLOCK_ISO must contain a valid UTC timestamp',
        );
      }

      this.fixedTime = parsedTime;
    }
  }

  now(): Date {
    return this.fixedTime
      ? new Date(this.fixedTime.getTime())
      : new Date();
  }
}