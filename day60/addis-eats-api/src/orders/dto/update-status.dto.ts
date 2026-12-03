import { IsIn } from 'class-validator';

export class UpdateStatusDto {
  @IsIn(['PENDING', 'PREPARING', 'DELIVERED', 'CANCELLED'])
  status: string;
}
