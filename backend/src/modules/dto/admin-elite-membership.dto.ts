import { IsIn } from 'class-validator';

export class AdminEliteMembershipDto {
  @IsIn(['NOT_ENROLLED', 'ACTIVE', 'SUSPENDED'])
  status!: 'NOT_ENROLLED' | 'ACTIVE' | 'SUSPENDED';
}
