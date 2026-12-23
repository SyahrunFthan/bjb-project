import { JobType } from '@/constants/monthlyLoan';

export interface CustomerJob {
  id?: string;
  customer_id?: string;
  job_type?: JobType | null;
  company_name: string;
  position: string;
  salary: number;
  address: string;
  created_by?: string;
  updated_by?: string;
  createdAt?: string;
  updatedAt?: string;
}
