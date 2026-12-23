import { ModalProps } from '@/contexts/ModalContext';
import api from '@/lib/api';
import { setAccessToken } from '@/lib/auth';
import { processFail, processFinish, processStart, processSuccess } from '@/lib/process';
import { getData, getSecureCredentials, removeData, storeData, storeSecureCredentials } from '@/lib/storage';
import { AuthFormValues } from '@/model/auth';
import { JobType } from '@/constants/monthlyLoan';
import { User } from '@/model/user';
import { RouteParamList } from '@/types/navigation';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AxiosError } from 'axios';
import { Dispatch, SetStateAction } from 'react';

interface LoginProps {
  modal: ModalProps;
  values: AuthFormValues;
  setProcessing: Dispatch<SetStateAction<boolean>>;
  navigation: NativeStackNavigationProp<RouteParamList, 'Auth'>;
  setErrors: (errors: Record<string, string>) => void;
  resetForm: () => void;
  setAuth: (auth: User | null) => void;
  onSuccess?: () => void;
}

export const authLogin = async ({ modal, setProcessing, values, resetForm, setErrors, navigation, setAuth, onSuccess }: LoginProps) => {
  try {
    setProcessing(true);
    processStart(modal, 'Sedang mencoba login');
    const response = await api.post('/auth/login/mobile', values);
    if (response.status == 200) {
      const { userData, accessToken } = response.data;
      setAccessToken(accessToken);
      await storeData('auth', userData);
      // Simpan credential untuk biometric login
      await storeSecureCredentials(values.email, values.password);
      setAuth(userData);
      processSuccess(modal, 'Berhasil', 'Anda berhasil login', () => {
        processFinish(modal);
        setProcessing(false);
        resetForm();
        onSuccess?.();

        if (!userData.registration_at) {
          navigation.reset({ index: 0, routes: [{ name: 'Boarding' }] });
        } else {
          if (userData.role_level == 3) {
            navigation.reset({ index: 0, routes: [{ name: 'Courier' }] });
          } else if (userData.role_level == 4) {
            navigation.reset({ index: 0, routes: [{ name: 'Customer' }] });
          } else {
            navigation.reset({ index: 0, routes: [{ name: 'Other' }] });
          }
        }
      });
    }
  } catch (error) {
    const axiosError = error as AxiosError<Record<string, string>>;

    if (axiosError.response?.status == 400) {
      setErrors(axiosError.response?.data);
    } else {
      processFail(modal, 'Error', axiosError.response?.data?.message || 'Network Error');
    }
  } finally {
    processFinish(modal, () => {
      setProcessing(false);
    });
  }
};

interface BiometricLoginProps {
  modal: ModalProps;
  navigation: NativeStackNavigationProp<RouteParamList, 'Auth'>;
  setAuth: (auth: User | null) => void;
  setProcessing: Dispatch<SetStateAction<boolean>>;
}

export const authLoginWithBiometric = async ({ modal, navigation, setAuth, setProcessing }: BiometricLoginProps) => {
  try {
    setProcessing(true);
    processStart(modal, 'Memverifikasi biometrik...');

    // Ambil credential tersimpan (disimpan saat login biasa berhasil)
    const credentials = await getSecureCredentials();

    if (!credentials) {
      processFail(modal, 'Gagal', 'Data login tidak ditemukan. Silakan login dengan email & password terlebih dahulu.');
      return;
    }

    // Re-login dengan credential yang tersimpan
    const response = await api.post('/auth/login/mobile', {
      email: credentials.email,
      password: credentials.password,
    });

    if (response.status === 200) {
      const { userData, accessToken } = response.data;
      setAccessToken(accessToken);
      await storeData('auth', userData);
      setAuth(userData);
      processSuccess(modal, 'Berhasil', 'Selamat datang kembali!', () => {
        processFinish(modal);
        setProcessing(false);
        if (!userData.registration_at) {
          navigation.reset({ index: 0, routes: [{ name: 'Boarding' }] });
        } else if (userData.role_level === 3) {
          navigation.reset({ index: 0, routes: [{ name: 'Courier' }] });
        } else if (userData.role_level === 4) {
          navigation.reset({ index: 0, routes: [{ name: 'Customer' }] });
        } else {
          navigation.reset({ index: 0, routes: [{ name: 'Other' }] });
        }
      });
    }
  } catch (error) {
    const axiosError = error as AxiosError<Record<string, string>>;
    const msg = axiosError.response?.data?.message || 'Login gagal. Silakan login dengan email & password.';
    processFail(modal, 'Gagal', msg);
  } finally {
    processFinish(modal, () => {
      setProcessing(false);
    });
  }
};

interface ChangePasswordProps {
  modal: ModalProps;
  values: {
    current_password?: string;
    password: string;
    confirm_password: string;
  };
  userId: string;
  setProcessing: Dispatch<SetStateAction<boolean>>;
  navigation: NativeStackNavigationProp<RouteParamList, 'Boarding'>;
  setAuth: (auth: User | null) => void;
  setErrors: (errors: Record<string, string>) => void;
}

