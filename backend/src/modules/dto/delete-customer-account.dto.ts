import { ApiProperty } from '@nestjs/swagger';
import { Equals, IsString, MaxLength, MinLength } from 'class-validator';

export class DeleteCustomerAccountDto {
  @ApiProperty({ maxLength: 128 })
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  currentPassword!: string;

  @ApiProperty({ enum: ['DELETE'] })
  @IsString()
  @Equals('DELETE')
  confirmation!: string;
}
