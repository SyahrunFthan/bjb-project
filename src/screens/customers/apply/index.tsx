import { authSendEmailVerification } from '@/api/auth';
import {
  fetchMonthlyEligibility,
  MonthlyEligibilityData,
  MonthlyEligibilityTenor,
  MonthlyUploadDocItem,
  simulateMonthlyLoanApi,
  submitMonthlyLoan,
} from '@/api/customer';
import { color } from '@/assets/color';
import { AppText } from '@/components/AppText';
import Button from '@/components/Button';
import AppIcon from '@/components/Icon';
import { UploadModal } from '@/components/customers/personals/UploadModal';
import { calculateMonthlyDecliningPreview, MONTHLY_FIXED_AMOUNTS } from '@/constants/monthlyLoan';
import { useModal } from '@/hooks/useModal';
import { formatCurrency } from '@/lib/formatter';
import { CustomerDocument, RequirementDocument } from '@/model/loan';
import { RouteParamList } from '@/types/navigation';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StatusBar, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface Props {
  navigation: NativeStackNavigationProp<RouteParamList, 'MonthlyLoanApply'>;
}

const MonthlyLoanApplyScreen = ({ navigation }: Props) => {
  const modal = useModal();
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [eligibility, setEligibility] = useState<MonthlyEligibilityData | null>(null);
  const [selectedTenorId, setSelectedTenorId] = useState<string>('');
  const [selectedAmount, setSelectedAmount] = useState<number>(MONTHLY_FIXED_AMOUNTS[0]);
  const [showFullSchedule, setShowFullSchedule] = useState<boolean>(false);
  const [uploadModalVisible, setUploadModalVisible] = useState<boolean>(false);
  const [activeDoc, setActiveDoc] = useState<RequirementDocument | null>(null);
  const [processing, setProcessing] = useState<boolean>(false);
  const [sendingEmail, setSendingEmail] = useState<boolean>(false);

  const loadEligibility = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchMonthlyEligibility();
      setEligibility(data);
      if (data.tenors.length > 0) {
        const firstTenor = data.tenors[0];
        setSelectedTenorId(prev => prev || firstTenor.id);
        const amounts = firstTenor.allowed_amounts.length > 0 ? firstTenor.allowed_amounts : [...MONTHLY_FIXED_AMOUNTS];
        setSelectedAmount(prev => (amounts.includes(prev) ? prev : amounts[0]));
      }
    } catch {
      setError('Gagal memuat data pengajuan pinjaman bulanan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEligibility();
  }, [loadEligibility]);

  const selectedTenor: MonthlyEligibilityTenor | undefined = useMemo(
    () => eligibility?.tenors.find(t => t.id === selectedTenorId) || eligibility?.tenors[0],
    [eligibility, selectedTenorId],
  );

  const allowedAmounts = useMemo(() => {
    if (selectedTenor && selectedTenor.allowed_amounts.length > 0) {
      return selectedTenor.allowed_amounts;
    }
    return [...MONTHLY_FIXED_AMOUNTS];
  }, [selectedTenor]);

  const simulation = useMemo(() => {
    if (!selectedTenor) return null;
    return calculateMonthlyDecliningPreview(selectedAmount, selectedTenor.interest_rate, selectedTenor.duration_month || 12);
  }, [selectedTenor, selectedAmount]);

  const handleOpenUpload = (doc: MonthlyUploadDocItem) => {
    setActiveDoc(doc);
    setUploadModalVisible(true);
  };

  const handleUploadSuccess = (newDoc: CustomerDocument) => {
    setEligibility(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        upload_documents: prev.upload_documents.map(doc =>
          doc.id === newDoc.requirement_document_id
            ? {
                ...doc,
                uploaded: true,
                uploaded_file: {
                  id: newDoc.id,
                  file_name: newDoc.file_name,
                  file_path: newDoc.file_path,
                },
              }
            : doc,
        ),
      };
    });
  };

  const requiredDocsMissing = useMemo(() => (eligibility?.upload_documents || []).filter(d => d.is_required && !d.uploaded), [eligibility]);

  const handleSubmit = async () => {
    if (!selectedTenor) {
      modal.result.error('Tenor Tidak Tersedia', 'Belum ada produk tenor pinjaman bulanan yang aktif.');
      return;
    }
    if (requiredDocsMissing.length > 0) {
      modal.result.error(
        'Dokumen Belum Lengkap',
        `Harap unggah seluruh dokumen wajib terlebih dahulu: ${requiredDocsMissing.map(d => d.name).join(', ')}`,
      );
      return;
    }

    // Validasi simulasi server sebelum submit akhir
    try {
      await simulateMonthlyLoanApi(selectedTenor.id, selectedAmount);
    } catch {
      // Tetap lanjutkan submit dan biarkan backend mengembalikan error spesifik jika ada
    }

    await submitMonthlyLoan(selectedTenor.id, selectedAmount, modal, setProcessing, () => {
      navigation.goBack();
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor={color.white} barStyle="dark-content" />

      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <AppIcon name="arrow-back" size={20} color={color.black} />
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <AppText variant="bold" style={styles.headerTitle}>
            Ajukan Pinjaman Bulanan
          </AppText>
          <AppText style={styles.headerSubtitle}>Khusus Cabang &amp; Domisili Wilayah Ampana</AppText>
        </View>
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={color.primary} />
          <AppText style={styles.mutedText}>Memeriksa kelayakan pengajuan...</AppText>
        </View>
      ) : error || !eligibility ? (
        <View style={styles.centerBox}>
          <AppIcon name="error-outline" size={44} color="#DC2626" />
          <AppText style={styles.errorText}>{error || 'Data tidak tersedia.'}</AppText>
          <Button title="Coba Lagi" onPress={loadEligibility} />
        </View>
      ) : !eligibility.email_verified ? (
        <View style={styles.centerBox}>
          <View style={styles.gateIconWrap}>
            <AppIcon name="mark-email-unread" size={42} color="#B45309" />
          </View>
          <AppText variant="bold" style={styles.gateTitle}>
            Verifikasi Email Diperlukan
          </AppText>
          <AppText style={styles.gateDesc}>
            Sebelum mengajukan pinjaman bulanan, silakan klik tautan verifikasi yang telah dikirim ke{' '}
            <AppText variant="bold">{eligibility.email}</AppText>.
          </AppText>
          <View style={styles.gateButtons}>
            <Button
              title={sendingEmail ? 'Mengirim...' : 'Kirim Ulang Link Verifikasi'}
              disabled={sendingEmail}
              loading={sendingEmail}
              onPress={() => authSendEmailVerification({ modal, setSending: setSendingEmail })}
            />
            <Button title="Saya Sudah Verifikasi (Cek Ulang)" type="outline" onPress={loadEligibility} />
          </View>
        </View>
      ) : eligibility.area_eligible === false || eligibility.branch_eligible === false || eligibility.domicile_eligible === false ? (
        <View style={styles.centerBox}>
          <View style={[styles.gateIconWrap, { backgroundColor: '#FEF3C7' }]}>
            <AppIcon name="location-off" size={42} color="#B45309" />
          </View>
          <AppText variant="bold" style={styles.gateTitle}>
            Khusus Wilayah Cabang &amp; Domisili Ampana
          </AppText>
          <AppText style={styles.gateDesc}>
            {eligibility.area_ineligible_reason || (
              <>
                Saat ini pengajuan pinjaman bulanan hanya tersedia untuk nasabah terdaftar di{' '}
                <AppText variant="bold">{eligibility.required_branch_name || 'Kantor Cab. Ampana / Kantor Unit Bulanan'}</AppText> dan berdomisili di{' '}
                <AppText variant="bold">{eligibility.required_domicile_name || 'Kab. Tojo Una-Una (Wilayah Ampana)'}</AppText>.
              </>
            )}
            {eligibility.customer_branches && eligibility.customer_branches.length > 0
              ? ` Cabang terdaftar Anda: ${eligibility.customer_branches.join(', ')}.`
              : ''}
            {eligibility.customer_regency ? ` Domisili tercatat: ${eligibility.customer_regency}.` : ''}
          </AppText>
          <Button title="Kembali ke Beranda" onPress={() => navigation.goBack()} />
        </View>
      ) : !eligibility.job?.eligible ? (
        <View style={styles.centerBox}>
          <View style={[styles.gateIconWrap, { backgroundColor: '#FEE2E2' }]}>
            <AppIcon name="work-off" size={42} color="#DC2626" />
          </View>
          <AppText variant="bold" style={styles.gateTitle}>
            Profesi Belum Memenuhi Syarat
          </AppText>
          <AppText style={styles.gateDesc}>
            Pinjaman bulanan tersedia untuk kategori pekerjaan{' '}
            <AppText variant="bold">Pegawai Negeri (ASN PNS / PPPK), Honorer, Wiraswasta, atau Karyawan Swasta</AppText>. Profesi Anda saat ini
            tercatat sebagai <AppText variant="bold">{eligibility.job?.job_type_label || 'Belum Diisi'}</AppText>.
          </AppText>
          <Button title="Perbarui Profil Pekerjaan" onPress={() => navigation.navigate('Personal')} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* 1. Pilih Plafon Tetap (18 Opsi) */}
          <View style={styles.card}>
            <AppText variant="bold" style={styles.sectionTitle}>
              1. Pilih Plafon Pinjaman Bulanan
            </AppText>
            <AppText style={styles.sectionHint}>
              Tenor aktif: {selectedTenor?.name} (Bunga menurun {selectedTenor?.interest_rate}%/bulan)
            </AppText>

            <View style={styles.amountGrid}>
              {allowedAmounts.map(amt => {
                const isSelected = amt === selectedAmount;
                return (
                  <TouchableOpacity
                    key={amt}
                    activeOpacity={0.75}
                    onPress={() => setSelectedAmount(amt)}
                    style={[styles.amountChip, isSelected ? styles.amountChipSelected : styles.amountChipIdle]}>
                    <AppText variant={isSelected ? 'bold' : 'medium'} style={[styles.amountChipText, isSelected && styles.amountChipTextSelected]}>
                      Rp {formatCurrency(amt)}
                    </AppText>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* 2. Simulasi Angsuran Menurun */}
          {simulation && (
            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <AppText variant="bold" style={styles.sectionTitle}>
                  2. Simulasi Angsuran Menurun
                </AppText>
                <TouchableOpacity onPress={() => setShowFullSchedule(v => !v)}>
                  <AppText variant="semiBold" style={styles.linkText}>
                    {showFullSchedule ? 'Tutup Jadwal' : 'Lihat 12 Bulan'}
                  </AppText>
                </TouchableOpacity>
              </View>

              <View style={styles.simSummary}>
                <View style={styles.simRow}>
                  <AppText style={styles.simLabel}>Plafon Pinjaman</AppText>
                  <AppText variant="bold" style={styles.simVal}>
                    Rp {formatCurrency(selectedAmount)}
                  </AppText>
                </View>
                <View style={styles.simRow}>
                  <AppText style={styles.simLabel}>Angsuran Bulan ke-1 (Tertinggi)</AppText>
                  <AppText variant="bold" style={[styles.simVal, { color: color.primary }]}>
                    Rp {formatCurrency(simulation.firstInstallment)}
                  </AppText>
                </View>
                <View style={styles.simRow}>
                  <AppText style={styles.simLabel}>Angsuran Bulan ke-{selectedTenor?.duration_month || 12} (Terendah)</AppText>
                  <AppText variant="bold" style={[styles.simVal, { color: '#059669' }]}>
                    Rp {formatCurrency(simulation.lastInstallment)}
                  </AppText>
                </View>
                <View style={[styles.simRow, styles.simDividerTop]}>
                  <AppText style={styles.simLabel}>Total Pengembalian (Pokok + Jasa)</AppText>
                  <AppText variant="bold" style={styles.simVal}>
                    Rp {formatCurrency(simulation.totalAmount)}
                  </AppText>
                </View>
              </View>

              <AppText style={styles.payoffNote}>Catatan: Pelunasan dipercepat tetap membayarkan total sisa kewajiban jadwal penuh.</AppText>

              {showFullSchedule && (
                <View style={styles.scheduleTable}>
                  <View style={styles.scheduleHeader}>
                    <AppText variant="bold" style={[styles.schColNo, styles.scheduleHeaderText]}>
                      Bln
                    </AppText>
                    <AppText variant="bold" style={[styles.schColMoney, styles.scheduleHeaderText]}>
                      Pokok
                    </AppText>
                    <AppText variant="bold" style={[styles.schColMoney, styles.scheduleHeaderText]}>
                      Bunga 6,8%
                    </AppText>
                    <AppText variant="bold" style={[styles.schColMoney, styles.scheduleHeaderText]}>
                      Total
                    </AppText>
                  </View>
                  {simulation.schedules.map(item => (
                    <View key={item.sequenceNumber} style={styles.scheduleRow}>
                      <AppText style={styles.schColNo}>{item.sequenceNumber}</AppText>
                      <AppText style={styles.schColMoney}>{formatCurrency(item.principal)}</AppText>
                      <AppText style={styles.schColMoney}>{formatCurrency(item.interest)}</AppText>
                      <AppText variant="semiBold" style={styles.schColMoney}>
                        {formatCurrency(item.installment)}
                      </AppText>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}

          {/* 3. Unggah Dokumen Persyaratan Dinamis */}
          <View style={styles.card}>
            <AppText variant="bold" style={styles.sectionTitle}>
              3. Dokumen Persyaratan ({eligibility.upload_documents.filter(d => d.uploaded).length}/{eligibility.upload_documents.length})
            </AppText>
            <AppText style={styles.sectionHint}>
              Disesuaikan untuk profesi <AppText variant="bold">{eligibility.job?.job_type_label}</AppText> & status{' '}
              <AppText variant="bold">{eligibility.customer.marital_status === 'married' ? 'Menikah' : 'Lajang / Cerai'}</AppText>.
            </AppText>

            <View style={{ gap: 10, marginTop: 8 }}>
              {eligibility.upload_documents.map(doc => (
                <View key={doc.id} style={styles.docItem}>
                  <View style={{ flex: 1 }}>
                    <AppText variant="semiBold" style={styles.docName}>
                      {doc.name} {doc.is_required ? '*' : ''}
                    </AppText>
                    {doc.uploaded ? (
                      <AppText style={styles.docUploaded} numberOfLines={1}>
                        ✓ {doc.uploaded_file?.file_name || 'Sudah diunggah'}
                      </AppText>
                    ) : (
                      <AppText style={styles.docMissing}>Belum diunggah</AppText>
                    )}
                  </View>
                  <Button
                    title={doc.uploaded ? 'Ganti' : 'Unggah'}
                    type={doc.uploaded ? 'outline' : 'default'}
                    size="small"
                    onPress={() => handleOpenUpload(doc)}
                  />
                </View>
              ))}
            </View>

            {eligibility.physical_checklist_documents.length > 0 && (
              <View style={styles.physicalBox}>
                <AppText variant="bold" style={styles.physicalTitle}>
                  Berkas Fisik Wajib Diserahkan Setelah Pengajuan
                </AppText>
                <AppText style={styles.physicalDesc}>
                  Seluruh berkas wajib diunggah lewat aplikasi dan berkas fisik serta dokumen aslinya (termasuk perlengkapan berikut) wajib diserahkan
                  langsung ke kantor cabang atau petugas setelah mengajukan:
                </AppText>
                {eligibility.physical_checklist_documents.map(item => (
                  <AppText key={item.id} style={styles.physicalItem}>
                    • {item.name}
                  </AppText>
                ))}
              </View>
            )}
          </View>

          <Button
            title={processing ? 'Mengirim Pengajuan...' : 'Kirim Pengajuan Pinjaman'}
            size="large"
            loading={processing}
            disabled={processing}
            onPress={handleSubmit}
          />
          <AppText style={styles.footerNote}>
            Setelah mengajukan, serahkan berkas fisik ke petugas/kantor cabang. Admin akan memverifikasi dan menugaskan petugas survei rumah.
          </AppText>
        </ScrollView>
      )}

      <UploadModal
        visible={uploadModalVisible}
        onClose={() => setUploadModalVisible(false)}
        customerId={eligibility?.customer.id}
        activeReqDoc={activeDoc}
        onUploadSuccess={handleUploadSuccess}
      />
    </SafeAreaView>
  );
};

export default MonthlyLoanApplyScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F4FA' },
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
  headerTitleWrap: { flex: 1 },
  headerTitle: { fontSize: 16, color: color.black },
  headerSubtitle: { fontSize: 12, color: '#64748B', marginTop: 1 },
  scrollContent: { padding: 16, paddingBottom: 36, gap: 14 },
  card: {
    backgroundColor: color.white,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sectionTitle: { fontSize: 14, color: color.black, marginBottom: 4 },
  sectionHint: { fontSize: 12, color: '#64748B', marginBottom: 12 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  linkText: { fontSize: 12, color: color.primary },
  amountGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  amountChip: {
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    minWidth: '47%',
    alignItems: 'center',
  },
  amountChipSelected: { backgroundColor: '#EEF2FF', borderColor: color.primary },
  amountChipIdle: { backgroundColor: '#F8FAFC', borderColor: '#E2E8F0' },
  amountChipText: { fontSize: 12, color: '#334155' },
  amountChipTextSelected: { color: color.primary },
  simSummary: { backgroundColor: '#F8FAFC', borderRadius: 12, padding: 12, gap: 8 },
  simRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  simDividerTop: { borderTopWidth: 1, borderTopColor: '#E2E8F0', paddingTop: 8, marginTop: 2 },
  simLabel: { fontSize: 12, color: '#475569' },
  simVal: { fontSize: 13, color: '#0F172A' },
  payoffNote: { fontSize: 11, color: '#B45309', marginTop: 8 },
  scheduleTable: { marginTop: 12, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, overflow: 'hidden' },
  scheduleHeader: { flexDirection: 'row', backgroundColor: '#F1F5F9', paddingVertical: 8, paddingHorizontal: 10 },
  scheduleHeaderText: { fontSize: 11, color: '#334155' },
  scheduleRow: { flexDirection: 'row', paddingVertical: 7, paddingHorizontal: 10, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  schColNo: { width: 32, fontSize: 11, color: '#475569' },
  schColMoney: { flex: 1, fontSize: 11, textAlign: 'right', color: '#0F172A' },
  docItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  docName: { fontSize: 13, color: '#0F172A' },
  docUploaded: { fontSize: 11, color: '#059669', marginTop: 2 },
  docMissing: { fontSize: 11, color: '#B45309', marginTop: 2 },
  physicalBox: {
    marginTop: 14,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 10,
    padding: 12,
  },
  physicalTitle: { fontSize: 12, color: '#92400E', marginBottom: 4 },
  physicalDesc: { fontSize: 11, color: '#92400E', lineHeight: 16, marginBottom: 6 },
  physicalItem: { fontSize: 11, color: '#78350F', lineHeight: 18 },
  footerNote: { fontSize: 12, color: '#64748B', textAlign: 'center', marginTop: 4 },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  mutedText: { fontSize: 13, color: '#64748B' },
  errorText: { fontSize: 13, color: '#DC2626', textAlign: 'center' },
  gateIconWrap: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gateTitle: { fontSize: 18, color: '#0F172A', textAlign: 'center' },
  gateDesc: { fontSize: 13, color: '#475569', textAlign: 'center', lineHeight: 20 },
  gateButtons: { width: '100%', gap: 10, marginTop: 8 },
});