export const authChangePasswordBoarding = async ({ modal, values, userId, setProcessing, navigation, setAuth, setErrors }: ChangePasswordProps) => {
  try {
    setProcessing(true);
    processStart(modal, 'Sedang memproses perubahan password');
    const response = await api.put(`/auth/change-password/${userId}`, values);
    if (response.status == 200) {
      const storeAuth = await getData('auth');
      if (storeAuth) {
        storeAuth.registration_at = new Date().toISOString();
        await storeData('auth', storeAuth);
        setAuth(storeAuth);
      }

      processSuccess(modal, 'Berhasil', 'Password Anda berhasil diperbarui', () => {
        processFinish(modal);
        setProcessing(false);

        const role = storeAuth?.role_level ?? storeAuth?.user?.role_level;
        if (role === 3) {
          navigation.reset({ index: 0, routes: [{ name: 'Courier' }] });
        } else if (role === 4) {
          navigation.reset({ index: 0, routes: [{ name: 'Customer' }] });
        } else {
          navigation.reset({ index: 0, routes: [{ name: 'Other' }] });
        }
      });
    }
  } catch (error) {
    const axiosError = error as AxiosError<Record<string, string>>;

    if (axiosError.response?.status == 400) {
      setErrors(axiosError.response?.data);
      processFail(modal, 'Gagal', 'Ada kesalahan pada pengisian data');
    } else {
      processFail(modal, 'Error', axiosError.response?.data?.message || 'Network Error');
    }
  } finally {
    processFinish(modal, () => {
      setProcessing(false);
    });
  }
};

interface SendEmailVerificationProps {
  modal: ModalProps;
  setSending: (sending: boolean) => void;
}

export const authSendEmailVerification = async ({ modal, setSending }: SendEmailVerificationProps) => {
  try {
    setSending(true);
    processStart(modal, 'Mengirim link verifikasi email...');
    const response = await api.post('/auth/send-verification');
    if (response.status === 200) {
      processSuccess(modal, 'Sukses', response.data.message || 'Tautan verifikasi email berhasil dikirim.');
    }
  } catch (error) {
    const axiosError = error as AxiosError<Record<string, string>>;
    processFail(modal, 'Gagal', axiosError.response?.data?.message || 'Gagal mengirim email verifikasi.');
  } finally {
    processFinish(modal, () => {
      setSending(false);
    });
  }
};

interface DeleteAccountProps {
  modal: ModalProps;
  setProcessing: Dispatch<SetStateAction<boolean>>;
  navigation: NativeStackNavigationProp<RouteParamList, any>;
  setAuth: (auth: User | null) => void;
}

export const authDeleteAccount = async ({ modal, setProcessing, navigation, setAuth }: DeleteAccountProps) => {
  try {
    setProcessing(true);
    processStart(modal, 'Sedang memproses penghapusan akun...');
    const response = await api.delete('/auth/delete-account');
    if (response.status === 200) {
      setAccessToken('');
      await storeData('auth', null);
      setAuth(null);
      processSuccess(modal, 'Berhasil', 'Akun Anda telah berhasil dihapus.', () => {
        processFinish(modal);
        setProcessing(false);
        navigation.reset({
          index: 0,
          routes: [{ name: 'Start' }],
        });
      });
    }
  } catch (error) {
    const axiosError = error as AxiosError<Record<string, string>>;
    processFail(modal, 'Gagal', axiosError.response?.data?.message || 'Gagal menghapus akun.');
  } finally {
    processFinish(modal, () => {
      setProcessing(false);
    });
  }
};

interface RegularChangePasswordProps {
  modal: ModalProps;
  values: {
    current_password?: string;
    password: string;
    confirm_password: string;
  };
  userId: string;
  setProcessing: Dispatch<SetStateAction<boolean>>;
  navigation: NativeStackNavigationProp<RouteParamList, any>;
  setErrors: (errors: Record<string, string>) => void;
  onSuccess?: () => void;
}

export const authChangePassword = async ({ modal, values, userId, setProcessing, navigation, setErrors, onSuccess }: RegularChangePasswordProps) => {
  try {
    setProcessing(true);
    processStart(modal, 'Sedang memproses perubahan password');
    const response = await api.put(`/auth/change-password/${userId}`, values);
    if (response.status == 200) {
      processSuccess(modal, 'Berhasil', 'Password Anda berhasil diperbarui', () => {
        processFinish(modal);
        setProcessing(false);
        onSuccess?.();
        navigation.goBack();
      });
    }
  } catch (error) {
    const axiosError = error as AxiosError<Record<string, string>>;

    if (axiosError.response?.status == 400) {
      setErrors(axiosError.response?.data);
      processFail(modal, 'Gagal', 'Ada kesalahan pada pengisian data');
    } else {
      processFail(modal, 'Error', axiosError.response?.data?.message || 'Network Error');
    }
  } finally {
    processFinish(modal, () => {
      setProcessing(false);
    });
  }
};

