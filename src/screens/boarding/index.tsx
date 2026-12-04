import { authChangePasswordBoarding, authLogout } from '@/api/auth';
import { color } from '@/assets/color';
import { AppLogo } from '@/assets/images';
import { AppText } from '@/components/AppText';
import Button from '@/components/Button';
import AppIcon from '@/components/Icon';
import Input from '@/components/Input';
import { APP_VERSION } from '@/constants/appVersion';
import { useAuth } from '@/contexts/AuthContext';
import { useModal } from '@/hooks/useModal';
import { getData } from '@/lib/storage';
import { RouteParamList } from '@/types/navigation';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useMemo, useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StatusBar, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Props = NativeStackScreenProps<RouteParamList, 'Boarding'>;
type FieldKey = 'password' | 'confirm_password';

interface PasswordRule {
  key: string;
  label: string;
  errorMessage: string;
  test: (value: string) => boolean;
}

const PASSWORD_RULES: ReadonlyArray<PasswordRule> = [
  {
    key: 'length',
    label: 'Minimal 8 karakter',
    errorMessage: 'Kata sandi minimal 8 karakter',
    test: value => value.length >= 8,
  },
  {
    key: 'upper',
    label: 'Minimal 1 huruf kapital (A-Z)',
    errorMessage: 'Kata sandi harus mengandung minimal satu huruf kapital',
    test: value => /[A-Z]/.test(value),
  },
  {
    key: 'lower',
    label: 'Minimal 1 huruf kecil (a-z)',
    errorMessage: 'Kata sandi harus mengandung minimal satu huruf kecil',
    test: value => /[a-z]/.test(value),
  },
  {
    key: 'number',
    label: 'Minimal 1 angka (0-9)',
    errorMessage: 'Kata sandi harus mengandung minimal satu angka',
    test: value => /[0-9]/.test(value),
  },
  {
    key: 'special',
    label: 'Minimal 1 karakter spesial (!@#$...)',
    errorMessage: 'Kata sandi harus mengandung minimal satu karakter spesial',
    test: value => /[^A-Za-z0-9]/.test(value),
  },
];

