import { useRouter } from 'expo-router';
import BookOpen from 'lucide-react-native/icons/book-open';
import { useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { Button } from '@/components/common/button';
import { EmptyState } from '@/components/common/empty-state';
import { Notice } from '@/components/common/notice';
import { Screen } from '@/components/common/screen';
import { TextField } from '@/components/common/text-field';
import { JournalCard } from '@/components/journal/journal-card';
import { MonthPicker } from '@/components/journal/month-picker';
import { useDebounced } from '@/hooks/use-debounced';
import { useJournal } from '@/hooks/use-journal';
import { monthEnd, toDay } from '@/utils/dates';
import { friendlyError } from '@/utils/friendly-error';

export default function JournalScreen() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [month, setMonth] = useState<Date | null>(null);
  const settled = useDebounced(search.trim());
  const journal = useJournal({ search: settled, from: month && toDay(month), to: month && toDay(monthEnd(month)) });
  const entries = journal.data?.pages.flat() ?? [];
  const isFiltered = settled !== '' || month !== null;

  return (
    <Screen title="Journal" subtitle="A private place to reflect.">
      <Button label="Write an entry" onPress={() => router.navigate('/journal/new')} />
      {entries.length > 0 || isFiltered || search ? (
        <>
          <TextField label="Search" placeholder="Words or mood" value={search} onChangeText={setSearch} autoCorrect={false} />
          <MonthPicker month={month} onChange={setMonth} />
        </>
      ) : null}
      {journal.isPending ? <ActivityIndicator /> : null}
      {entries.map((entry) => (
        <JournalCard key={entry.id} entry={entry} />
      ))}
      {journal.error ? <Notice tone="error" message={friendlyError(journal.error)} /> : null}
      {journal.error || journal.hasNextPage ? (
        <Button
          label={journal.error ? 'Try again' : 'Show earlier entries'}
          variant="secondary"
          loading={journal.isFetching}
          onPress={() => void (entries.length > 0 ? journal.fetchNextPage() : journal.refetch())}
        />
      ) : null}
      {journal.data && !journal.error && entries.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={isFiltered ? 'No entries here.' : 'Your first page is waiting.'}
          message={isFiltered ? 'Try another word or month.' : 'Reflections, gratitude and lessons learned will be kept here.'}
        />
      ) : null}
    </Screen>
  );
}
