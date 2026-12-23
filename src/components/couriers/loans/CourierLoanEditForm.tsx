import { fetchCustomerDetails, fetchCustomerDocuments, fetchRequirementDocs, fetchTenors, loanUpdate } from '@/api/loan';
import { color } from '@/assets/color';
import { AppText } from '@/components/AppText';
import Button from '@/components/Button';
import Input from '@/components/Input';
import Select from '@/components/Select';
import SectionCard from '@/components/ui/SectionCard';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { calculateMonthlyDecliningPreview, JobType, MONTHLY_FIXED_AMOUNTS } from '@/constants/monthlyLoan';
import { Rules, useFormContext } from '@/contexts/FormContext';
import { useModal } from '@/hooks/useModal';
import { formatCurrency } from '@/lib/formatter';
import { Customer } from '@/model/customer';
import { CustomerDocument } from '@/model/customerDocument';
import { Loan } from '@/model/loan';
import { RequirementDocument } from '@/model/requirementDocument';
import { TenorModel } from '@/model/tenor';
import { RouteParamList } from '@/types/navigation';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import CustomerAddressSection from './CustomerAddressSection';
import CustomerJobSection from './CustomerJobSection';
import CustomerSelectSection from './CustomerSelectSection';
import LoanPreview from './LoanPreview';
import RequiredDocumentsSection from './RequiredDocumentsSection';

interface Props {
  loan: Loan;
}

