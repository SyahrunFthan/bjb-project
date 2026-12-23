import { JobType, LoanScopeType, MaritalRuleType, SubmissionModeType } from '@/constants/monthlyLoan';

export interface RequirementDocument {
  id: string;
  name: string;
  document_type: 'pdf' | 'image' | 'all';
  rank: number;
  is_required: boolean;
  loan_scope?: LoanScopeType;
  applicable_jobs?: JobType[] | null;
  marital_rule?: MaritalRuleType;
  submission_mode?: SubmissionModeType;
  created_by: string;
}
