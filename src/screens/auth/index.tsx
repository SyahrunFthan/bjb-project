import { authLogin, authLoginWithBiometric } from '@/api/auth';
import { color } from '@/assets/color';
import { fonts } from '@/assets/fonts';
import { AppLogo } from '@/assets/images';
import { AppText } from '@/components/AppText';
import Button from '@/components/Button';
import AppIcon from '@/components/Icon';
import Input from '@/components/Input';
import TermsModal from '@/components/TermsModal';
import ForgotPasswordModal from '@/components/modals/ForgotPasswordModal';
import { APP_VERSION } from '@/constants/appVersion';
import { useAuth } from '@/contexts/AuthContext';
import { Rules, useFormContext } from '@/contexts/FormContext';
import { getBiometricLabel, useBiometric } from '@/hooks/useBiometric';
import { useModal } from '@/hooks/useModal';
import { getData, storeData } from '@/lib/storage';
import { AuthFormValues } from '@/model/auth';
import { RouteParamList } from '@/types/navigation';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, ScrollView, StatusBar, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const AuthScreen = ({ navigation }: { navigation: NativeStackNavigationProp<RouteParamList, 'Auth'> }) => {
  const insets = useSafeAreaInsets();
  const { setAuth } = useAuth();
  const [processing, setProcessing] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { values, errors, register, unregister, setValue, validateForm, resetForm, setErrors } = useFormContext();
  const modal = useModal();
  const [accepted, setAccepted] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const { isBiometricAvailable, isBiometricEnabled, biometricType, enableBiometric, authenticate } = useBiometric();

  const passwordInputRef = useRef<TextInput>(null);

  useEffect(() => {
    const checkTerms = async () => {
      const hasAccepted = await getData('has_accepted_terms');
      if (hasAccepted) {
        setAccepted(true);
      } else {
        setShowTermsModal(true);
      }
    };
    checkTerms();
  }, []);

  useEffect(() => {
    register('email', [Rules.required('Email wajib diisi'), Rules.email('Format email tidak valid')]);
    register('password', [Rules.required('Kata sandi wajib diisi')]);
    return () => {
      unregister('email');
      unregister('password');
    };
  }, [register, unregister]);

  const handleAcceptTerms = async () => {
    await storeData('has_accepted_terms', true);
    setAccepted(true);
    setShowTermsModal(false);
  };

  useEffect(() => {
    const tryBiometric = async () => {
      if (isBiometricAvailable && isBiometricEnabled) {
        const hasAuth = await getData('auth');
        if (!hasAuth) return;
        const success = await authenticate('Masuk ke Koperasi BJB');
        if (success) {
          authLoginWithBiometric({ modal, navigation, setAuth, setProcessing });
        }
      }
    };
    tryBiometric();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBiometricAvailable, isBiometricEnabled]);

  const handleBiometricLogin = async () => {
    if (!accepted) {
      setShowTermsModal(true);
      return;
    }
    const success = await authenticate('Masuk ke Koperasi BJB');
    if (success) {
      authLoginWithBiometric({ modal, navigation, setAuth, setProcessing });
    }
  };

  const promptEnableBiometric = () => {
    if (!isBiometricAvailable || isBiometricEnabled) return;
    Alert.alert('Aktifkan Login Biometrik?', `Gunakan ${getBiometricLabel(biometricType)} untuk masuk lebih cepat di lain waktu.`, [
      { text: 'Nanti', style: 'cancel' },
      {
        text: 'Aktifkan',
        onPress: async () => {
          await enableBiometric();
        },
      },
    ]);
  };

  const handleLogin = () => {
    if (!accepted) {
      setShowTermsModal(true);
      return;
    }
    if (validateForm()) {
      authLogin({
        navigation,
        modal,
        resetForm,
        setErrors,
        setProcessing,
        values: values as unknown as AuthFormValues,
        setAuth,
        onSuccess: promptEnableBiometric,
      });
    }
  };

  const biometricLabel = getBiometricLabel(biometricType);

  return (
    <View style={styles.root}>
      <StatusBar backgroundColor={color.primary} barStyle="light-content" />

      <KeyboardAvoidingView style={styles.flexOne} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(insets.bottom + 24, 32) }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          bounces={false}>
          {/* Brand Header Band (Bold Contrast BJB Navy #010281) */}
          <View style={[styles.brandHeader, { paddingTop: Math.max(insets.top + 20, 44) }]}>
            {/* Motif garis arsitektural bersih sebagai identitas visual panel header */}
            <View style={styles.motifFrameOuter} pointerEvents="none" />
            <View style={styles.motifFrameInner} pointerEvents="none" />
            <View style={styles.motifVerticalRule} pointerEvents="none" />

            <View style={styles.brandTopRow}>
              <View style={styles.logoFrame}>
                <Image source={AppLogo} style={styles.logoImage} resizeMode="contain" accessibilityLabel="Logo PT Bare Jaya Berdikari" />
              </View>
              <View style={styles.brandIdentity}>
                <AppText variant="bold" style={styles.companyName}>
                  PT. BARE JAYA BERDIKARI
                </AppText>
                <AppText variant="medium" style={styles.appSubtitle}>
                  Aplikasi Operasional Koperasi
                </AppText>
              </View>
            </View>

            <View style={styles.headerCopyBlock}>
              <AppText variant="bold" style={styles.headerHeadline}>
                Portal Petugas &amp; Anggota Resmi
              </AppText>
              <AppText style={styles.headerDescription}>
                Masuk untuk mencatat setoran angsuran lapangan, memantau pinjaman aktif, dan mengakses data koperasi secara langsung.
              </AppText>
            </View>

            {/* Garis aksen marun (#970029) pemisah identitas antara header navy dan lembar form putih */}
            <View style={styles.maroonRule} />
          </View>

          {/* Elevated White Form Card */}
          <View style={styles.bodyWrapper}>
            <View style={styles.formCard}>
              <View style={styles.formHeader}>
                <AppText variant="bold" style={styles.formTitle}>
                  Masuk ke Akun
                </AppText>
                <AppText style={styles.formSubtitle}>Gunakan email dan kata sandi yang terdaftar pada sistem koperasi.</AppText>
              </View>

              <View style={styles.formFields}>
                <Input
                  label="Email"
                  placeholder="nama@email.com"
                  placeholderTextColor="#64748B"
                  value={(values.email as string) || ''}
                  onChangeText={val => setValue('email', val)}
                  error={errors.email}
                  leftIcon={<AppIcon name="mail-outline" size={20} color={color.primary} />}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  textContentType="emailAddress"
                  returnKeyType="next"
                  onSubmitEditing={() => passwordInputRef.current?.focus()}
                  containerStyle={styles.inputContainerSpacing}
                  inputContainerStyle={styles.inputFieldBox}
                  style={styles.inputText}
                  accessibilityLabel="Email"
                />

                <Input
                  ref={passwordInputRef}
                  label="Kata Sandi"
                  placeholder="Masukkan kata sandi"
                  placeholderTextColor="#64748B"
                  secureTextEntry={!showPassword}
                  value={(values.password as string) || ''}
                  onChangeText={val => setValue('password', val)}
                  error={errors.password}
                  leftIcon={<AppIcon name="lock-outline" size={20} color={color.primary} />}
                  rightIcon={
                    <TouchableOpacity
                      onPress={() => setShowPassword(prev => !prev)}
                      style={styles.eyeToggleButton}
                      accessibilityRole="button"
                      accessibilityLabel={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}>
                      <AppIcon name={showPassword ? 'visibility-off' : 'visibility'} size={20} color="#475569" />
                    </TouchableOpacity>
                  }
                  autoCapitalize="none"
                  autoComplete="password"
                  textContentType="password"
                  returnKeyType="done"
                  onSubmitEditing={handleLogin}
                  containerStyle={styles.passwordInputSpacing}
                  inputContainerStyle={styles.inputFieldBox}
                  style={styles.inputText}
                  accessibilityLabel="Kata Sandi"
                />

                {/* Baris Status Syarat & Lupa Kata Sandi */}
                <View style={styles.utilityRow}>
                  <TouchableOpacity
                    onPress={() => setShowTermsModal(true)}
                    style={styles.termsButton}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel="Buka Syarat dan Kebijakan Layanan">
                    <AppIcon name={accepted ? 'check-circle' : 'info-outline'} size={16} color={accepted ? '#047857' : color.tertiary} />
                    <AppText variant="medium" style={[styles.termsLinkText, accepted ? styles.termsAcceptedText : styles.termsPendingText]}>
                      {accepted ? 'Syarat disetujui' : 'Baca Syarat'}
                    </AppText>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setShowForgotModal(true)}
                    style={styles.forgotButton}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel="Lupa Kata Sandi">
                    <AppText variant="semiBold" style={styles.forgotPasswordText}>
                      Lupa Kata Sandi?
                    </AppText>
                  </TouchableOpacity>
                </View>

                <Button
                  title={processing ? 'Memproses...' : 'Masuk ke Aplikasi'}
                  loading={processing}
                  disabled={processing}
                  size="large"
                  style={styles.loginButton}
                  onPress={handleLogin}
                />

                <TouchableOpacity
                  style={styles.registerPromptButton}
                  onPress={() => navigation.navigate('Register')}
                  disabled={processing}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  accessibilityLabel="Daftar Akun Nasabah Baru">
                  <AppText style={styles.registerPromptText}>
                    Belum punya akun?{' '}
                    <AppText variant="bold" style={styles.registerLinkText}>
                      Daftar Akun Baru
                    </AppText>
                  </AppText>
                </TouchableOpacity>

                {isBiometricAvailable && (
                  <View style={styles.biometricSection}>
                    <View style={styles.dividerContainer}>
                      <View style={styles.divider} />
                      <AppText variant="medium" style={styles.dividerText}>
                        Atau masuk cepat
                      </AppText>
                      <View style={styles.divider} />
                    </View>

                    <TouchableOpacity
                      style={[styles.biometricButton, processing ? styles.biometricButtonDisabled : null]}
                      onPress={handleBiometricLogin}
                      disabled={processing}
                      activeOpacity={0.75}
                      accessibilityRole="button"
                      accessibilityLabel={`Masuk dengan ${biometricLabel}`}>
                      <View style={styles.biometricIconWrap}>
                        <AppIcon name={Platform.OS === 'android' ? 'fingerprint' : 'face'} size={24} color={color.primary} />
                      </View>
                      <View style={styles.biometricTextWrap}>
                        <AppText variant="semiBold" style={styles.biometricTitle}>
                          Masuk dengan {biometricLabel}
                        </AppText>
                        <AppText style={styles.biometricSubtitle}>
                          {isBiometricEnabled ? 'Ketuk untuk verifikasi perangkat' : 'Aktif setelah login pertama kali'}
                        </AppText>
                      </View>
                      <AppIcon name="chevron-right" size={20} color="#475569" />
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </View>

            {/* Footer: Pusat Bantuan & Versi Resmi */}
            <View style={styles.footer}>
              <TouchableOpacity
                onPress={() => navigation.navigate('Help')}
                style={styles.helpButton}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Buka Pusat Bantuan">
                <AppIcon name="support-agent" size={16} color={color.primary} />
                <AppText variant="semiBold" style={styles.helpButtonText}>
                  Butuh Bantuan? Hubungi Admin
                </AppText>
              </TouchableOpacity>

              <AppText style={styles.versionText}>Koprasione v{APP_VERSION.name} · PT. Bare Jaya Berdikari</AppText>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <TermsModal visible={showTermsModal} onAccept={handleAcceptTerms} onClose={() => setShowTermsModal(false)} />

      <ForgotPasswordModal visible={showForgotModal} onClose={() => setShowForgotModal(false)} onOpenHelp={() => navigation.navigate('Help')} />
    </View>
  );
};

