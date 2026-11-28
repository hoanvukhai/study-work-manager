import { IsBoolean, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { STEP_TEXT_MAX } from '../steps';

/** Một bước của Việc (QD-76). */
export class StepDto {
  @IsString()
  @IsNotEmpty({ message: 'Tên bước không được để trống' })
  @MaxLength(STEP_TEXT_MAX, { message: `Tên bước tối đa ${STEP_TEXT_MAX} ký tự` })
  text: string;

  @IsBoolean({ message: 'Trạng thái bước phải là đúng / sai' })
  done: boolean;
}
