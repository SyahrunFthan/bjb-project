import { JobType } from '@/constants/monthlyLoan';
import { User } from './user';

export interface DashboardStats {
  totalCustomers: number;
  activeLoansCount: number;
  totalDailyBillPaid: number;
  totalDailyBillUnpaid: number;
  totalMonthlyBill?: number;
  totalMonthlyBillPaid?: number;
  totalRemainingAmount?: number;
  totalEndingBalance?: number;
}

export interface RecentPayment {
  id: string;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  customerName: string;
}

export interface ActiveDelegation {
  id: string;
  original_employee_id: string;
  original_employee_name: string;
  start_date: string;
  end_date: string;
  reason: string;
}

export interface CourierDashboard {
  stats: DashboardStats;
  recentPayments: RecentPayment[];
  active_delegations?: ActiveDelegation[];
}

export interface CourierDashboardResponse {
  success: boolean;
  message: string;
  data: CourierDashboard;
}

export interface CustomerDashboardStats {
  totalActiveLoan: number;
  totalRemainingAmount: number;
}

export interface CustomerDashboardNextInstallment {
  dueDate: string | null;
  amount: number;
}

export interface CustomerDashboardProgress {
  paidInstallmentsCount: number;
  totalInstallmentsCount: number;
  progressPercentage: number;
  progressMessage: string;
}

export interface CustomerDashboardTransaction {
  id: string;
  title: string;
  date: string;
  amount: number;
  status: string;
}

export interface LatestMonthlyLoanSummary {
  id: string;
  amount: number;
  submission_status: string;
  loan_status: string;
  rejection_reason: string | null;
  employee_id: string | null;
  survey_submitted?: boolean;
  survey_verified_at?: string | null;
  tenor_name: string | null;
  createdAt: string;
}

export interface CustomerMonthlyEligibilitySummary {
  email_verified: boolean;
  branch_eligible?: boolean;
  domicile_eligible?: boolean;
  area_eligible?: boolean;
  customer_branches?: string[];
  customer_regency?: string | null;
  required_branch_name?: string;
  required_domicile_name?: string;
  area_ineligible_reason?: string | null;
  job_type: JobType | null;
  job_type_label: string | null;
  job_eligible: boolean;
  marital_status: string;
  has_active_or_pending_monthly: boolean;
  latest_monthly_loan: LatestMonthlyLoanSummary | null;
}

export interface CustomerDashboardData {
  user?: User;
  customer: {
    full_name: string;
    status: string;
    marital_status?: string;
  };
  monthlyEligibility?: CustomerMonthlyEligibilitySummary;
  stats: CustomerDashboardStats;
  nextInstallment: CustomerDashboardNextInstallment;
  progress: CustomerDashboardProgress;
  recentTransactions: CustomerDashboardTransaction[];
}

export interface CustomerDashboardResponse {
  success: boolean;
  message: string;
  data: CustomerDashboardData;
}
