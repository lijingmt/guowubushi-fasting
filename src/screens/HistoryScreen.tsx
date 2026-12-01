import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useApp } from '../context/AppContext';
import { Card } from '../components/Card';
import { isChineseLanguage, parseLocalDate } from '../utils/date';

const ZH_WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
const EN_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ES_WEEKDAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const HistoryScreen: React.FC = () => {
  const { checkInRecords, colors, t, language } = useApp();
  const isZh = isChineseLanguage(language);
  const isEs = language === 'es';

  const sortedRecords = [...checkInRecords].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  const formatDate = (dateStr: string) => {
    try {
      const d = parseLocalDate(dateStr);
      const month = d.getMonth() + 1;
      const day = d.getDate();
      const dow = d.getDay();
      if (isZh) {
        return `${month}月${day}日 ${ZH_WEEKDAYS[dow]}`;
      }
      if (isEs) {
        return `${day}/${month} · ${ES_WEEKDAYS[dow]}`;
      }
      return `${EN_MONTHS[d.getMonth()]} ${day} · ${EN_WEEKDAYS[dow]}`;
    } catch {
      return dateStr;
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <Text style={[styles.title, { color: colors.text }]}>{t.checkInHistory}</Text>

      {sortedRecords.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>{t.noCheckInRecords}</Text>
          <Text style={[styles.emptyHint, { color: colors.textLight }]}>{t.startFirstDay}</Text>
        </Card>
      ) : (
        sortedRecords.map((record) => (
          <Card key={record.id} style={styles.recordCard}>
            <View style={styles.recordHeader}>
              <Text style={[styles.recordDate, { color: colors.text }]}>
                {formatDate(record.date)}
              </Text>
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: record.completed ? colors.success : colors.divider },
                ]}
              >
                <Text style={[styles.statusText, { color: record.completed ? '#fff' : colors.textSecondary }]}>
                  {record.completed ? `✅ ${t.completed}` : `😔 ${t.notCompletedLabel}`}
                </Text>
              </View>
            </View>
            {record.notes && (
              <Text style={[styles.recordNotes, { color: colors.textSecondary }]}>
                {typeof record.notes === 'string' ? record.notes : JSON.stringify(record.notes)}
              </Text>
            )}
          </Card>
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F6F2E9',
  },
  content: {
    padding: 16,
    paddingTop: 16,
    paddingBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 8,
    marginBottom: 20,
  },
  emptyCard: {
    padding: 48,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 18,
    color: '#999',
    marginBottom: 8,
  },
  emptyHint: {
    fontSize: 14,
    color: '#ccc',
  },
  recordCard: {
    marginBottom: 12,
  },
  recordHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  recordDate: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusCompleted: {
    backgroundColor: '#E8F5E9',
  },
  statusFailed: {
    backgroundColor: '#FFEBEE',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  recordNotes: {
    fontSize: 14,
    color: '#666',
  },
});
