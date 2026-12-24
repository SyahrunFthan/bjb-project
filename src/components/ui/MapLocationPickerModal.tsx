import { color } from '@/assets/color';
import { AppText } from '@/components/AppText';
import Button from '@/components/Button';
import AppIcon from '@/components/Icon';
import Geolocation from '@react-native-community/geolocation';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Modal, PermissionsAndroid, Platform, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import WebView, { WebViewMessageEvent } from 'react-native-webview';

interface Props {
  visible: boolean;
  initialLatitude: number | null;
  initialLongitude: number | null;
  onClose: () => void;
  onConfirm: (latitude: number, longitude: number) => void;
}

const DEFAULT_AMPANA_LAT = -0.8705;
const DEFAULT_AMPANA_LNG = 121.5762;

const buildLeafletHtml = (startLat: number, startLng: number): string => `
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      background: #e2e8f0;
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
    }
    .layer-toggle {
      position: absolute;
      top: 12px;
      right: 12px;
      z-index: 1000;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      padding: 8px 12px;
      font-size: 12px;
      font-weight: 700;
      color: #0f172a;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.16);
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <button id="layerBtn" class="layer-toggle" type="button">Mode Satelit</button>

  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    (function () {
      var initialLat = ${startLat};
      var initialLng = ${startLng};

      var osmLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap'
      });

      var satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 19,
        attribution: '&copy; Esri'
      });

      var map = L.map('map', {
        center: [initialLat, initialLng],
        zoom: 16,
        layers: [osmLayer],
        zoomControl: true
      });

      var marker = L.marker([initialLat, initialLng], { draggable: true }).addTo(map);
      var isSatellite = false;

      function notifyApp(lat, lng) {
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'location_selected',
            lat: Number(lat.toFixed(6)),
            lng: Number(lng.toFixed(6))
          }));
        }
      }

      map.on('click', function (e) {
        marker.setLatLng(e.latlng);
        notifyApp(e.latlng.lat, e.latlng.lng);
      });

      marker.on('dragend', function () {
        var pos = marker.getLatLng();
        notifyApp(pos.lat, pos.lng);
      });

      document.getElementById('layerBtn').addEventListener('click', function () {
        if (isSatellite) {
          map.removeLayer(satelliteLayer);
          map.addLayer(osmLayer);
          this.textContent = 'Mode Satelit';
        } else {
          map.removeLayer(osmLayer);
          map.addLayer(satelliteLayer);
          this.textContent = 'Mode Peta Jalan';
        }
        isSatellite = !isSatellite;
      });

      window.setMarkerLocation = function (lat, lng, zoomLevel) {
        var nextLatLng = L.latLng(lat, lng);
        marker.setLatLng(nextLatLng);
        map.setView(nextLatLng, zoomLevel || 16);
        notifyApp(lat, lng);
      };
    })();
  </script>
</body>
</html>
`;

interface NominatimItem {
  lat: string;
  lon: string;
  display_name?: string;
}

