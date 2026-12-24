import { Transform } from 'class-transformer';

import {
  ValidateIf,
  IsString,
  IsNotEmpty,
  IsEmail,
  IsEnum,
  MaxLength,
} from 'class-validator';

import {
  CustomerStatus,
} from '../../../generated/prisma/enums';

export class UpdateCustomerDto {
  @ValidateIf((_, value) => value !== undefined)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name?: string;

  @ValidateIf((_, value) => value !== undefined)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  contactName?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  phone?: string;

  @ValidateIf((_, value) => value !== undefined)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string'
      ? value.trim().toLowerCase()
      : value,
  )
  @IsEmail()
  @MaxLength(254)
  email?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(CustomerStatus)
  status?: CustomerStatus;
}