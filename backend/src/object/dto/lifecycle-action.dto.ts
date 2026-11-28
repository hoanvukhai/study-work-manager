import { IsIn } from 'class-validator';

/** Lưu trữ từng mục đã bỏ (22/11): chỉ còn vào Thùng rác và khôi phục. Lưu trữ cả Không gian vẫn có ở PATCH /spaces/:id. */
export class LifecycleActionDto {
  @IsIn(['TRASH', 'RESTORE'], {
    message: 'Hành động phải là TRASH hoặc RESTORE',
  })
  action: 'TRASH' | 'RESTORE';
}
