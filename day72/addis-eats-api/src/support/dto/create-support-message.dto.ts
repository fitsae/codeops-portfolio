import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';

export class CreateSupportMessageDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name!: string;

  @IsString()
  @Matches(/^(\+251|0)9\d{8}$/, {
    message: 'phone must look like 0911234567 or +251911234567',
  })
  phone!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  message!: string;
}
