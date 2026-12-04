import { color } from '@/assets/color';
import { AppText } from '@/components/AppText';
import Button from '@/components/Button';
import AppIcon from '@/components/Icon';
import React from 'react';
import { Alert, Linking, Modal, StyleSheet, TouchableOpacity, View } from 'react-native';

interface ForgotPasswordModalProps {
  visible: boolean;
  onClose: () => void;
  onOpenHelp: () => void;
}

const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({ visible, onClose, onOpenHelp }) => {
  const handleOpenLink = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Tidak Dapat Membuka Tautan', 'Pastikan aplikasi WhatsApp atau Email tersedia di perangkat Anda.');
    }
  };

  return (
    <Modal visible={visible} animationType="fade" transparent={true} onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.accentBar} />

          <View style={styles.header}>
            <View style={styles.headerTitleWrap}>
              <View style={styles.iconCircle}>
                <AppIcon name="lock-reset" size={22} color={color.primary} />
              </View>
              <AppText variant="bold" style={styles.title}>
                Reset Kata Sandi
              </AppText>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeButton}
              accessibilityRole="button"
              accessibilityLabel="Tutup dialog reset kata sandi">
              <AppIcon name="close" size={22} color="#334155" />
            </TouchableOpacity>
          </View>

          <View style={styles.body}>
            <AppText style={styles.description}>
              Untuk menjaga keamanan akun koperasi, pengaturan ulang kata sandi dilakukan secara terpusat oleh Super Admin atau Admin Cabang PT. Bare
              Jaya Berdikari.
            </AppText>

            <View style={styles.stepsBox}>
              <View style={styles.stepRow}>
                <AppText variant="bold" style={styles.stepNumber}>
                  1.
                </AppText>
                <AppText style={styles.stepText}>Siapkan nama lengkap, email terdaftar, dan ID Pegawai atau Nomor Anggota Anda.</AppText>
              </View>
              <View style={styles.stepRow}>
                <AppText variant="bold" style={styles.stepNumber}>
                  2.
                </AppText>
                <AppText style={styles.stepText}>
                  Hubungi Admin Cabang atau Kantor Pusat pada jam operasional (Senin - Jumat, 08:00 - 16:00 WITA).
                </AppText>
              </View>
              <View style={styles.stepRow}>
                <AppText variant="bold" style={styles.stepNumber}>
                  3.
                </AppText>
                <AppText style={styles.stepText}>
                  Setelah admin mereset kata sandi, gunakan kata sandi sementara tersebut untuk masuk kembali.
                </AppText>
              </View>
            </View>

            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.channelButton}
                activeOpacity={0.8}
                onPress={() =>
                  handleOpenLink(
                    'https://wa.me/6282151077894?text=Halo%20Admin%20PT.%20Bare%20Jaya%20Berdikari,%20saya%20membutuhkan%20bantuan%20reset%20kata%20sandi%20akun%20Koprasione.',
                  )
                }
                accessibilityRole="button"
                accessibilityLabel="Hubungi Admin lewat WhatsApp">
                <View style={styles.channelIcon}>
                  <AppIcon name="chat" size={18} color="#047857" />
                </View>
                <View style={styles.channelTextWrap}>
                  <AppText variant="semiBold" style={styles.channelTitle}>
                    Hubungi Admin via WhatsApp
                  </AppText>
                  <AppText style={styles.channelSubtitle}>082151077894</AppText>
                </View>
                <AppIcon name="chevron-right" size={20} color="#64748B" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.channelButton}
                activeOpacity={0.8}
                onPress={() => handleOpenLink('mailto:bjb@barejaya.id?subject=Permintaan%20Reset%20Kata%20Sandi%20Koprasione')}
                accessibilityRole="button"
                accessibilityLabel="Kirim Email ke Admin">
                <View style={[styles.channelIcon, { backgroundColor: '#EEF2FF' }]}>
                  <AppIcon name="email" size={18} color={color.primary} />
                </View>
                <View style={styles.channelTextWrap}>
                  <AppText variant="semiBold" style={styles.channelTitle}>
                    Kirim Email ke Kantor Pusat
                  </AppText>
                  <AppText style={styles.channelSubtitle}>bjb@barejaya.id</AppText>
                </View>
                <AppIcon name="chevron-right" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.helpLinkButton}
              onPress={() => {
                onClose();
                onOpenHelp();
              }}
              accessibilityRole="button"
              accessibilityLabel="Buka halaman Pusat Bantuan">
              <AppText variant="semiBold" style={styles.helpLinkText}>
                Buka Pusat Bantuan
              </AppText>
            </TouchableOpacity>
            <Button title="Mengerti" type="default" size="medium" onPress={onClose} style={styles.confirmButton} />
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default ForgotPasswordModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  container: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: color.white,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 10,
  },
  accentBar: {
    height: 4,
    backgroundColor: color.tertiary,
    width: '100%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 17,
    color: '#0F172A',
  },
  closeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  body: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 14,
  },
  description: {
    fontSize: 13,
    lineHeight: 20,
    color: '#475569',
  },
  stepsBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    gap: 8,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  stepNumber: {
    fontSize: 12,
    color: color.primary,
    lineHeight: 18,
  },
  stepText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: '#334155',
  },
  actions: {
    gap: 10,
  },
  channelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 54,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: color.white,
    gap: 12,
  },
  channelIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  channelTextWrap: {
    flex: 1,
  },
  channelTitle: {
    fontSize: 13,
    color: '#0F172A',
  },
  channelSubtitle: {
    fontSize: 12,
    color: '#475569',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 12,
  },
  helpLinkButton: {
    minHeight: 44,
    paddingHorizontal: 8,
    justifyContent: 'center',
  },
  helpLinkText: {
    fontSize: 13,
    color: color.primary,
  },
  confirmButton: {
    minWidth: 120,
  },
});
