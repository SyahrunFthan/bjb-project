import { authGetRegisterOptions, authRegister, RegisterBranchOption, RegisterPayload } from '@/api/auth';
import { fetchDistricts, fetchProvinces, fetchRegencies, fetchSubDistricts } from '@/api/loan';
import { color } from '@/assets/color';
import { AppText } from '@/components/AppText';
import Button from '@/components/Button';
import DatePicker from '@/components/DatePicker';
import DebounceSelect from '@/components/DebounceSelect';
import AppIcon from '@/components/Icon';
import Input from '@/components/Input';
import Select from '@/components/Select';
import { genderOptions } from '@/constants/gender';
import { maritalStatusOptions } from '@/constants/maritalStatus';
import { jobTypeOptions, JobType } from '@/constants/monthlyLoan';
import { religionOptions } from '@/constants/religion';
import { useAuth } from '@/contexts/AuthContext';
import { useModal } from '@/hooks/useModal';
import { formatCurrency } from '@/lib/formatter';
import { RouteParamList } from '@/types/navigation';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StatusBar, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface Props {
  navigation: NativeStackNavigationProp<RouteParamList, 'Register'>;
}

const STEP_TITLES = ['Data Akun & Cabang', 'Identitas & Domisili', 'Data Pekerjaan'];
const STEP_1_FIELDS = new Set(['full_name', 'email', 'phone_number', 'branch_id', 'password', 'confirm_password']);
const STEP_2_FIELDS = new Set([
  'national_id',
  'place_of_birth',
  'date_of_birth',
  'gender',
  'religion',
  'marital_status',
  'address.province_id',
  'address.regency_id',
  'address.district_id',
  'address.sub_district_id',
  'address.postal_code',
  'address.address',
  'province_id',
  'regency_id',
  'district_id',
  'sub_district_id',
  'postal_code',
  'address',
]);

