import { loanRejectFromMobile, loanSubmitSurvey } from '@/api/loan';
import { color } from '@/assets/color';
import { AppText } from '@/components/AppText';
import Button from '@/components/Button';
import AppIcon from '@/components/Icon';
import Input from '@/components/Input';
import Select from '@/components/Select';
import MapLocationPickerModal from '@/components/ui/MapLocationPickerModal';
import { houseOwnershipOptions, HouseOwnershipStatus, SurveyRecommendation, surveyRecommendationOptions } from '@/constants/monthlyLoan';
import { useModal } from '@/hooks/useModal';
import { formatCurrency } from '@/lib/formatter';
import { RouteParamList } from '@/types/navigation';
import Geolocation from '@react-native-community/geolocation';
import { RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useEffect, useRef, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  PermissionsAndroid,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';

interface Props {
  navigation: NativeStackNavigationProp<RouteParamList, 'LoanSurvey'>;
  route: RouteProp<RouteParamList, 'LoanSurvey'>;
}

interface SurveyPhotoItem {
  uri: string;
  name: string;
  type: string;
}

const MAX_SURVEY_PHOTOS = 2;

const LoanSurveyScreen = ({ navigation, route }: Props) => {
  const { loan } = route.params;
  const modal = useModal();

  const [houseOwnership, setHouseOwnership] = useState<HouseOwnershipStatus | ''>(loan.survey_data?.house_ownership || '');
  const [recommendation, setRecommendation] = useState<SurveyRecommendation | ''>(loan.survey_data?.recommendation || '');
  const [notes, setNotes] = useState<string>(loan.survey_data?.notes || '');
  const [photos, setPhotos] = useState<SurveyPhotoItem[]>([]);
  const [latitude, setLatitude] = useState<number | null>(loan.survey_data?.latitude ?? null);
  const [longitude, setLongitude] = useState<number | null>(loan.survey_data?.longitude ?? null);
  const [locationSource, setLocationSource] = useState<'map' | 'gps' | null>(
    loan.survey_data?.latitude && loan.survey_data?.longitude ? 'map' : null,
  );
  const [mapModalVisible, setMapModalVisible] = useState<boolean>(false);
  const [fetchingGps, setFetchingGps] = useState<boolean>(false);
  const hasManualLocationRef = useRef<boolean>(Boolean(loan.survey_data?.latitude && loan.survey_data?.longitude));
  const [processing, setProcessing] = useState<boolean>(false);

  const [rejectModalVisible, setRejectModalVisible] = useState<boolean>(false);
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleFetchGps = async (manualTrigger = false) => {
    try {
      if (manualTrigger) setFetchingGps(true);
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          if (manualTrigger) {
            modal.result.error('Izin Lokasi Ditolak', 'Aktifkan izin lokasi atau tentukan titik langsung lewat peta.');
            setFetchingGps(false);
          }
          return;
        }
      }
      Geolocation.getCurrentPosition(
        position => {
          if (manualTrigger || !hasManualLocationRef.current) {
            setLatitude(position.coords.latitude);
            setLongitude(position.coords.longitude);
            setLocationSource('gps');
            if (manualTrigger) hasManualLocationRef.current = false;
          }
          if (manualTrigger) setFetchingGps(false);
        },
        () => {
          if (manualTrigger) {
            modal.result.error('GPS Tidak Tersedia', 'Gagal membaca GPS otomatis. Silakan tentukan titik lokasi melalui peta.');
            setFetchingGps(false);
          }
        },
        { enableHighAccuracy: manualTrigger, timeout: 10000, maximumAge: manualTrigger ? 0 : 60000 },
      );
    } catch {
      if (manualTrigger) setFetchingGps(false);
    }
  };

  useEffect(() => {
    if (!hasManualLocationRef.current) {
      handleFetchGps(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCapturePhoto = async (source: 'camera' | 'gallery') => {
    if (photos.length >= MAX_SURVEY_PHOTOS) {
      modal.result.error('Batas Foto Tercapai', 'Maksimal 2 foto rumah untuk hasil survei.');
      return;
    }

    try {
      if (source === 'camera' && Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA);
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          modal.result.error('Izin Kamera Ditolak', 'Aplikasi membutuhkan akses kamera untuk memotret rumah survei.');
          return;
        }
      }

      const pickerOptions = {
        mediaType: 'photo' as const,
        maxWidth: 1280,
        maxHeight: 1280,
        quality: 0.7 as const,
      };

      const result = source === 'camera' ? await launchCamera(pickerOptions) : await launchImageLibrary(pickerOptions);

      if (result.didCancel || !result.assets || result.assets.length === 0) return;
      if (result.errorCode) {
        modal.result.error('Gagal Mengambil Foto', result.errorMessage || 'Terjadi kesalahan saat memilih foto.');
        return;
      }

      const asset = result.assets[0];
      if (!asset.uri) return;

      setPhotos(prev => {
        if (prev.length >= MAX_SURVEY_PHOTOS) return prev;
        return [
          ...prev,
          {
            uri: asset.uri as string,
            name: asset.fileName || `survey_${Date.now()}.jpg`,
            type: asset.type || 'image/jpeg',
          },
        ];
      });
      setErrors(prev => ({ ...prev, photos: '' }));
    } catch {
      modal.result.error('Kesalahan', 'Gagal membuka kamera/galeri.');
    }
  };

  const handleRemovePhoto = (idx: number) => {
    setPhotos(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSubmitSurvey = () => {
    const nextErrors: Record<string, string> = {};
    if (!houseOwnership) nextErrors.house_ownership = 'Kepemilikan rumah wajib dipilih';
    if (!recommendation) nextErrors.recommendation = 'Rekomendasi survei wajib dipilih';
    if (notes.trim().length < 5) nextErrors.notes = 'Catatan hasil survei minimal 5 karakter';
    if (photos.length < 1 || photos.length > MAX_SURVEY_PHOTOS) {
      nextErrors.photos = 'Wajib mengunggah 1–2 foto rumah hasil survei';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !houseOwnership || !recommendation) return;

    loanSubmitSurvey(
      loan.id,
      {
        house_ownership: houseOwnership,
        recommendation,
        notes: notes.trim(),
        latitude,
        longitude,
        photos,
      },
      modal,
      setProcessing,
      () => navigation.goBack(),
    );
  };

  const handleDirectReject = () => {
    if (rejectionReason.trim().length < 5) {
      modal.result.error('Alasan Penolakan Wajib', 'Isi alasan penolakan minimal 5 karakter agar diketahui nasabah.');
      return;
    }
    setRejectModalVisible(false);
    loanRejectFromMobile(loan.id, rejectionReason, modal, setProcessing, () => navigation.goBack());
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor={color.white} barStyle="dark-content" />

      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <AppIcon name="arrow-back" size={20} color={color.black} />
        </TouchableOpacity>
        <View style={styles.headerTextWrap}>
          <AppText variant="bold" style={styles.headerTitle}>
            Input Survei Rumah
          </AppText>
          <AppText style={styles.headerSubtitle}>Khusus Pengajuan Pinjaman Bulanan</AppText>
        </View>
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Info Nasabah */}
          <View style={styles.card}>
            <AppText variant="bold" style={styles.cardTitle}>
              Data Pengajuan Nasabah
            </AppText>
            <View style={styles.infoRow}>
              <AppText style={styles.infoLabel}>Nama Nasabah</AppText>
              <AppText variant="semiBold" style={styles.infoVal}>
                {loan.customer?.full_name || '-'}
              </AppText>
            </View>
            <View style={styles.infoRow}>
              <AppText style={styles.infoLabel}>No. HP</AppText>
              <AppText style={styles.infoVal}>{loan.customer?.phone_number || '-'}</AppText>
            </View>
            <View style={styles.infoRow}>
              <AppText style={styles.infoLabel}>Plafon Diajukan</AppText>
              <AppText variant="bold" style={[styles.infoVal, { color: color.primary }]}>
                Rp {formatCurrency(loan.amount)}
              </AppText>
            </View>
            <View style={styles.locationBlock}>
              <View style={styles.infoRow}>
                <AppText style={styles.infoLabel}>{locationSource === 'map' ? 'Titik Lokasi (Peta)' : 'Lokasi GPS Terdeteksi'}</AppText>
                <AppText style={styles.infoVal}>
                  {latitude !== null && longitude !== null ? `${latitude.toFixed(5)}, ${longitude.toFixed(5)}` : 'Belum ditentukan'}
                </AppText>
              </View>
              <View style={styles.locationActionRow}>
                <TouchableOpacity style={styles.mapPickBtn} onPress={() => setMapModalVisible(true)} activeOpacity={0.75}>
                  <AppIcon name="map" size={16} color={color.white} />
                  <AppText variant="semiBold" style={styles.mapPickText}>
                    Pilih Titik di Maps
                  </AppText>
                </TouchableOpacity>
                <TouchableOpacity style={styles.gpsRefreshBtn} onPress={() => handleFetchGps(true)} disabled={fetchingGps} activeOpacity={0.75}>
                  <AppIcon name="my-location" size={16} color={color.primary} />
                  <AppText variant="semiBold" style={styles.gpsRefreshText}>
                    {fetchingGps ? 'Mencari...' : 'GPS'}
                  </AppText>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Form Survei */}
          <View style={styles.card}>
            <AppText variant="bold" style={styles.cardTitle}>
              Hasil Kunjungan Survei
            </AppText>

            <Select
              label="Status Kepemilikan Rumah"
              placeholder="Pilih status kepemilikan"
              value={houseOwnership}
              onValueChange={val => setHouseOwnership(val as HouseOwnershipStatus)}
              options={houseOwnershipOptions}
              error={errors.house_ownership}
            />

            <Select
              label="Rekomendasi Petugas"
              placeholder="Pilih rekomendasi kelayakan"
              value={recommendation}
              onValueChange={val => setRecommendation(val as SurveyRecommendation)}
              options={surveyRecommendationOptions}
              error={errors.recommendation}
            />

            <Input
              label="Catatan Hasil Survei Rumah"
              placeholder="Jelaskan kondisi rumah, lingkungan sekitar, & hasil wawancara..."
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={3}
              error={errors.notes}
            />

            {/* Foto Survei (Maks 2 Gambar, Terkompresi) */}
            <View style={styles.photoSection}>
              <View style={styles.photoHeaderRow}>
                <AppText variant="semiBold" style={styles.photoLabel}>
                  Foto Kondisi Rumah ({photos.length}/2)
                </AppText>
              </View>

              {photos.length > 0 && (
                <View style={styles.previewRow}>
                  {photos.map((photo, idx) => (
                    <View key={`${photo.uri}-${idx}`} style={styles.previewWrap}>
                      <Image source={{ uri: photo.uri }} style={styles.previewImage} />
                      <TouchableOpacity style={styles.removeBtn} onPress={() => handleRemovePhoto(idx)}>
                        <AppIcon name="close" size={14} color={color.white} />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}

              {photos.length < MAX_SURVEY_PHOTOS && (
                <View style={styles.photoActions}>
                  <TouchableOpacity style={styles.photoPickBtn} onPress={() => handleCapturePhoto('camera')} activeOpacity={0.75}>
                    <AppIcon name="photo-camera" size={20} color={color.primary} />
                    <AppText variant="semiBold" style={styles.photoPickText}>
                      Ambil Foto Kamera
                    </AppText>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.photoPickBtn} onPress={() => handleCapturePhoto('gallery')} activeOpacity={0.75}>
                    <AppIcon name="photo-library" size={20} color={color.primary} />
                    <AppText variant="semiBold" style={styles.photoPickText}>
                      Pilih dari Galeri
                    </AppText>
                  </TouchableOpacity>
                </View>
              )}
              {!!errors.photos && <AppText style={styles.errorText}>{errors.photos}</AppText>}
            </View>
          </View>

          <Button
            title={processing ? 'Mengirim Laporan...' : 'Kirim Laporan Survei'}
            size="large"
            loading={processing}
            disabled={processing}
            onPress={handleSubmitSurvey}
          />

          <TouchableOpacity style={styles.rejectDirectBtn} onPress={() => setRejectModalVisible(true)} disabled={processing} activeOpacity={0.75}>
            <AppIcon name="cancel" size={18} color="#DC2626" />
            <AppText variant="semiBold" style={styles.rejectDirectText}>
              Tolak Pengajuan Langsung
            </AppText>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Modal Pilih Titik Lokasi di Peta */}
      <MapLocationPickerModal
        visible={mapModalVisible}
        initialLatitude={latitude}
        initialLongitude={longitude}
        onClose={() => setMapModalVisible(false)}
        onConfirm={(selectedLat, selectedLng) => {
          hasManualLocationRef.current = true;
          setLatitude(selectedLat);
          setLongitude(selectedLng);
          setLocationSource('map');
          setMapModalVisible(false);
        }}
      />

      {/* Modal Alasan Penolakan Langsung */}
      <Modal visible={rejectModalVisible} transparent animationType="fade" onRequestClose={() => setRejectModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalBox}>
            <AppText variant="bold" style={styles.modalTitle}>
              Tolak Pengajuan di Lapangan
            </AppText>
            <AppText style={styles.modalDesc}>Alasan penolakan wajib diisi dan akan dikirim ke nasabah serta tercatat untuk Owner/Admin.</AppText>
            <Input
              label="Alasan Penolakan"
              placeholder="Contoh: Alamat rumah tidak sesuai KTP / tidak layak..."
              value={rejectionReason}
              onChangeText={setRejectionReason}
              multiline
              numberOfLines={3}
            />
            <View style={styles.modalFooter}>
              <Button title="Batal" type="outline" style={styles.flex} onPress={() => setRejectModalVisible(false)} />
              <Button
                title="Tolak Sekarang"
                style={[styles.flex, { backgroundColor: '#DC2626', borderColor: '#DC2626' }]}
                onPress={handleDirectReject}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default LoanSurveyScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F4FA' },
  flex: { flex: 1 },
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
  headerTextWrap: { flex: 1 },
  headerTitle: { fontSize: 16, color: color.black },
  headerSubtitle: { fontSize: 12, color: '#64748B', marginTop: 1 },
  scrollContent: { padding: 16, paddingBottom: 36, gap: 14 },
  card: {
    backgroundColor: color.white,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  cardTitle: { fontSize: 14, color: '#0F172A', marginBottom: 4 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  infoLabel: { fontSize: 12, color: '#64748B' },
  infoVal: { fontSize: 13, color: '#0F172A' },
  locationBlock: { marginTop: 4, gap: 8 },
  locationActionRow: { flexDirection: 'row', gap: 8 },
  mapPickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 40,
    borderRadius: 10,
    backgroundColor: color.primary,
    paddingHorizontal: 12,
  },
  mapPickText: { fontSize: 12, color: color.white },
  gpsRefreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    minHeight: 40,
    borderRadius: 10,
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    paddingHorizontal: 14,
  },
  gpsRefreshText: { fontSize: 12, color: color.primary },
  photoSection: { marginTop: 6, gap: 10 },
  photoHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  photoLabel: { fontSize: 13, color: '#0F172A' },
  photoHint: { fontSize: 11, color: '#64748B' },
  previewRow: { flexDirection: 'row', gap: 12 },
  previewWrap: { position: 'relative' },
  previewImage: { width: 110, height: 110, borderRadius: 12, borderWidth: 1, borderColor: '#CBD5E1' },
  removeBtn: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoActions: { flexDirection: 'row', gap: 10 },
  photoPickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    borderRadius: 12,
    paddingVertical: 12,
  },
  photoPickText: { fontSize: 12, color: color.primary },
  errorText: { fontSize: 12, color: '#DC2626' },
  rejectDirectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  rejectDirectText: { fontSize: 13, color: '#DC2626' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  modalBox: {
    backgroundColor: color.white,
    borderRadius: 16,
    padding: 18,
    gap: 10,
  },
  modalTitle: { fontSize: 16, color: '#0F172A' },
  modalDesc: { fontSize: 12, color: '#64748B', lineHeight: 18 },
  modalFooter: { flexDirection: 'row', gap: 10, marginTop: 6 },
});
