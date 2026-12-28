import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { BackButton } from '@/components/common/back-button';
import { Button } from '@/components/common/button';
import { ConfirmDelete } from '@/components/common/confirm-delete';
import { Screen } from '@/components/common/screen';
import { JournalLoader } from '@/components/journal/journal-loader';
import { spacing } from '@/constants/spacing';
import { useGoBack } from '@/hooks/use-go-back';
import { useDeleteJournalEntry } from '@/hooks/use-journal';
import { usePrayerRequests } from '@/hooks/use-prayer-requests';
import type { JournalEntry } from '@/types/database';
import { formatDay } from '@/utils/dates';

export default function JournalEntryScreen() {
  return <JournalLoader>{(entry) => <Entry entry={entry} />}</JournalLoader>;
}

function Entry({ entry }: { entry: JournalEntry }) {
  const router = useRouter();
  const goBack = useGoBack();
  const remove = useDeleteJournalEntry();
  const { data: requests = [] } = usePrayerRequests();
  const linked = requests.find(({ id }) => id === entry.prayer_request_id);
  return (
    <Screen
      header={<BackButton />}
      title={entry.title}
      subtitle={[formatDay(entry.entry_date), entry.mood].filter(Boolean).join(' · ')}>
      {entry.content ? <AppText selectable>{entry.content}</AppText> : null}
      <View style={styles.actions}>
        {linked ? (
          <Button
            label={`About: ${linked.title}`}
            variant="secondary"
            onPress={() => router.navigate({ pathname: '/prayers/[id]', params: { id: linked.id } })}
          />
        ) : null}
        <Button
          label="Edit entry"
          variant="secondary"
          onPress={() => router.navigate({ pathname: '/journal/[id]/edit', params: { id: entry.id } })}
        />
        <ConfirmDelete
          thing="entry"
          loading={remove.isPending}
          error={remove.error}
          onDelete={() => remove.mutate(entry.id, { onSuccess: goBack })}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ actions: { gap: spacing.md, marginTop: spacing.sm } });
