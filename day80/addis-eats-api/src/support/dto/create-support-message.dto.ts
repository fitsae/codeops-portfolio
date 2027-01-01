import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';

export class CreateSupportMessageDto {
  @ApiProperty({ example: 'Abebe' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name!: string;

  @ApiProperty({
    example: '+251911234567',
    description: 'Must look like 0911234567 or +251911234567.',
  })
  @IsString()
  @Matches(/^(\+251|0)9\d{8}$/, {
    message: 'phone must look like 0911234567 or +251911234567',
  })
  phone!: string;

  @ApiProperty({ example: 'My order is late' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  message!: string;
}
