import React, { createElement, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useAppTheme, useThemeMode } from '../theme';
import { formatDateInput, formatExpenseDate } from '../utils/date';

type Props = {
  label: string;
  value: Date;
  onChange: (date: Date) => void;
  minimumDate?: Date;
  maximumDate?: Date;
  // How the value is shown on phones. Defaults to "24 Dec 2026".
  format?: (date: Date) => string;
};

// Date input that works on web (native <input type="date">), Android (dialog) and iOS (spinner sheet).
export default function DateField({ label, value, onChange, minimumDate, maximumDate, format = formatExpenseDate }: Props) {
  const theme = useAppTheme();
  const { effectiveMode } = useThemeMode();
  const [open, setOpen] = useState(false);
  const [iosTemp, setIosTemp] = useState<Date>(value);

  const rowStyle = [styles.row, { borderColor: theme.border, backgroundColor: theme.surface }];

  if (Platform.OS === 'web') {
    return (
      <View style={rowStyle}>
        <MaterialCommunityIcons name="calendar-outline" size={16} color={theme.textMuted} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.label, { color: theme.textMuted }]}>{label}</Text>
          {createElement('input', {
            type: 'date',
            value: formatDateInput(value),
            min: minimumDate ? formatDateInput(minimumDate) : undefined,
            max: maximumDate ? formatDateInput(maximumDate) : undefined,
            'aria-label': label,
            onChange: (e: any) => {
              const [y, m, d] = String(e.target.value || '').split('-').map(Number);
              if (!y || !m || !d) return;
              const next = new Date(value);
              next.setFullYear(y, m - 1, d);
              onChange(next);
            },
            style: {
              width: '100%',
              border: 'none',
              outline: 'none',
              background: 'transparent',
              padding: 0,
              margin: 0,
              marginTop: 1,
              fontSize: 14,
              fontFamily: 'Inter_500Medium',
              fontWeight: 500,
              color: theme.text,
              colorScheme: effectiveMode,
              cursor: 'pointer',
            } as any,
          })}
        </View>
      </View>
    );
  }

  const openPicker = () => {
    setIosTemp(value);
    setOpen(true);
  };

  return (
    <>
      <Pressable onPress={openPicker} style={rowStyle}>
        <MaterialCommunityIcons name="calendar-outline" size={16} color={theme.textMuted} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.label, { color: theme.textMuted }]}>{label}</Text>
          <Text style={[styles.value, { color: theme.text }]}>{format(value)}</Text>
        </View>
        <MaterialCommunityIcons name="chevron-right" size={16} color={theme.textMuted} />
      </Pressable>

      {open && Platform.OS === 'android' && (
        <DateTimePicker
          value={value}
          mode="date"
          display="default"
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          onChange={(event: DateTimePickerEvent, selected?: Date) => {
            setOpen(false);
            if (event.type === 'set' && selected) onChange(selected);
          }}
        />
      )}

      {open && Platform.OS === 'ios' && (
        <Modal transparent animationType="slide" onRequestClose={() => setOpen(false)}>
          <Pressable style={styles.backdrop} onPress={() => setOpen(false)} />
          <View style={[styles.sheet, { backgroundColor: theme.card }]}>
            <View style={[styles.sheetHeader, { borderBottomColor: theme.border }]}>
              <Pressable onPress={() => setOpen(false)}>
                <Text style={[styles.cancel, { color: theme.textSec }]}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  onChange(iosTemp);
                  setOpen(false);
                }}
              >
                <Text style={[styles.done, { color: theme.primary }]}>Done</Text>
              </Pressable>
            </View>
            <DateTimePicker
              value={iosTemp}
              mode="date"
              display="spinner"
              minimumDate={minimumDate}
              maximumDate={maximumDate}
              onChange={(_event: DateTimePickerEvent, selected?: Date) => {
                if (selected) setIosTemp(selected);
              }}
              style={{ backgroundColor: theme.card }}
              textColor={theme.text}
            />
          </View>
        </Modal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 48,
  },
  label: { fontSize: 11, fontFamily: 'Inter_500Medium', letterSpacing: 0.2 },
  value: { fontSize: 14, fontFamily: 'Inter_500Medium', marginTop: 1 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: 32 },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  cancel: { fontSize: 16, fontFamily: 'Inter_500Medium' },
  done: { fontSize: 16, fontFamily: 'Inter_600SemiBold' },
});
