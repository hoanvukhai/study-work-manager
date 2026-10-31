import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class QuickAddDto {
  @IsString()
  @IsNotEmpty({ message: 'Hãy gõ nội dung việc cần thêm' })
  @MaxLength(500, { message: 'Tối đa 500 ký tự' })
  text: string;
}
