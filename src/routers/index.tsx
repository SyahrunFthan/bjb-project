import AuthScreen from '@/screens/auth';
import RegisterScreen from '@/screens/auth/register';
import BoardingScreen from '@/screens/boarding';
import MonthlyLoanApplyScreen from '@/screens/customers/apply';
import ActivityScreen from '@/screens/couriers/activities';
import CourierCollectionScreen from '@/screens/couriers/collection';
import CourierCollectionDetailScreen from '@/screens/couriers/collection/detail';
import CourierDisbursementScreen from '@/screens/couriers/disbursements';
import CustomerCreateScreen from '@/screens/couriers/customers/create';
import CustomerEditScreen from '@/screens/couriers/customers/edit';
import CourierLoanCreateScreen from '@/screens/couriers/loans/create';
import CourierLoanEditScreen from '@/screens/couriers/loans/edit';
import LoanSurveyScreen from '@/screens/couriers/loans/survey';
import LoanItemScreen from '@/screens/customers/history/item';
import PaymentReceiptScreen from '@/screens/customers/history/receipt';
import LeaveRequestListScreen from '@/screens/leaves';
import LeaveRequestCreateScreen from '@/screens/leaves/create';
import LeaveRequestDetailScreen from '@/screens/leaves/detail';
import MaintenanceScreen from '@/screens/maintenance';
import NotificationScreen from '@/screens/notifications';
import CourierProfileScreen from '@/screens/profiles/courier';
import DeleteAccountScreen from '@/screens/profiles/delete-account';
import HelpScreen from '@/screens/profiles/help';
import PersonalScreen from '@/screens/profiles/personal';
import SecureScreen from '@/screens/profiles/secure';
import TermsScreen from '@/screens/profiles/terms';
import SplashScreen from '@/screens/splash';
import StartScreen from '@/screens/start';
import { RouteParamList } from '@/types/navigation';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import CourierRouter from './courier';
import CustomerRouter from './customer';
import OtherRouter from './other';
import FaceCameraScreen from '@/screens/others/camera/FaceCameraScreen';
import AttendanceScreen from '@/screens/others/attendances';

const Routes = () => {
  const Stack = createNativeStackNavigator<RouteParamList>();

  return (
    <Stack.Navigator initialRouteName="Splash" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Splash" component={SplashScreen} />
      <Stack.Screen name="Maintenance" component={MaintenanceScreen} />
      <Stack.Screen name="Start" component={StartScreen} />
      <Stack.Screen name="Auth" component={AuthScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="Customer" component={CustomerRouter} />
      <Stack.Screen name="Courier" component={CourierRouter} />
      <Stack.Screen name="Other" component={OtherRouter} />
      <Stack.Screen name="Attendance" component={AttendanceScreen} />
      <Stack.Screen name="FaceCamera" component={FaceCameraScreen} />
      <Stack.Screen name="CustomerCreate" component={CustomerCreateScreen} />
      <Stack.Screen name="CustomerEdit" component={CustomerEditScreen} />
      <Stack.Screen name="CourierLoanCreate" component={CourierLoanCreateScreen} />
      <Stack.Screen name="CourierLoanEdit" component={CourierLoanEditScreen} />
      <Stack.Screen name="LoanSurvey" component={LoanSurveyScreen} />
      <Stack.Screen name="CourierCollection" component={CourierCollectionScreen} />
      <Stack.Screen name="CourierCollectionDetail" component={CourierCollectionDetailScreen} />
      <Stack.Screen name="CourierDisbursement" component={CourierDisbursementScreen} />
      <Stack.Screen name="Boarding" component={BoardingScreen} />
      <Stack.Screen name="Terms" component={TermsScreen} />
      <Stack.Screen name="Help" component={HelpScreen} />
      <Stack.Screen name="DeleteAccount" component={DeleteAccountScreen} />
      <Stack.Screen name="Secure" component={SecureScreen} />
      <Stack.Screen name="Personal" component={PersonalScreen} />
      <Stack.Screen name="CourierProfile" component={CourierProfileScreen} />
      <Stack.Screen name="Notification" component={NotificationScreen} />
      <Stack.Screen name="LoanItem" component={LoanItemScreen} />
      <Stack.Screen name="MonthlyLoanApply" component={MonthlyLoanApplyScreen} />
      <Stack.Screen name="PaymentReceipt" component={PaymentReceiptScreen} />
      <Stack.Screen name="Activity" component={ActivityScreen} />
      <Stack.Screen name="LeaveRequestList" component={LeaveRequestListScreen} />
      <Stack.Screen name="LeaveRequestCreate" component={LeaveRequestCreateScreen} />
      <Stack.Screen name="LeaveRequestDetail" component={LeaveRequestDetailScreen} />
    </Stack.Navigator>
  );
};

export default Routes;