const BoardingScreen = ({ navigation }: Props) => {
  const insets = useSafeAreaInsets();
  const { auth, setAuth } = useAuth();
  const modal = useModal();

  const confirmPasswordRef = useRef<TextInput>(null);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [processing, setProcessing] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});

  const ruleStatuses = useMemo(
    () =>
      PASSWORD_RULES.map(rule => ({
        ...rule,
        passed: rule.test(newPassword),
      })),
    [newPassword],
  );

  const metRuleCount = useMemo(() => ruleStatuses.filter(item => item.passed).length, [ruleStatuses]);

  const passwordsMatch = confirmPassword.length > 0 && confirmPassword === newPassword;

  const accountSubtitle = auth?.email || auth?.phone_number || '';

  const handleInputChange = (field: FieldKey, value: string) => {
    if (field === 'password') setNewPassword(value);
    if (field === 'confirm_password') setConfirmPassword(value);

    if (errors[field]) {
      setErrors(prev => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleUpdatePassword = async () => {
    const localErrors: Partial<Record<FieldKey, string>> = {};

    if (!newPassword) {
      localErrors.password = 'Kata sandi baru wajib diisi';
    } else {
      const firstFailedRule = PASSWORD_RULES.find(rule => !rule.test(newPassword));
      if (firstFailedRule) {
        localErrors.password = firstFailedRule.errorMessage;
      }
    }

    if (!confirmPassword) {
      localErrors.confirm_password = 'Konfirmasi kata sandi wajib diisi';
    } else if (confirmPassword !== newPassword) {
      localErrors.confirm_password = 'Konfirmasi kata sandi tidak cocok';
    }

    if (Object.keys(localErrors).length > 0) {
      setErrors(localErrors);
      return;
    }

    const storeAuth = await getData('auth');

    if (!storeAuth?.id) {
      modal.result.error('Sesi Tidak Valid', 'Sesi pengguna tidak ditemukan. Silakan masuk kembali.');
      return;
    }

    authChangePasswordBoarding({
      modal,
      values: {
        password: newPassword,
        confirm_password: confirmPassword,
      },
      userId: storeAuth.id,
      setProcessing,
      navigation,
      setAuth,
      setErrors,
    });
  };

  const handleLogout = () => {
    if (processing) return;
    authLogout({
      modal,
      setProcessing,
      navigation,
      setAuth,
    });
  };

  return (
    <View style={styles.root}>
      <StatusBar backgroundColor={color.primary} barStyle="light-content" />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(insets.bottom, 24) + 16 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          {/* Bold Contrast BJB Header */}
          <View style={[styles.brandHeader, { paddingTop: Math.max(insets.top, 20) + 14 }]}>
            <View pointerEvents="none" style={styles.motifFrameOuter} />
            <View pointerEvents="none" style={styles.motifFrameInner} />
            <View pointerEvents="none" style={styles.motifVerticalRule} />

            <View style={styles.brandRow}>
              <View style={styles.logoFrame}>
                <Image source={AppLogo} style={styles.logoImage} resizeMode="contain" accessibilityLabel="Logo PT. Bare Jaya Berdikari" />
              </View>
              <View style={styles.brandTextColumn}>
                <AppText variant="semiBold" style={styles.brandEyebrow}>
                  PT. BARE JAYA BERDIKARI
                </AppText>
                <AppText variant="regular" style={styles.brandStepTag}>
                  Aktivasi Login Pertama Kali
                </AppText>
              </View>
            </View>

            <AppText variant="bold" style={styles.heroTitle}>
              Aktivasi Keamanan Akun
            </AppText>
            <AppText variant="regular" style={styles.heroSubtitle}>
              Ganti kata sandi sementara Anda dengan kata sandi pribadi sebelum mulai menggunakan aplikasi.
            </AppText>
          </View>

          <View style={styles.maroonRule} />

          {/* Elevated Form Card */}
          <View style={styles.cardWrapper}>
            <View style={styles.formCard}>
              {(auth?.full_name || accountSubtitle) && (
                <View style={styles.accountStrip}>
                  <View style={styles.accountIconBox}>
                    <AppIcon name="person-outline" size={18} color={color.primary} />
                  </View>
                  <View style={styles.accountInfo}>
                    {!!auth?.full_name && (
                      <AppText variant="semiBold" style={styles.accountName} numberOfLines={1}>
                        {auth.full_name}
                      </AppText>
                    )}
                    {!!accountSubtitle && (
                      <AppText variant="regular" style={styles.accountContact} numberOfLines={1}>
                        {accountSubtitle}
                      </AppText>
                    )}
                  </View>
                </View>
              )}

              <View style={styles.cardHeader}>
                <View style={styles.cardTitleRow}>
                  <AppIcon name="verified-user" size={20} color={color.primary} />
                  <AppText variant="semiBold" style={styles.cardTitle}>
                    Atur Kata Sandi Baru
                  </AppText>
                </View>
                <AppText variant="regular" style={styles.cardDescription}>
                  Pastikan kata sandi memenuhi seluruh kriteria keamanan berikut.
                </AppText>
              </View>

              <Input
                label="Kata Sandi Baru"
                placeholder="Masukkan kata sandi baru"
                value={newPassword}
                onChangeText={val => handleInputChange('password', val)}
                error={errors.password}
                secureTextEntry={!showNewPassword}
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="newPassword"
                returnKeyType="next"
                blurOnSubmit={false}
                onSubmitEditing={() => confirmPasswordRef.current?.focus()}
                leftIcon={<AppIcon name="lock-outline" size={20} color={errors.password ? color.tertiary : color.primary} />}
                rightIcon={
                  <TouchableOpacity
                    onPress={() => setShowNewPassword(prev => !prev)}
                    style={styles.eyeButton}
                    accessibilityRole="button"
                    accessibilityLabel={showNewPassword ? 'Sembunyikan kata sandi baru' : 'Tampilkan kata sandi baru'}>
                    <AppIcon name={showNewPassword ? 'visibility-off' : 'visibility'} size={20} color="#475569" />
                  </TouchableOpacity>
                }
              />

              {/* Live Password Criteria Checklist */}
              <View style={styles.criteriaCard} accessibilityLabel={`Kriteria kata sandi, ${metRuleCount} dari ${PASSWORD_RULES.length} terpenuhi`}>
                <View style={styles.criteriaHeader}>
                  <AppText variant="semiBold" style={styles.criteriaTitle}>
                    Kriteria Kata Sandi
                  </AppText>
                  <AppText
                    variant="semiBold"
                    style={[styles.criteriaCounter, metRuleCount === PASSWORD_RULES.length && styles.criteriaCounterPassed]}>
                    {metRuleCount}/{PASSWORD_RULES.length} terpenuhi
                  </AppText>
                </View>

                <View style={styles.criteriaList}>
                  {ruleStatuses.map(rule => (
                    <View key={rule.key} style={styles.criteriaItem}>
                      <AppIcon name={rule.passed ? 'check-circle' : 'radio-button-unchecked'} size={16} color={rule.passed ? '#047857' : '#64748B'} />
                      <AppText variant={rule.passed ? 'medium' : 'regular'} style={[styles.criteriaLabel, rule.passed && styles.criteriaLabelPassed]}>
                        {rule.label}
                      </AppText>
                    </View>
                  ))}
                </View>
              </View>

              <Input
                ref={confirmPasswordRef}
                label="Konfirmasi Kata Sandi"
                placeholder="Ulangi kata sandi baru"
                value={confirmPassword}
                onChangeText={val => handleInputChange('confirm_password', val)}
                error={errors.confirm_password}
                secureTextEntry={!showConfirmPassword}
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="password"
                returnKeyType="done"
                onSubmitEditing={handleUpdatePassword}
                leftIcon={<AppIcon name="lock-reset" size={20} color={errors.confirm_password ? color.tertiary : color.primary} />}
                rightIcon={
                  <TouchableOpacity
                    onPress={() => setShowConfirmPassword(prev => !prev)}
                    style={styles.eyeButton}
                    accessibilityRole="button"
                    accessibilityLabel={showConfirmPassword ? 'Sembunyikan konfirmasi kata sandi' : 'Tampilkan konfirmasi kata sandi'}>
                    <AppIcon name={showConfirmPassword ? 'visibility-off' : 'visibility'} size={20} color="#475569" />
                  </TouchableOpacity>
                }
              />

              {confirmPassword.length > 0 && !errors.confirm_password && (
                <View style={styles.matchRow}>
                  <AppIcon name={passwordsMatch ? 'check-circle' : 'info-outline'} size={16} color={passwordsMatch ? '#047857' : color.tertiary} />
                  <AppText variant="medium" style={[styles.matchText, passwordsMatch ? styles.matchTextPassed : styles.matchTextMismatch]}>
                    {passwordsMatch ? 'Konfirmasi kata sandi sudah sesuai' : 'Konfirmasi kata sandi belum sama'}
                  </AppText>
                </View>
              )}

              <Button
                title="Simpan & Lanjutkan"
                onPress={handleUpdatePassword}
                loading={processing}
                disabled={processing}
                size="large"
                style={styles.submitButton}
              />

              <View style={styles.secondaryActions}>
                <TouchableOpacity
                  onPress={handleLogout}
                  disabled={processing}
                  style={styles.secondaryButton}
                  accessibilityRole="button"
                  accessibilityLabel="Keluar dari akun ini">
                  <AppIcon name="logout" size={16} color={color.tertiary} />
                  <AppText variant="medium" style={styles.logoutText}>
                    Keluar Akun
                  </AppText>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => navigation.navigate('Help')}
                  disabled={processing}
                  style={styles.secondaryButton}
                  accessibilityRole="button"
                  accessibilityLabel="Buka halaman bantuan">
                  <AppIcon name="support-agent" size={16} color={color.primary} />
                  <AppText variant="medium" style={styles.helpText}>
                    Butuh Bantuan?
                  </AppText>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <AppText variant="regular" style={styles.footerText}>
              Koprasione v{APP_VERSION.name} · PT. Bare Jaya Berdikari
            </AppText>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  brandHeader: {
    backgroundColor: color.primary,
    paddingHorizontal: 24,
    paddingBottom: 52,
    overflow: 'hidden',
    position: 'relative',
  },
  motifFrameOuter: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 176,
    height: 176,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    transform: [{ rotate: '18deg' }],
  },
  motifFrameInner: {
    position: 'absolute',
    top: 16,
    right: 12,
    width: 112,
    height: 112,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    transform: [{ rotate: '18deg' }],
  },
  motifVerticalRule: {
    position: 'absolute',
    left: 24,
    bottom: 0,
    width: 2,
    height: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 18,
  },
  logoFrame: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  logoImage: {
    width: 40,
    height: 40,
  },
  brandTextColumn: {
    flex: 1,
  },
  brandEyebrow: {
    fontSize: 12,
    letterSpacing: 0.8,
    color: '#DBEAFE',
  },
  brandStepTag: {
    fontSize: 12,
    color: '#FFFFFF',
    marginTop: 2,
  },
  heroTitle: {
    fontSize: 22,
    lineHeight: 30,
    color: '#FFFFFF',
    marginBottom: 6,
  },
  heroSubtitle: {
    fontSize: 13,
    lineHeight: 20,
    color: '#DBEAFE',
  },
  maroonRule: {
    height: 4,
    backgroundColor: color.tertiary,
  },
  cardWrapper: {
    paddingHorizontal: 20,
    marginTop: -28,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  accountStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 18,
  },
  accountIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountInfo: {
    flex: 1,
  },
  accountName: {
    fontSize: 13,
    color: '#0F172A',
  },
  accountContact: {
    fontSize: 12,
    color: '#475569',
    marginTop: 1,
  },
  cardHeader: {
    marginBottom: 18,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  cardTitle: {
    fontSize: 17,
    color: '#0F172A',
  },
  cardDescription: {
    fontSize: 13,
    lineHeight: 19,
    color: '#475569',
  },
  eyeButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -8,
  },
  criteriaCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: -4,
    marginBottom: 16,
  },
  criteriaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  criteriaTitle: {
    fontSize: 12,
    color: '#0F172A',
  },
  criteriaCounter: {
    fontSize: 12,
    color: '#475569',
  },
  criteriaCounterPassed: {
    color: '#047857',
  },
  criteriaList: {
    gap: 6,
  },
  criteriaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  criteriaLabel: {
    fontSize: 12,
    color: '#475569',
    flex: 1,
  },
  criteriaLabelPassed: {
    color: '#047857',
  },
  matchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: -6,
    marginBottom: 14,
    paddingHorizontal: 2,
  },
  matchText: {
    fontSize: 12,
  },
  matchTextPassed: {
    color: '#047857',
  },
  matchTextMismatch: {
    color: color.tertiary,
  },
  submitButton: {
    marginTop: 6,
  },
  secondaryActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    marginTop: 18,
    paddingTop: 10,
  },
  secondaryButton: {
    minHeight: 44,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  logoutText: {
    fontSize: 13,
    color: color.tertiary,
  },
  helpText: {
    fontSize: 13,
    color: color.primary,
  },
  footer: {
    marginTop: 22,
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  footerText: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
  },
});

export default BoardingScreen;
