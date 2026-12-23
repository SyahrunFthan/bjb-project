import { InterestType } from '@/constants/monthlyLoan';

export interface TenorModel {
  id: string;
  name: string;
  duration_day: number | null;
  duration_month: number | null;
  interest_rate: number;
  interest_type?: InterestType;
  min_amount?: number | null;
  allowed_amounts?: number[] | null;
  status: string;
  created_by: string;
}