interface LogoutProps {
  modal: ModalProps;
  setProcessing: Dispatch<SetStateAction<boolean>>;
  navigation: NativeStackNavigationProp<RouteParamList, any>;
  setAuth: (auth: User | null) => void;
}

export const authLogout = async ({ modal, setProcessing, navigation, setAuth }: LogoutProps) => {
  try {
    setProcessing(true);
    processStart(modal, 'Sedang keluar...');
    const response = await api.delete('/auth/logout');
    if (response.status === 200) {
      setAccessToken(null);
      await removeData('auth');
      setAuth(null);
      processSuccess(modal, 'Berhasil', 'Anda berhasil keluar dari aplikasi', () => {
        processFinish(modal);
        setProcessing(false);
        navigation.reset({
          index: 0,
          routes: [{ name: 'Start' }],
        });
      });
    }
  } catch (error) {
    setAccessToken(null);
    await removeData('auth');
    setAuth(null);
    processSuccess(modal, 'Berhasil', 'Anda keluar dari aplikasi', () => {
      processFinish(modal);
      setProcessing(false);
      navigation.reset({
        index: 0,
        routes: [{ name: 'Start' }],
      });
    });
  } finally {
    processFinish(modal, () => {
      setProcessing(false);
    });
  }
};

export interface RegisterBranchOption {
  id: string;
  name: string;
  address?: string;
  eligible_for_monthly?: boolean;
}

export interface RegisterJobTypeOption {
  value: JobType;
  label: string;
  eligible_for_monthly: boolean;
}

export interface RegisterOptionsData {
  branches: RegisterBranchOption[];
  job_types: RegisterJobTypeOption[];
}

export interface RegisterPayload {
  full_name: string;
  email: string;
  phone_number: string;
  password: string;
  confirm_password: string;
  branch_id: string;
  national_id: string;
  place_of_birth: string;
  date_of_birth: string;
  gender: string;
  religion: string;
  marital_status: string;
  address: {
    province_id: string;
    regency_id: string;
    district_id: string;
    sub_district_id: string;
    neighborhood_unit?: string;
    community_unit?: string;
    postal_code: number;
    address: string;
  };
  job: {
    job_type: JobType;
    company_name: string;
    position: string;
    salary: number;
    address: string;
  };
}

export const authGetRegisterOptions = async (): Promise<RegisterOptionsData> => {
  const response = await api.get<{ success: boolean; data: RegisterOptionsData }>('/auth/register-options');
  return response.data.data;
};

interface RegisterProps {
  modal: ModalProps;
  payload: RegisterPayload;
  setProcessing: Dispatch<SetStateAction<boolean>>;
  navigation: NativeStackNavigationProp<RouteParamList, 'Register'>;
  setAuth: (auth: User | null) => void;
  onFieldErrors?: (fieldErrors: Record<string, string>, summaryMessage: string) => void;
}

export const authRegister = async ({ modal, payload, setProcessing, navigation, setAuth, onFieldErrors }: RegisterProps): Promise<void> => {
  try {
    setProcessing(true);
    processStart(modal, 'Mendaftarkan akun nasabah...');
    const response = await api.post('/auth/register', payload);
    if (response.status === 201) {
      const { user, accessToken, message } = response.data;
      setAccessToken(accessToken);
      await storeData('auth', user);
      await storeSecureCredentials(payload.email, payload.password);
      setAuth(user);
      processSuccess(modal, 'Pendaftaran Berhasil', message || 'Akun berhasil dibuat. Silakan cek email Anda untuk verifikasi.', () => {
        processFinish(modal);
        setProcessing(false);
        navigation.reset({ index: 0, routes: [{ name: 'Customer' }] });
      });
    }
  } catch (error) {
    const axiosError = error as AxiosError<Record<string, unknown>>;
    const responseData = axiosError.response?.data;

    const collectedErrors: Record<string, string> = {};
    if (responseData && typeof responseData === 'object') {
      const nestedErrors = responseData.errors;
      if (nestedErrors && typeof nestedErrors === 'object' && !Array.isArray(nestedErrors)) {
        Object.entries(nestedErrors as Record<string, unknown>).forEach(([key, val]) => {
          if (typeof val === 'string' && val.trim()) {
            collectedErrors[key] = val;
          }
        });
      } else {
        Object.entries(responseData).forEach(([key, val]) => {
          if (key !== 'message' && typeof val === 'string' && val.trim()) {
            collectedErrors[key] = val;
          }
        });
      }
    }

    const firstFieldError = Object.values(collectedErrors)[0];
    const msg =
      firstFieldError || (typeof responseData?.message === 'string' ? responseData.message : undefined) || 'Gagal melakukan pendaftaran akun.';

    if (onFieldErrors) {
      onFieldErrors(collectedErrors, msg);
    }

    if (axiosError.response?.status === 400 && Object.keys(collectedErrors).length > 0 && onFieldErrors) {
      processFinish(modal);
    } else {
      processFail(modal, 'Pendaftaran Gagal', msg);
    }
  } finally {
    processFinish(modal, () => {
      setProcessing(false);
    });
  }
};
