import { Transform } from 'class-transformer';

import {
  IsUUID,
  IsString,
  IsNotEmpty,
  MaxLength,
  IsEnum,
} from 'class-validator';

import {
  Priority,
} from '../../../generated/prisma/enums';

export class CreateRequestDto {
  @IsUUID()
  clientRequestId!: string;

  @IsUUID()
  customerId!: string;

  @IsUUID()
  serviceLocationId!: string;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  category!: string;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  description!: string;

  @IsEnum(Priority)
  priority!: Priority;
}