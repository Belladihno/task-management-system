import {
  BeforeInsert,
  Column,
  CreateDateColumn,
  Entity,
  PrimaryColumn,
} from 'typeorm';
import { v7 as uuidv7 } from 'uuid';
import { TaskStatus } from '../enum/task-status.enum';

@Entity('tasks')
export class Task {
  @PrimaryColumn('uuid')
  id!: string;

  @Column()
  title!: string;

  @Column({ nullable: true })
  description!: string;

  @Column({
    type: 'enum',
    enum: TaskStatus,
    default: TaskStatus.PENDING,
  })
  status!: TaskStatus;

  @Column({ type: 'timestamp', nullable: true })
  dueDate!: Date;

  @CreateDateColumn()
  createdAt!: Date;

  @BeforeInsert()
  generateId() {
    this.id = uuidv7();
  }
}