const CourierLoanEditForm = ({ loan }: Props) => {
  const navigation = useNavigation<NativeStackNavigationProp<RouteParamList>>();
  const modal = useModal();
  const form = useFormContext();
  const { values, errors, register, unregister, setValue, getValue, validateForm, resetForm } = form;

  const [tenors, setTenors] = useState<TenorModel[]>([]);
  const [requirementDocs, setRequirementDocs] = useState<RequirementDocument[]>([]);
  const [uploadedDocs, setUploadedDocs] = useState<CustomerDocument[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  const [loadingData, setLoadingData] = useState<boolean>(true);
  const [loadingDocs, setLoadingDocs] = useState<boolean>(false);
  const [processing, setProcessing] = useState<boolean>(false);

  useEffect(() => {
    register('customer_id', [Rules.required('Nasabah wajib dipilih')]);
    register('tenor_id', [Rules.required('Tenor wajib dipilih')]);
    register('amount', [Rules.required('Nominal pinjaman wajib diisi'), Rules.pattern(/^[0-9]+$/, 'Nominal pinjaman hanya boleh berisi angka')]);
    resetForm();

    const initData = async () => {
      setLoadingData(true);
      await fetchTenors(setTenors, () => {}, modal);
      await fetchRequirementDocs(setRequirementDocs, () => {}, modal);
      if (loan) {
        setValue('customer_id', loan.customer_id);
        setValue('tenor_id', loan.tenor_id);
        setValue('amount', String(Math.floor(loan.amount)));
      }
      setLoadingData(false);
    };
    initData();

    return () => {
      unregister('customer_id');
      unregister('tenor_id');
      unregister('amount');
    };
  }, [register, loan, unregister]);

  const customerId = values.customer_id as string | undefined;

  useEffect(() => {
    if (customerId) {
      setLoadingDocs(true);
      fetchCustomerDetails(customerId)
        .then(customer => {
          if (customer) {
            setSelectedCustomer(customer);
            setValue('address', undefined);
            setValue('job', undefined);
          }
        })
        .catch(err => console.error('Error fetching customer details:', err));

      fetchCustomerDocuments(customerId, setUploadedDocs, setLoadingDocs, modal);
    } else {
      setUploadedDocs([]);
      setSelectedCustomer(null);
      setValue('address', undefined);
      setValue('job', undefined);
    }
  }, [customerId]);

  useEffect(() => {
    if (selectedCustomer) {
      if (!selectedCustomer.address) {
        register('address.province_id', [Rules.required('Provinsi wajib dipilih')]);
        register('address.regency_id', [Rules.required('Kabupaten/Kota wajib dipilih')]);
        register('address.district_id', [Rules.required('Kecamatan wajib dipilih')]);
        register('address.sub_district_id', [Rules.required('Kelurahan/Desa wajib dipilih')]);
        register('address.postal_code', [Rules.required('Kode pos wajib diisi'), Rules.pattern(/^[0-9]{5}$/, 'Kode pos harus 5 digit angka')]);
        register('address.address', [Rules.required('Alamat lengkap wajib diisi')]);
      }
      if (!selectedCustomer.job) {
        register('job.job_type', [Rules.required('Kategori profesi wajib dipilih')]);
        register('job.company_name', [Rules.required('Nama perusahaan wajib diisi')]);
        register('job.position', [Rules.required('Jabatan wajib diisi')]);
        register('job.salary', [Rules.required('Gaji wajib diisi'), Rules.pattern(/^[0-9]+$/, 'Gaji harus berupa angka')]);
        register('job.address', [Rules.required('Alamat kantor wajib diisi')]);
      }
    }

    return () => {
      unregister('address.province_id');
      unregister('address.regency_id');
      unregister('address.district_id');
      unregister('address.sub_district_id');
      unregister('address.postal_code');
      unregister('address.address');
      unregister('job.job_type');
      unregister('job.company_name');
      unregister('job.position');
      unregister('job.salary');
      unregister('job.address');
    };
  }, [selectedCustomer, register, unregister]);

  const selectedTenor = tenors.find(t => t.id === values.tenor_id);
  const isMonthlyTenorSelected = Boolean(selectedTenor?.duration_month && selectedTenor.duration_month > 0);
  const effectiveJobType = (selectedCustomer?.job?.job_type || (getValue('job.job_type') as string) || null) as JobType | null;

  const filteredRequirementDocs = requirementDocs.filter(doc => {
    const scope = doc.loan_scope || 'all';
    const mode = doc.submission_mode || 'upload';
    if (mode !== 'upload') return false;
    if (isMonthlyTenorSelected) {
      if (scope !== 'all' && scope !== 'monthly') return false;
      if (Array.isArray(doc.applicable_jobs) && doc.applicable_jobs.length > 0) {
        if (!effectiveJobType || !doc.applicable_jobs.includes(effectiveJobType)) return false;
      }
      if (doc.marital_rule === 'married_only' && selectedCustomer?.marital_status !== 'married') return false;
    } else {
      if (scope !== 'all' && scope !== 'daily') return false;
    }
    return true;
  });

  const handleSubmit = () => {
    const isFormValid = validateForm();
    const requiredDocs = filteredRequirementDocs.filter(d => d.is_required);
    const uploadedIds = new Set(uploadedDocs.map(d => d.requirement_document_id));
    const missingDocs = requiredDocs.filter(d => !uploadedIds.has(d.id));

    if (customerId && missingDocs.length > 0) {
      modal.result.error('Dokumen Belum Lengkap', `Nasabah wajib mengunggah semua dokumen persyaratan: ${missingDocs.map(d => d.name).join(', ')}`);
      return;
    }

    if (!isFormValid) return;

    const submitValues = {
      customer_id: values.customer_id as string,
      tenor_id: values.tenor_id as string,
      amount: parseInt(values.amount as string, 10),
      address:
        selectedCustomer && !selectedCustomer.address
          ? {
              province_id: getValue('address.province_id') as string,
              regency_id: getValue('address.regency_id') as string,
              district_id: getValue('address.district_id') as string,
              sub_district_id: getValue('address.sub_district_id') as string,
              neighborhood_unit: (getValue('address.neighborhood_unit') as string) || '',
              community_unit: (getValue('address.community_unit') as string) || '',
              postal_code: parseInt(getValue('address.postal_code') as string, 10),
              address: getValue('address.address') as string,
            }
          : undefined,
      job:
        selectedCustomer && !selectedCustomer.job
          ? {
              job_type: (getValue('job.job_type') as string) || undefined,
              company_name: getValue('job.company_name') as string,
              position: getValue('job.position') as string,
              salary: parseInt(getValue('job.salary') as string, 10),
              address: getValue('job.address') as string,
            }
          : undefined,
    };

    loanUpdate(loan.id, submitValues, modal, setProcessing, () => navigation.goBack());
  };

  const getSimulationDetails = () => {
    if (!values.amount || !values.tenor_id) return null;
    const amountVal = parseInt(values.amount as string, 10);
    const matchedTenor = tenors.find(t => t.id === values.tenor_id);
    if (!matchedTenor) return null;

    const rate = matchedTenor.interest_rate;
    const isMonthly = Boolean(matchedTenor.duration_month !== null && matchedTenor.duration_month > 0);
    const isDeclining = isMonthly && (matchedTenor.interest_type || 'declining') === 'declining';

    if (isDeclining && matchedTenor.duration_month) {
      const decl = calculateMonthlyDecliningPreview(amountVal, rate, matchedTenor.duration_month);
      return {
        amountVal,
        rate,
        interestAmount: decl.totalInterest,
        totalAmount: decl.totalAmount,
        duration: matchedTenor.duration_month,
        labelPeriod: 'Bulan',
        installmentAmount: decl.firstInstallment,
        lastInstallmentAmount: decl.lastInstallment,
        isDeclining: true,
        tenorName: matchedTenor.name,
      };
    }

    const interestAmount = amountVal * (rate / 100);
    const totalAmount = amountVal + interestAmount;

    let duration = 1;
    let labelPeriod = 'Periode';
    if (matchedTenor.duration_day !== null && matchedTenor.duration_day > 0) {
      duration = matchedTenor.duration_day;
      labelPeriod = 'Hari';
    } else if (matchedTenor.duration_month !== null && matchedTenor.duration_month > 0) {
      duration = matchedTenor.duration_month;
      labelPeriod = 'Bulan';
    }

    const installmentAmount = Math.ceil(totalAmount / duration);

    return {
      amountVal,
      rate,
      interestAmount,
      totalAmount,
      duration,
      labelPeriod,
      installmentAmount,
      tenorName: matchedTenor.name,
    };
  };

  const simulation = getSimulationDetails();
  const amountFormatted = values.amount ? formatCurrency(parseInt(values.amount as string, 10)) : '';

  if (loadingData) {
    return (
      <View style={styles.loadingContainer}>
        {Array.from({ length: 5 }).map((_, index) => {
          return <SkeletonCard key={index} />;
        })}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS == 'android' ? 'height' : 'padding'}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <CustomerSelectSection selectedCustomer={selectedCustomer} error={errors.customer_id} />

        <RequiredDocumentsSection
          customerId={customerId}
          requirementDocs={filteredRequirementDocs}
          uploadedDocs={uploadedDocs}
          setUploadedDocs={setUploadedDocs}
          loadingDocs={loadingDocs}
          modal={modal}
        />

        {selectedCustomer && !selectedCustomer.address && <CustomerAddressSection />}

        {selectedCustomer && !selectedCustomer.job && <CustomerJobSection />}

        <SectionCard icon="currency-exchange" iconBg="#FEF9C3" iconColor="#A16207" title="Detail Pinjaman">
          <Select
            label="Tenor Pinjaman"
            placeholder="Pilih tenor"
            value={(values.tenor_id as string) || ''}
            onValueChange={val => {
              setValue('tenor_id', val);
              const nextTenor = tenors.find(t => t.id === String(val));
              if (nextTenor?.duration_month) {
                const allowed = nextTenor.allowed_amounts && nextTenor.allowed_amounts.length > 0 ? nextTenor.allowed_amounts : MONTHLY_FIXED_AMOUNTS;
                if (!allowed.includes(Number(values.amount))) {
                  setValue('amount', String(allowed[0]));
                }
              }
            }}
            options={tenors.map(t => ({
              label: `${t.name} (Bunga ${t.interest_rate}%)`,
              value: t.id,
            }))}
            error={errors.tenor_id}
          />

          {isMonthlyTenorSelected ? (
            <Select
              label="Plafon Pinjaman Bulanan (Nominal Tetap)"
              placeholder="Pilih nominal tetap"
              value={values.amount ? String(values.amount) : ''}
              onValueChange={val => setValue('amount', String(val))}
              options={(selectedTenor?.allowed_amounts && selectedTenor.allowed_amounts.length > 0
                ? selectedTenor.allowed_amounts
                : MONTHLY_FIXED_AMOUNTS
              ).map(amt => ({
                label: `Rp ${formatCurrency(amt)}`,
                value: String(amt),
              }))}
              error={errors.amount}
            />
          ) : (
            <Input
              label="Total Pinjaman (Rp)"
              placeholder="Masukkan nominal pinjaman"
              value={amountFormatted}
              onChangeText={val => {
                const cleanNum = val.replace(/[^0-9]/g, '');
                setValue('amount', cleanNum);
              }}
              keyboardType="numeric"
              error={errors.amount}
              leftIcon={<AppText style={styles.prefixText}>Rp</AppText>}
            />
          )}
        </SectionCard>

        <LoanPreview simulation={simulation} />

        <View style={styles.footer}>
          <Button title="Kirim Perubahan" type="default" size="medium" onPress={handleSubmit} loading={processing} style={styles.submitBtn} />

          <AppText style={styles.footerHint}>Pastikan semua data & dokumen sudah benar sebelum mengirim.</AppText>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default CourierLoanEditForm;

const styles = StyleSheet.create({
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: color.neutral,
  },
  prefixText: {
    fontSize: 16,
    fontWeight: '600',
    color: color.black,
  },
  footer: {
    gap: 10,
  },
  submitBtn: {
    width: '100%',
  },
  footerHint: {
    textAlign: 'center',
    fontSize: 12,
    color: '#9094A0',
    lineHeight: 18,
  },
});