const RegisterScreen = ({ navigation }: Props) => {
  const modal = useModal();
  const { setAuth } = useAuth();
  const scrollRef = useRef<ScrollView>(null);
  const [step, setStep] = useState<number>(1);
  const [loadingOptions, setLoadingOptions] = useState<boolean>(true);
  const [optionsError, setOptionsError] = useState<string | null>(null);
  const [branches, setBranches] = useState<RegisterBranchOption[]>([]);
  const [processing, setProcessing] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Step 1 fields
  const [fullName, setFullName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [phoneNumber, setPhoneNumber] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [branchId, setBranchId] = useState<string>('');

  // Step 2 fields
  const [nationalId, setNationalId] = useState<string>('');
  const [placeOfBirth, setPlaceOfBirth] = useState<string>('');
  const [dateOfBirth, setDateOfBirth] = useState<Date | undefined>(undefined);
  const [gender, setGender] = useState<string>('');
  const [religion, setReligion] = useState<string>('');
  const [maritalStatus, setMaritalStatus] = useState<string>('');
  const [provinceId, setProvinceId] = useState<string>('');
  const [regencyId, setRegencyId] = useState<string>('');
  const [districtId, setDistrictId] = useState<string>('');
  const [subDistrictId, setSubDistrictId] = useState<string>('');
  const [rt, setRt] = useState<string>('');
  const [rw, setRw] = useState<string>('');
  const [postalCode, setPostalCode] = useState<string>('');
  const [addressDetail, setAddressDetail] = useState<string>('');

  // Step 3 fields
  const [jobType, setJobType] = useState<JobType | ''>('');
  const [companyName, setCompanyName] = useState<string>('');
  const [position, setPosition] = useState<string>('');
  const [salary, setSalary] = useState<string>('');
  const [jobAddress, setJobAddress] = useState<string>('');

  const loadOptions = useCallback(async () => {
    try {
      setLoadingOptions(true);
      setOptionsError(null);
      const data = await authGetRegisterOptions();
      setBranches(data.branches || []);
    } catch {
      setOptionsError('Gagal memuat daftar cabang koperasi. Periksa koneksi internet Anda.');
    } finally {
      setLoadingOptions(false);
    }
  }, []);

  useEffect(() => {
    loadOptions();
  }, [loadOptions]);

  const getRegencyOptions = useCallback((query: string) => fetchRegencies(provinceId, query), [provinceId]);
  const getDistrictOptions = useCallback((query: string) => fetchDistricts(regencyId, query), [regencyId]);
  const getSubDistrictOptions = useCallback((query: string) => fetchSubDistricts(districtId, query), [districtId]);

  const validateStep1 = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (fullName.trim().length < 2) nextErrors.full_name = 'Nama lengkap wajib diisi';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = 'Format email tidak valid';
    if (!/^[0-9]{9,15}$/.test(phoneNumber.trim())) nextErrors.phone_number = 'Nomor HP wajib 9-15 digit angka';
    if (password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
      nextErrors.password = 'Minimal 8 karakter dengan huruf besar, kecil, angka, & simbol';
    }
    if (password !== confirmPassword) nextErrors.confirm_password = 'Konfirmasi kata sandi tidak cocok';
    if (!branchId) nextErrors.branch_id = 'Cabang koperasi wajib dipilih';
    setFormErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const validateStep2 = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!/^[0-9]{16}$/.test(nationalId.trim())) nextErrors.national_id = 'NIK wajib 16 digit angka';
    if (placeOfBirth.trim().length < 2) nextErrors.place_of_birth = 'Tempat lahir wajib diisi';
    if (!dateOfBirth) nextErrors.date_of_birth = 'Tanggal lahir wajib dipilih';
    if (!gender) nextErrors.gender = 'Jenis kelamin wajib dipilih';
    if (!religion) nextErrors.religion = 'Agama wajib dipilih';
    if (!maritalStatus) nextErrors.marital_status = 'Status pernikahan wajib dipilih';
    if (!provinceId) nextErrors.province_id = 'Provinsi wajib dipilih';
    if (!regencyId) nextErrors.regency_id = 'Kabupaten/Kota wajib dipilih';
    if (!districtId) nextErrors.district_id = 'Kecamatan wajib dipilih';
    if (!subDistrictId) nextErrors.sub_district_id = 'Kelurahan/Desa wajib dipilih';
    if (!/^[0-9]{5}$/.test(postalCode.trim())) nextErrors.postal_code = 'Kode pos wajib 5 digit angka';
    if (addressDetail.trim().length < 5) nextErrors.address = 'Alamat lengkap minimal 5 karakter';
    setFormErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const validateStep3 = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!jobType) nextErrors.job_type = 'Kategori profesi wajib dipilih';
    if (companyName.trim().length < 2) nextErrors.company_name = 'Nama instansi / usaha wajib diisi';
    if (position.trim().length < 2) nextErrors.position = 'Jabatan / bidang usaha wajib diisi';
    if (!salary || Number(salary) <= 0) nextErrors.salary = 'Penghasilan bulanan wajib lebih dari 0';
    if (jobAddress.trim().length < 3) nextErrors.job_address = 'Alamat kantor / usaha wajib diisi';
    setFormErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (step === 1 && validateStep1()) setStep(2);
    else if (step === 2 && validateStep2()) setStep(3);
  };

  const handleSubmit = () => {
    if (!validateStep3() || !dateOfBirth || !jobType) return;

    const year = dateOfBirth.getFullYear();
    const month = String(dateOfBirth.getMonth() + 1).padStart(2, '0');
    const day = String(dateOfBirth.getDate()).padStart(2, '0');

    const payload: RegisterPayload = {
      full_name: fullName.trim(),
      email: email.trim().toLowerCase(),
      phone_number: phoneNumber.trim(),
      password,
      confirm_password: confirmPassword,
      branch_id: branchId,
      national_id: nationalId.trim(),
      place_of_birth: placeOfBirth.trim(),
      date_of_birth: `${year}-${month}-${day}`,
      gender,
      religion,
      marital_status: maritalStatus,
      address: {
        province_id: provinceId,
        regency_id: regencyId,
        district_id: districtId,
        sub_district_id: subDistrictId,
        neighborhood_unit: rt.trim(),
        community_unit: rw.trim(),
        postal_code: parseInt(postalCode.trim(), 10),
        address: addressDetail.trim(),
      },
      job: {
        job_type: jobType,
        company_name: companyName.trim(),
        position: position.trim(),
        salary: parseInt(salary, 10),
        address: jobAddress.trim(),
      },
    };

    setSubmitError(null);
    authRegister({
      modal,
      payload,
      setProcessing,
      navigation,
      setAuth,
      onFieldErrors: (fieldErrors, summaryMessage) => {
        const normalizedErrors: Record<string, string> = {};
        let targetStep = 3;
        let foundStep1 = false;
        let foundStep2 = false;

        Object.entries(fieldErrors).forEach(([key, val]) => {
          normalizedErrors[key] = val;
          if (key.startsWith('address.')) {
            normalizedErrors[key] = val;
            normalizedErrors[key.replace(/^address\./, '')] = val;
          }
          if (key.startsWith('job.')) {
            const stripped = key.replace(/^job\./, '');
            normalizedErrors[stripped] = val;
            if (stripped === 'address') {
              normalizedErrors.job_address = val;
            }
          }

          if (STEP_1_FIELDS.has(key)) {
            foundStep1 = true;
          } else if (STEP_2_FIELDS.has(key) || key.startsWith('address.')) {
            foundStep2 = true;
          }
        });

        if (foundStep1) targetStep = 1;
        else if (foundStep2) targetStep = 2;

        setFormErrors(normalizedErrors);
        setSubmitError(summaryMessage);
        setStep(targetStep);
        setTimeout(() => {
          scrollRef.current?.scrollTo({ y: 0, animated: true });
        }, 80);
      },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor={color.white} barStyle="dark-content" />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => (step > 1 ? setStep(step - 1) : navigation.goBack())}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Kembali">
          <AppIcon name="arrow-back" size={20} color={color.black} />
        </TouchableOpacity>
        <View style={styles.headerTextWrap}>
          <AppText variant="bold" style={styles.headerTitle}>
            Daftar Akun Nasabah
          </AppText>
          <AppText style={styles.headerSubtitle}>
            Langkah {step} dari 3 · {STEP_TITLES[step - 1]}
          </AppText>
        </View>
      </View>

      {/* Progress Stepper */}
      <View style={styles.progressRow}>
        {[1, 2, 3].map(idx => (
          <View key={idx} style={[styles.progressBar, step >= idx ? styles.progressBarActive : styles.progressBarIdle]} />
        ))}
      </View>

      {loadingOptions ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={color.primary} />
          <AppText style={styles.stateText}>Menyiapkan data pendaftaran...</AppText>
        </View>
      ) : optionsError ? (
        <View style={styles.centerState}>
          <AppIcon name="cloud-off" size={40} color="#DC2626" />
          <AppText style={styles.stateError}>{optionsError}</AppText>
          <Button title="Coba Lagi" size="medium" onPress={loadOptions} />
        </View>
      ) : (
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled">
            {!!submitError && (
              <View style={styles.errorBanner}>
                <AppIcon name="error-outline" size={18} color="#B91C1C" />
                <AppText variant="medium" style={styles.errorBannerText}>
                  {submitError}
                </AppText>
              </View>
            )}

            {step === 1 && (
              <View style={styles.card}>
                <View style={styles.infoBanner}>
                  <AppIcon name="mark-email-unread" size={18} color="#1D4ED8" />
                  <AppText style={styles.infoBannerText}>
                    Setelah mendaftar, Anda wajib menekan tautan verifikasi pada email aktif untuk dapat mengajukan pinjaman bulanan.
                  </AppText>
                </View>

                <Input
                  label="Nama Lengkap (sesuai KTP)"
                  placeholder="Masukkan nama lengkap"
                  value={fullName}
                  onChangeText={setFullName}
                  error={formErrors.full_name}
                />
                <Input
                  label="Email Aktif"
                  placeholder="contoh@email.com"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  error={formErrors.email}
                />
                <Input
                  label="Nomor HP / WhatsApp"
                  placeholder="0812xxxxxxxx"
                  value={phoneNumber}
                  onChangeText={val => setPhoneNumber(val.replace(/[^0-9]/g, ''))}
                  keyboardType="phone-pad"
                  error={formErrors.phone_number}
                />
                <Select
                  label="Cabang Koperasi Tujuan"
                  placeholder="Pilih cabang terdekat"
                  value={branchId}
                  onValueChange={val => setBranchId(String(val))}
                  options={branches.map(b => ({ label: b.name, value: b.id }))}
                  error={formErrors.branch_id}
                />
                <View style={styles.branchHintWrap}>
                  <AppIcon name="info" size={14} color="#64748B" />
                  <AppText style={styles.branchHintText}>
                    Pinjaman Bulanan khusus untuk nasabah yang terdaftar di{' '}
                    <AppText variant="semiBold" style={styles.branchHintText}>
                      Kantor Cab. Ampana / Kantor Unit Bulanan
                    </AppText>{' '}
                    dan berdomisili di{' '}
                    <AppText variant="semiBold" style={styles.branchHintText}>
                      Kab. Tojo Una-Una (Wilayah Ampana)
                    </AppText>
                    .
                  </AppText>
                </View>
                <Input
                  label="Kata Sandi"
                  placeholder="Min. 8 karakter (Huruf besar, kecil, angka, simbol)"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  error={formErrors.password}
                  rightIcon={
                    <TouchableOpacity onPress={() => setShowPassword(p => !p)}>
                      <AppIcon name={showPassword ? 'visibility' : 'visibility-off'} size={20} color={color.neutral} />
                    </TouchableOpacity>
                  }
                />
                <Input
                  label="Konfirmasi Kata Sandi"
                  placeholder="Ulangi kata sandi"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry={!showPassword}
                  error={formErrors.confirm_password}
                />
              </View>
            )}

            {step === 2 && (
              <View style={styles.card}>
                <Input
                  label="NIK / No. KTP (16 Digit)"
                  placeholder="Masukkan 16 digit NIK"
                  value={nationalId}
                  onChangeText={val => setNationalId(val.replace(/[^0-9]/g, '').slice(0, 16))}
                  keyboardType="number-pad"
                  error={formErrors.national_id}
                />
                <Input
                  label="Tempat Lahir"
                  placeholder="Kota/Kabupaten kelahiran"
                  value={placeOfBirth}
                  onChangeText={setPlaceOfBirth}
                  error={formErrors.place_of_birth}
                />
                <DatePicker
                  label="Tanggal Lahir"
                  placeholder="Pilih tanggal lahir"
                  value={dateOfBirth}
                  onDateChange={setDateOfBirth}
                  error={formErrors.date_of_birth}
                />
                <Select
                  label="Jenis Kelamin"
                  placeholder="Pilih jenis kelamin"
                  value={gender}
                  onValueChange={val => setGender(String(val))}
                  options={genderOptions}
                  error={formErrors.gender}
                />
                <Select
                  label="Agama"
                  placeholder="Pilih agama"
                  value={religion}
                  onValueChange={val => setReligion(String(val))}
                  options={religionOptions}
                  error={formErrors.religion}
                />
                <Select
                  label="Status Pernikahan"
                  placeholder="Pilih status pernikahan"
                  value={maritalStatus}
                  onValueChange={val => setMaritalStatus(String(val))}
                  options={maritalStatusOptions}
                  error={formErrors.marital_status}
                />

                <DebounceSelect
                  label="Provinsi"
                  placeholder="Pilih provinsi..."
                  value={provinceId}
                  onValueChange={val => {
                    setProvinceId(String(val));
                    setRegencyId('');
                    setDistrictId('');
                    setSubDistrictId('');
                  }}
                  fetchOptions={fetchProvinces}
                  error={formErrors.province_id}
                />
                <DebounceSelect
                  label="Kabupaten / Kota"
                  placeholder="Pilih kabupaten/kota..."
                  value={regencyId}
                  onValueChange={val => {
                    setRegencyId(String(val));
                    setDistrictId('');
                    setSubDistrictId('');
                  }}
                  fetchOptions={getRegencyOptions}
                  disabled={!provinceId}
                  error={formErrors.regency_id}
                />
                <DebounceSelect
                  label="Kecamatan"
                  placeholder="Pilih kecamatan..."
                  value={districtId}
                  onValueChange={val => {
                    setDistrictId(String(val));
                    setSubDistrictId('');
                  }}
                  fetchOptions={getDistrictOptions}
                  disabled={!regencyId}
                  error={formErrors.district_id}
                />
                <DebounceSelect
                  label="Kelurahan / Desa"
                  placeholder="Pilih kelurahan/desa..."
                  value={subDistrictId}
                  onValueChange={val => setSubDistrictId(String(val))}
                  fetchOptions={getSubDistrictOptions}
                  disabled={!districtId}
                  error={formErrors.sub_district_id}
                />

                <View style={styles.row}>
                  <View style={styles.flex}>
                    <Input label="RT (Opsional)" placeholder="001" value={rt} onChangeText={setRt} keyboardType="number-pad" />
                  </View>
                  <View style={styles.flex}>
                    <Input label="RW (Opsional)" placeholder="002" value={rw} onChangeText={setRw} keyboardType="number-pad" />
                  </View>
                  <View style={styles.flex}>
                    <Input
                      label="Kode Pos"
                      placeholder="12345"
                      value={postalCode}
                      onChangeText={val => setPostalCode(val.replace(/[^0-9]/g, '').slice(0, 5))}
                      keyboardType="number-pad"
                      error={formErrors.postal_code}
                    />
                  </View>
                </View>

                <Input
                  label="Alamat Lengkap Domisili"
                  placeholder="Nama jalan, nomor rumah, patokan"
                  value={addressDetail}
                  onChangeText={setAddressDetail}
                  multiline
                  numberOfLines={2}
                  error={formErrors.address}
                />
              </View>
            )}

            {step === 3 && (
              <View style={styles.card}>
                <View style={styles.infoBanner}>
                  <AppIcon name="info" size={18} color="#1D4ED8" />
                  <AppText style={styles.infoBannerText}>
                    Pinjaman Bulanan khusus untuk nasabah cabang Ampana (Kantor Cab. Ampana / Kantor Unit Bulanan) yang berdomisili di Kab. Tojo
                    Una-Una dengan profesi Pegawai Negeri (ASN PNS / PPPK), Honorer, Wiraswasta, atau Karyawan Swasta. Seluruh berkas fisik & dokumen
                    asli diserahkan ke petugas/kantor cabang setelah pengajuan dikirim.
                  </AppText>
                </View>

                <Select
                  label="Kategori Profesi"
                  placeholder="Pilih kategori profesi"
                  value={jobType}
                  onValueChange={val => setJobType(val as JobType)}
                  options={jobTypeOptions}
                  error={formErrors.job_type}
                />

                <Input
                  label="Nama Instansi / Tempat Usaha"
                  placeholder="Contoh: Dinas Pendidikan / Toko Makmur"
                  value={companyName}
                  onChangeText={setCompanyName}
                  error={formErrors.company_name}
                />
                <Input
                  label="Jabatan / Bidang Usaha"
                  placeholder="Contoh: Guru / Pedagang Sembako"
                  value={position}
                  onChangeText={setPosition}
                  error={formErrors.position}
                />
                <Input
                  label="Penghasilan Bulanan (Rp)"
                  placeholder="Masukkan penghasilan per bulan"
                  value={salary ? formatCurrency(parseInt(salary, 10)) : ''}
                  onChangeText={val => setSalary(val.replace(/[^0-9]/g, ''))}
                  keyboardType="numeric"
                  leftIcon={<AppText style={styles.prefixText}>Rp</AppText>}
                  error={formErrors.salary}
                />
                <Input
                  label="Alamat Kantor / Tempat Usaha"
                  placeholder="Alamat lengkap lokasi kerja atau usaha"
                  value={jobAddress}
                  onChangeText={setJobAddress}
                  multiline
                  numberOfLines={2}
                  error={formErrors.job_address}
                />
              </View>
            )}

            <View style={styles.footerActions}>
              {step > 1 && (
                <Button title="Sebelumnya" type="outline" size="large" style={styles.flex} onPress={() => setStep(step - 1)} disabled={processing} />
              )}
              {step < 3 ? (
                <Button title="Lanjutkan" size="large" style={styles.flex} onPress={handleNext} />
              ) : (
                <Button
                  title={processing ? 'Mendaftarkan...' : 'Daftar Sekarang'}
                  size="large"
                  style={styles.flex}
                  loading={processing}
                  disabled={processing}
                  onPress={handleSubmit}
                />
              )}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
};

export default RegisterScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0F4FA',
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: color.white,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 12,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 16,
    color: color.black,
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  progressRow: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: color.white,
  },
  progressBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  progressBarActive: {
    backgroundColor: color.primary,
  },
  progressBarIdle: {
    backgroundColor: '#E2E8F0',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  card: {
    backgroundColor: color.white,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 12,
    color: '#1E40AF',
    lineHeight: 18,
  },
  branchHintWrap: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: -6,
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  branchHintText: {
    flex: 1,
    fontSize: 11,
    color: '#64748B',
    lineHeight: 16,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12,
    color: '#B91C1C',
    lineHeight: 18,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  prefixText: {
    fontSize: 15,
    fontWeight: '600',
    color: color.black,
  },
  footerActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 18,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  stateText: {
    fontSize: 14,
    color: '#64748B',
  },
  stateError: {
    fontSize: 14,
    color: '#DC2626',
    textAlign: 'center',
  },
});
