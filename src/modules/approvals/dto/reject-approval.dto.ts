import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class RejectApprovalDto {
  @ApiPropertyOptional({ example: 'Budget exceeded for this month' })
  @IsOptional()
  @IsString()
  reason?: string;
}
