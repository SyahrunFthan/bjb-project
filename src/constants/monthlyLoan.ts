import { Option } from '@/types/global';

export type JobType = 'asn_pns' | 'asn_pppk' | 'honorer' | 'wiraswasta' | 'karyawan_swasta' | 'other';
export type InterestType = 'flat' | 'declining';
export type LoanScopeType = 'all' | 'daily' | 'monthly';
export type MaritalRuleType = 'all' | 'married_only';
export type SubmissionModeType = 'upload' | 'physical_checklist';
export type LoanSourceType = 'employee' | 'customer_app';
export type HouseOwnershipStatus = 'own' | 'family' | 'rent' | 'official';
export type SurveyRecommendation = 'eligible' | 'ineligible';

export interface LoanSurveyData {
  house_ownership: HouseOwnershipStatus;
  recommendation: SurveyRecommendation;
  notes: string;
  photos: string[];
  latitude?: number | null;
  longitude?: number | null;
  submitted_by: string;
  submitted_by_name?: string;
  submitted_at: string;
}

export const houseOwnershipOptions: Option[] = [
  { label: 'Milik Sendiri', value: 'own' },
  { label: 'Milik Orang Tua / Keluarga', value: 'family' },
  { label: 'Kontrak / Sewa', value: 'rent' },
  { label: 'Rumah Dinas', value: 'official' },
];

export const surveyRecommendationOptions: Option[] = [
  { label: 'Layak Dibiayai', value: 'eligible' },
  { label: 'Tidak Layak', value: 'ineligible' },
];

export const MONTHLY_FIXED_AMOUNTS: ReadonlyArray<number> = [
  2520000, 3000000, 3540000, 4020000, 5040000, 6000000, 7020000, 7500000, 8040000, 8520000, 9000000, 10020000, 11040000, 12000000, 12540000, 13020000,
  14040000, 15000000,
];

export const ELIGIBLE_MONTHLY_JOBS: ReadonlyArray<JobType> = ['asn_pns', 'asn_pppk', 'honorer', 'wiraswasta', 'karyawan_swasta'];

export const jobTypeLabelMap: Record<JobType, string> = {
  asn_pns: 'Pegawai Negeri (ASN PNS)',
  asn_pppk: 'Pegawai Negeri (ASN PPPK)',
  honorer: 'Honorer',
  wiraswasta: 'Wiraswasta',
  karyawan_swasta: 'Karyawan Swasta',
  other: 'Lainnya',
};

export const jobTypeOptions: Option[] = [
  { label: 'Pegawai Negeri (ASN PNS)', value: 'asn_pns' },
  { label: 'Pegawai Negeri (ASN PPPK)', value: 'asn_pppk' },
  { label: 'Honorer', value: 'honorer' },
  { label: 'Wiraswasta', value: 'wiraswasta' },
  { label: 'Karyawan Swasta', value: 'karyawan_swasta' },
  { label: 'Lainnya', value: 'other' },
];

export interface DecliningScheduleItem {
  sequenceNumber: number;
  principal: number;
  interest: number;
  installment: number;
  remainingPrincipalAfter: number;
}

export interface DecliningSimulationResult {
  totalInterest: number;
  totalAmount: number;
  firstInstallment: number;
  lastInstallment: number;
  schedules: DecliningScheduleItem[];
}

export const calculateMonthlyDecliningPreview = (amount: number, interestRate: number, durationMonth: number): DecliningSimulationResult => {
  if (amount <= 0 || durationMonth <= 0) {
    return {
      totalInterest: 0,
      totalAmount: 0,
      firstInstallment: 0,
      lastInstallment: 0,
      schedules: [],
    };
  }

  const principalPerPeriod = amount / durationMonth;
  const rateRatio = interestRate / 100;
  const schedules: DecliningScheduleItem[] = [];
  let totalInterest = 0;
  let totalAmount = 0;

  for (let i = 0; i < durationMonth; i++) {
    const remainingStart = Math.max(0, amount - i * principalPerPeriod);
    const interest = Math.round(remainingStart * rateRatio);
    const principal = Math.round(principalPerPeriod);
    const installment = principal + interest;
    const remainingPrincipalAfter = Math.max(0, Math.round(remainingStart - principalPerPeriod));

    totalInterest += interest;
    totalAmount += installment;

    schedules.push({
      sequenceNumber: i + 1,
      principal,
      interest,
      installment,
      remainingPrincipalAfter,
    });
  }

  return {
    totalInterest,
    totalAmount,
    firstInstallment: schedules[0]?.installment ?? 0,
    lastInstallment: schedules[schedules.length - 1]?.installment ?? 0,
    schedules,
  };
};