export default AuthScreen;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  flexOne: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: '#F8FAFC',
  },
  brandHeader: {
    backgroundColor: color.primary,
    paddingHorizontal: 24,
    paddingBottom: 52,
    position: 'relative',
    overflow: 'hidden',
  },
  motifFrameOuter: {
    position: 'absolute',
    top: -48,
    right: -48,
    width: 200,
    height: 200,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    transform: [{ rotate: '18deg' }],
  },
  motifFrameInner: {
    position: 'absolute',
    top: -16,
    right: -16,
    width: 136,
    height: 136,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    transform: [{ rotate: '18deg' }],
  },
  motifVerticalRule: {
    position: 'absolute',
    left: 24,
    bottom: 0,
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  brandTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 22,
  },
  logoFrame: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: color.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  logoImage: {
    width: 40,
    height: 40,
  },
  brandIdentity: {
    flex: 1,
    gap: 2,
  },
  companyName: {
    color: color.white,
    fontSize: 15,
    letterSpacing: 0.5,
  },
  appSubtitle: {
    color: '#DBEAFE',
    fontSize: 12,
  },
  headerCopyBlock: {
    gap: 6,
    maxWidth: 360,
  },
  headerHeadline: {
    color: color.white,
    fontSize: 22,
    lineHeight: 30,
  },
  headerDescription: {
    color: '#DBEAFE',
    fontSize: 13,
    lineHeight: 20,
  },
  maroonRule: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 4,
    backgroundColor: color.tertiary,
  },
  bodyWrapper: {
    flex: 1,
    paddingHorizontal: 20,
    marginTop: -28,
    justifyContent: 'space-between',
    gap: 24,
  },
  formCard: {
    backgroundColor: color.white,
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 5,
  },
  formHeader: {
    marginBottom: 20,
    gap: 4,
  },
  formTitle: {
    fontSize: 20,
    color: '#0F172A',
  },
  formSubtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: '#475569',
  },
  formFields: {
    width: '100%',
  },
  inputContainerSpacing: {
    marginBottom: 16,
  },
  passwordInputSpacing: {
    marginBottom: 8,
  },
  inputFieldBox: {
    height: 50,
    borderRadius: 12,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  inputText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: '#0F172A',
  },
  eyeToggleButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -8,
  },
  utilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
    gap: 8,
  },
  termsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    gap: 6,
    paddingRight: 8,
  },
  termsLinkText: {
    fontSize: 12,
  },
  termsAcceptedText: {
    color: '#047857',
  },
  termsPendingText: {
    color: color.tertiary,
  },
  forgotButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingLeft: 8,
  },
  forgotPasswordText: {
    fontSize: 12,
    color: color.tertiary,
  },
  loginButton: {
    width: '100%',
    height: 52,
    borderRadius: 12,
    paddingVertical: 0,
  },
  registerPromptButton: {
    marginTop: 14,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  registerPromptText: {
    fontSize: 13,
    color: '#475569',
  },
  registerLinkText: {
    fontSize: 13,
    color: color.primary,
  },
  biometricSection: {
    marginTop: 20,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: '#E2E8F0',
  },
  dividerText: {
    marginHorizontal: 12,
    fontSize: 12,
    color: '#475569',
  },
  biometricButton: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 58,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    gap: 12,
  },
  biometricButtonDisabled: {
    opacity: 0.6,
  },
  biometricIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  biometricTextWrap: {
    flex: 1,
  },
  biometricTitle: {
    fontSize: 13,
    color: '#0F172A',
  },
  biometricSubtitle: {
    fontSize: 11,
    color: '#475569',
  },
  footer: {
    alignItems: 'center',
    gap: 6,
    paddingBottom: 8,
  },
  helpButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 14,
    gap: 6,
  },
  helpButtonText: {
    fontSize: 13,
    color: color.primary,
  },
  versionText: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
  },
});
