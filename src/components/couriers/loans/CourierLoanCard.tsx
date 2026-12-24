import { loanDelete } from '@/api/loan';
import { color } from '@/assets/color';
import { AppText } from '@/components/AppText';
import AppIcon from '@/components/Icon';
import { loanStatusMap } from '@/constants/loanStatus';
import { useModal } from '@/hooks/useModal';
import { formatCurrency } from '@/lib/formatter';
import { Loan } from '@/model/loan';
import { RouteParamList } from '@/types/navigation';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

interface Props {
  loan: Loan;
  loading?: boolean;
  isDisabled: boolean;
  onRefresh?: () => void;
}

const CourierLoanCard = ({ loan, onRefresh, isDisabled = false }: Props) => {
  const navigation = useNavigation<NativeStackNavigationProp<RouteParamList>>();
  const modal = useModal();

  const handleDelete = () => {
    modal.confirm.show('Hapus Pengajuan', 'Apakah Anda yakin ingin menghapus pengajuan pinjaman ini?', () => {
      loanDelete(loan.id, modal, () => {
        onRefresh?.();
      });
    });
  };

  const status = loanStatusMap[loan.submission_status] || { label: loan.submission_status, color: color.neutral, bg: '#F3F4F6' };

  const dateObj = new Date(loan.createdAt);
  const formattedDate = !isNaN(dateObj.getTime())
    ? `${dateObj.getDate()} ${
        ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][dateObj.getMonth()]
      } ${dateObj.getFullYear()}`
    : loan.createdAt;

  return (
    <TouchableOpacity onPress={() => navigation.navigate('CourierCollectionDetail', { loanId: loan.id })} disabled={isDisabled} style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.customerInfo}>
          <AppIcon name="person" size={16} color={color.primary} />
          <AppText variant="bold" style={styles.customerName} numberOfLines={1}>
            {loan.customer?.full_name || 'Nasabah'}
          </AppText>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
          <AppText style={[styles.statusLabel, { color: status.color }]}>{status.label}</AppText>
        </View>
      </View>

      <View style={styles.metaRow}>
        <AppText style={styles.metaLabel}>No. Anggota:</AppText>
        <AppText style={styles.metaValue}>{loan.customer?.member_number || '-'}</AppText>
      </View>

      <View style={styles.divider} />

      <View style={styles.detailsRow}>
        <View style={[styles.detailCol, styles.detailColLeft]}>
          <AppText style={styles.detailLabel}>Jumlah Pinjaman</AppText>
          <AppText variant="semiBold" style={styles.amountText} numberOfLines={1} adjustsFontSizeToFit>
            Rp {formatCurrency(loan.amount)}
          </AppText>
        </View>

        <View style={[styles.detailCol, styles.detailColRight]}>
          <AppText style={[styles.detailLabel, styles.textRight]}>Tenor</AppText>
          <AppText variant="medium" style={[styles.detailValue, styles.textRight]} numberOfLines={1}>
            {loan.tenor?.name ? loan.tenor.name.split(' (')[0] : '-'}
          </AppText>
          {loan.tenor?.duration_month ? (
            <AppText style={[styles.tenorSubText, styles.textRight]} numberOfLines={1}>
              Bunga Menurun {Number(loan.tenor.interest_rate || 0)}%
            </AppText>
          ) : null}
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.cardFooter}>
        <View style={styles.dateWrap}>
          <AppIcon name="calendar-today" size={12} color={color.neutral} />
          <AppText style={styles.dateText}>Diajukan: {formattedDate}</AppText>
        </View>

        <AppText style={styles.seqText}>Pengajuan ke-{loan.loan_sequence_number}</AppText>
      </View>

      {loan.submission_status === 'survey' && (
        <>
          <View style={styles.divider} />
          <View style={[styles.surveyStatusBanner, loan.survey_data ? styles.surveyBannerDone : styles.surveyBannerPending]}>
            <AppIcon name={loan.survey_data ? 'check-circle' : 'home-work'} size={15} color={loan.survey_data ? '#059669' : '#0E7490'} />
            <AppText style={[styles.surveyStatusText, loan.survey_data ? { color: '#059669' } : { color: '#0E7490' }]}>
              {loan.survey_data ? 'Laporan survei terkirim · Menunggu verifikasi Owner' : 'Perlu survei rumah nasabah'}
            </AppText>
          </View>
          <TouchableOpacity
            style={[styles.actionBtn, styles.surveyBtn, styles.surveyBtnFull]}
            onPress={() => navigation.navigate('LoanSurvey', { loan })}
            activeOpacity={0.7}>
            <AppIcon name="assignment" size={15} color="#0E7490" />
            <AppText style={styles.surveyBtnText}>{loan.survey_data ? 'Perbarui / Detail Survei' : 'Input Survei Rumah'}</AppText>
          </TouchableOpacity>
        </>
      )}

      {loan.submission_status === 'pending' && (
        <>
          <View style={styles.divider} />
          <View style={styles.actionRow}>
            <TouchableOpacity style={[styles.actionBtn, styles.deleteBtn]} onPress={handleDelete} activeOpacity={0.7}>
              <AppIcon name="delete" size={14} color="#EF4444" />
              <AppText style={styles.deleteBtnText}>Hapus</AppText>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionBtn, styles.editBtn]}
              onPress={() => navigation.navigate('CourierLoanEdit', { loan })}
              activeOpacity={0.7}>
              <AppIcon name="create" size={14} color={color.primary} />
              <AppText style={styles.editBtnText}>Edit</AppText>
            </TouchableOpacity>
          </View>
        </>
      )}
    </TouchableOpacity>
  );
};