const MapLocationPickerModal = ({ visible, initialLatitude, initialLongitude, onClose, onConfirm }: Props) => {
  const webViewRef = useRef<WebView>(null);
  const resolvedStartLat = initialLatitude ?? DEFAULT_AMPANA_LAT;
  const resolvedStartLng = initialLongitude ?? DEFAULT_AMPANA_LNG;

  const [draftLat, setDraftLat] = useState<number>(resolvedStartLat);
  const [draftLng, setDraftLng] = useState<number>(resolvedStartLng);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searching, setSearching] = useState<boolean>(false);
  const [locatingGps, setLocatingGps] = useState<boolean>(false);
  const [mapLoading, setMapLoading] = useState<boolean>(true);
  const [mapError, setMapError] = useState<string | null>(null);
  const [infoText, setInfoText] = useState<string>('Ketuk peta atau geser pin merah untuk menentukan titik rumah');

  useEffect(() => {
    if (visible) {
      const nextLat = initialLatitude ?? DEFAULT_AMPANA_LAT;
      const nextLng = initialLongitude ?? DEFAULT_AMPANA_LNG;
      setDraftLat(nextLat);
      setDraftLng(nextLng);
      setMapError(null);
      setMapLoading(true);
      setInfoText('Ketuk peta atau geser pin merah untuk menentukan titik rumah');
    }
  }, [visible, initialLatitude, initialLongitude]);

  const htmlContent = useMemo(
    () => buildLeafletHtml(resolvedStartLat, resolvedStartLng),
    // Rebuild initial HTML only when modal becomes visible with starting coordinates
    [visible, resolvedStartLat, resolvedStartLng],
  );

  const moveMapMarker = (lat: number, lng: number, zoom = 16) => {
    setDraftLat(lat);
    setDraftLng(lng);
    webViewRef.current?.injectJavaScript(`window.setMarkerLocation(${lat}, ${lng}, ${zoom}); true;`);
  };

  const handleWebViewMessage = (event: WebViewMessageEvent) => {
    try {
      const payload = JSON.parse(event.nativeEvent.data) as { type?: string; lat?: number; lng?: number };
      if (payload.type === 'location_selected' && typeof payload.lat === 'number' && typeof payload.lng === 'number') {
        setDraftLat(payload.lat);
        setDraftLng(payload.lng);
      }
    } catch {
      // Abaikan pesan yang bukan JSON koordinat
    }
  };

  const handleUseCurrentGps = async () => {
    try {
      setLocatingGps(true);
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          setInfoText('Izin lokasi ditolak. Aktifkan izin lokasi atau geser pin manual di peta.');
          setLocatingGps(false);
          return;
        }
      }

      Geolocation.getCurrentPosition(
        position => {
          moveMapMarker(position.coords.latitude, position.coords.longitude, 17);
          setInfoText('Titik lokasi dipindahkan ke GPS perangkat saat ini.');
          setLocatingGps(false);
        },
        () => {
          setInfoText('Gagal membaca GPS perangkat. Anda tetap dapat menggeser pin di peta.');
          setLocatingGps(false);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 },
      );
    } catch {
      setInfoText('Gagal membaca GPS perangkat.');
      setLocatingGps(false);
    }
  };

  const handleSearchPlace = async () => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    try {
      setSearching(true);
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=id&q=${encodeURIComponent(trimmed)}`;
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'KoprasioneMobileApp/1.0',
          Accept: 'application/json',
        },
      });
      const results = (await response.json()) as NominatimItem[];
      if (Array.isArray(results) && results.length > 0) {
        const lat = Number(results[0].lat);
        const lng = Number(results[0].lon);
        if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
          moveMapMarker(lat, lng, 16);
          setInfoText(results[0].display_name ? `Lokasi: ${results[0].display_name}` : 'Lokasi ditemukan di peta.');
          return;
        }
      }
      setInfoText(`Area "${trimmed}" tidak ditemukan. Coba kata kunci lain atau geser pin manual.`);
    } catch {
      setInfoText('Pencarian alamat gagal (periksa koneksi internet). Anda tetap bisa menggeser pin.');
    } finally {
      setSearching(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.7}>
            <AppIcon name="close" size={20} color={color.black} />
          </TouchableOpacity>
          <View style={styles.headerTitleWrap}>
            <AppText variant="bold" style={styles.headerTitle}>
              Pilih Titik Lokasi di Peta
            </AppText>
            <AppText style={styles.headerSub} numberOfLines={1}>
              {infoText}
            </AppText>
          </View>
        </View>

        <View style={styles.searchBarRow}>
          <View style={styles.searchInputWrap}>
            <AppIcon name="search" size={18} color="#64748B" />
            <TextInput
              style={styles.searchInput}
              placeholder="Cari desa, kelurahan, atau wilayah (cth: Ampana)"
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={handleSearchPlace}
              returnKeyType="search"
            />
          </View>
          <TouchableOpacity style={styles.searchBtn} onPress={handleSearchPlace} disabled={searching} activeOpacity={0.75}>
            {searching ? <ActivityIndicator size="small" color={color.white} /> : <AppText style={styles.searchBtnText}>Cari</AppText>}
          </TouchableOpacity>
        </View>

        <View style={styles.quickActionRow}>
          <TouchableOpacity style={styles.quickChip} onPress={handleUseCurrentGps} disabled={locatingGps} activeOpacity={0.75}>
            {locatingGps ? <ActivityIndicator size="small" color={color.primary} /> : <AppIcon name="my-location" size={15} color={color.primary} />}
            <AppText variant="semiBold" style={styles.quickChipText}>
              GPS Saat Ini
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickChip}
            onPress={() => {
              moveMapMarker(DEFAULT_AMPANA_LAT, DEFAULT_AMPANA_LNG, 14);
              setInfoText('Peta diarahkan ke wilayah Ampana, Kab. Tojo Una-Una.');
            }}
            activeOpacity={0.75}>
            <AppIcon name="location-city" size={15} color={color.primary} />
            <AppText variant="semiBold" style={styles.quickChipText}>
              Pusat Ampana
            </AppText>
          </TouchableOpacity>
        </View>

        <View style={styles.mapWrap}>
          {mapError ? (
            <View style={styles.errorState}>
              <AppIcon name="wifi-off" size={32} color="#DC2626" />
              <AppText variant="semiBold" style={styles.errorTitle}>
                Peta gagal dimuat
              </AppText>
              <AppText style={styles.errorDesc}>{mapError}</AppText>
              <Button
                title="Muat Ulang Peta"
                size="small"
                onPress={() => {
                  setMapError(null);
                  setMapLoading(true);
                  webViewRef.current?.reload();
                }}
              />
            </View>
          ) : (
            <WebView
              ref={webViewRef}
              source={{ html: htmlContent }}
              originWhitelist={['*']}
              javaScriptEnabled
              domStorageEnabled
              onMessage={handleWebViewMessage}
              onLoadEnd={() => setMapLoading(false)}
              onError={() => {
                setMapLoading(false);
                setMapError('Pastikan perangkat terhubung internet untuk memuat peta.');
              }}
              style={styles.webview}
            />
          )}

          {mapLoading && !mapError && (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="large" color={color.primary} />
              <AppText style={styles.loadingText}>Memuat peta...</AppText>
            </View>
          )}
        </View>

        <View style={styles.footer}>
          <View style={styles.coordBox}>
            <AppIcon name="place" size={18} color="#DC2626" />
            <View style={styles.coordTextWrap}>
              <AppText style={styles.coordLabel}>Koordinat Terpilih</AppText>
              <AppText variant="bold" style={styles.coordVal}>
                {draftLat.toFixed(6)}, {draftLng.toFixed(6)}
              </AppText>
            </View>
          </View>
          <Button title="Gunakan Titik Lokasi Ini" size="large" onPress={() => onConfirm(draftLat, draftLng)} />
        </View>
      </SafeAreaView>
    </Modal>
  );
};

export default MapLocationPickerModal;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: color.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 12,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleWrap: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 15,
    color: '#0F172A',
  },
  headerSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  searchBarRow: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingTop: 10,
    gap: 8,
  },
  searchInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 40,
  },
  searchInput: {
    flex: 1,
    fontSize: 12,
    color: '#0F172A',
    paddingVertical: 0,
  },
  searchBtn: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: color.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: color.white,
  },
  quickActionRow: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 8,
  },
  quickChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  quickChipText: {
    fontSize: 11,
    color: color.primary,
  },
  mapWrap: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#E2E8F0',
  },
  webview: {
    flex: 1,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(248, 250, 252, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 12,
    color: '#475569',
  },
  errorState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 8,
  },
  errorTitle: {
    fontSize: 15,
    color: '#0F172A',
  },
  errorDesc: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 4,
  },
  footer: {
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    backgroundColor: color.white,
    gap: 10,
  },
  coordBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  coordTextWrap: {
    flex: 1,
  },
  coordLabel: {
    fontSize: 10,
    color: '#64748B',
  },
  coordVal: {
    fontSize: 13,
    color: '#0F172A',
  },
});
