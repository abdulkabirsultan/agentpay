import { IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateIntentDto {
  @ApiProperty({ example: 'Pay Acme Supplies 250000 for last month\'s delivery to GTB 0123456789' })
  @IsString()
  message!: string;
}

export class QueryPaymentsDto {
  @ApiPropertyOptional({ enum: ['PENDING_VERIFICATION', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'EXECUTED', 'FAILED'] })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ example: '20' })
  @IsOptional()
  @IsString()
  limit?: string;

  @ApiPropertyOptional({ example: '0' })
  @IsOptional()
  @IsString()
  offset?: string;
}