export default CourierLoanCard;

const styles = StyleSheet.create({
  card: {
    backgroundColor: color.white,
    borderRadius: 14,
    borderWidth: 0.5,
    borderColor: color.border,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  customerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    marginRight: 10,
  },
  customerName: {
    fontSize: 14,
    color: color.black,
    flexShrink: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    flexShrink: 0,
  },
  statusLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 10,
  },
  metaLabel: {
    fontSize: 11,
    color: color.neutral,
  },
  metaValue: {
    fontSize: 11,
    color: color.black,
    fontWeight: '500',
  },
  divider: {
    height: 0.5,
    backgroundColor: '#E5E7EB',
    marginVertical: 8,
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 4,
  },
  detailCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  detailColLeft: {
    alignItems: 'flex-start',
  },
  detailColRight: {
    alignItems: 'flex-end',
  },
  textRight: {
    textAlign: 'right',
  },
  detailLabel: {
    fontSize: 10,
    color: color.neutral,
  },
  amountText: {
    fontSize: 15,
    color: color.primary,
  },
  detailValue: {
    fontSize: 13,
    color: color.black,
  },
  tenorSubText: {
    fontSize: 10,
    color: '#0E7490',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  dateWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateText: {
    fontSize: 10,
    color: color.neutral,
  },
  seqText: {
    fontSize: 10,
    color: color.neutral,
    fontStyle: 'italic',
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginVertical: 4,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 0.5,
  },
  editBtn: {
    borderColor: color.primary,
    backgroundColor: color.primary + '10',
  },
  editBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: color.primary,
  },
  deleteBtn: {
    borderColor: '#EF4444',
    backgroundColor: '#EF444410',
  },
  deleteBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#EF4444',
  },
  surveyStatusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    marginBottom: 8,
  },
  surveyBannerPending: {
    backgroundColor: '#F0F9FF',
  },
  surveyBannerDone: {
    backgroundColor: '#ECFDF5',
  },
  surveyStatusText: {
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  surveyBtn: {
    borderColor: '#0891B2',
    backgroundColor: '#ECFEFF',
  },
  surveyBtnFull: {
    justifyContent: 'center',
    minHeight: 40,
    paddingVertical: 8,
    width: '100%',
  },
  surveyBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0E7490',
  },
});
