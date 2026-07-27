import { IsEmail, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '../../../shared/enums/user-role.enum';

export class RegisterDto {
  @ApiProperty({ example: 'tolu@company.ng' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'Tolu Adeyemi' })
  @IsString()
  @MinLength(2)
  name!: string;

  @ApiProperty({ example: 'securePassword123', minLength: 6 })
  @IsString()
  @MinLength(6)
  password!: string;

  @ApiProperty({ enum: UserRole, example: UserRole.STAFF })
  @IsEnum(UserRole)
  role!: UserRole;

  @ApiPropertyOptional({ description: 'Manager user ID for approval routing' })
  @IsOptional()
  @IsString()
  managerId?: string;
}
