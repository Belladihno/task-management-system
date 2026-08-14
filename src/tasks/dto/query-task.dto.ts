import { IsEnum, IsOptional } from 'class-validator';
import { TaskStatus } from '../enum/task-status.enum';

export class QueryTaskDto {
  @IsEnum(TaskStatus)
  @IsOptional()
  status?: TaskStatus;
}
