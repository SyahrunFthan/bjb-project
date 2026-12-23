import { Customer } from '@/model/customer';
import { Loan } from '@/model/loan';

export type CustomerRouteParamList = {
  Dashboard: undefined;
  History: undefined;
  Profile: undefined;
};

export type CourierRouteParamList = {
  Dashboard: undefined;
  CourierLoan: undefined;
  CustomerCourier: undefined;
  Profile: undefined;
  Monitoring: undefined;
  CourierDisbursement: undefined;
};

export type OtherRouteParamList = {
  Dashboard: undefined;
  Attendance: undefined;
  Profile: undefined;
};

export type RouteParamList = {
  Splash: undefined;
  Maintenance: undefined;
  Start: undefined;
  Auth: undefined;
  Register: undefined;
  Customer: undefined;
  Courier: undefined;
  Other: undefined;
  Attendance: undefined;
  FaceCamera: {
    mode: 'register' | 'clock-in' | 'clock-out';
    isSimulated?: boolean;
    onSuccess?: () => void;
  };
  CustomerCreate: undefined;
  Boarding: undefined;
  CustomerEdit: {
    customer: Customer;
  };
  CourierLoanCreate: undefined;
  CourierLoanEdit: {
    loan: Loan;
  };
  LoanSurvey: {
    loan: Loan;
  };
  CourierCollection: undefined;
  CourierCollectionDetail: {
    loanId: string;
  };
  Monitoring: undefined;
  CourierLoan: undefined;
  Terms: undefined;
  Help: undefined;
  DeleteAccount: undefined;
  Secure: undefined;
  Personal: undefined;
  CourierProfile: undefined;
  Notification: undefined;
  LoanItem: {
    loanId: string;
  };
  MonthlyLoanApply: undefined;
  PaymentReceipt: {
    paymentId: string;
  };
  Activity: undefined;
  LeaveRequestList: undefined;
  LeaveRequestCreate: undefined;
  LeaveRequestDetail: {
    id: string;
  };
  CourierDisbursement: undefined;
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RouteParamList {}
  }
}
