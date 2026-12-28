import { useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/common/app-text';
import { Button } from '@/components/common/button';
import { Notice } from '@/components/common/notice';
import { TextField } from '@/components/common/text-field';
import { minTouch, radius, spacing } from '@/constants/spacing';
import { useTimezones } from '@/hooks/use-reminders';
import { useTheme } from '@/hooks/use-theme';
import { friendlyError } from '@/utils/friendly-error';

const readable = (zone: string) => zone.replaceAll('_', ' ');

interface TimezonePickerProps {
  value: string;
  onChange: (timezone: string) => void;
}

export function TimezonePicker({ value, onChange }: TimezonePickerProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const timezones = useTimezones(open);

  const query = search.trim().toLowerCase();
  const matches = (timezones.data ?? []).filter((zone) => readable(zone).toLowerCase().includes(query));
  const close = () => {
    setOpen(false);
    setSearch('');
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Timezone, ${readable(value)}. Change`}
        onPress={() => setOpen(true)}
        style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <AppText style={styles.grow}>{readable(value)}</AppText>
        <AppText variant="label" color="accent">
          Change
        </AppText>
      </Pressable>
      <Modal visible={open} animationType="slide" onRequestClose={close}>
        <View style={[styles.sheet, { backgroundColor: colors.background, paddingTop: insets.top + spacing.lg }]}>
          <TextField label="Find your timezone" placeholder="City or region" value={search} onChangeText={setSearch} autoCorrect={false} />
          {timezones.isPending ? <ActivityIndicator color={colors.accent} /> : null}
          {timezones.error ? <Notice tone="error" message={friendlyError(timezones.error)} /> : null}
          <FlatList
            data={matches}
            keyExtractor={(zone) => zone}
            keyboardShouldPersistTaps="handled"
            style={styles.grow}
            ListEmptyComponent={timezones.data ? <AppText color="textMuted">No match. Try a nearby city.</AppText> : undefined}
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: item === value }}
                onPress={() => {
                  onChange(item);
                  close();
                }}
                style={styles.option}>
                <AppText color={item === value ? 'accent' : 'text'}>{readable(item)}</AppText>
              </Pressable>
            )}
          />
          <View style={{ paddingBottom: insets.bottom + spacing.md }}>
            <Button label="Cancel" variant="secondary" onPress={close} />
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 54,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
  },
  grow: { flex: 1 },
  sheet: { flex: 1, paddingHorizontal: spacing.xl, gap: spacing.lg },
  option: { minHeight: minTouch, justifyContent: 'center' },
});
