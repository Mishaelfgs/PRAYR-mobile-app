import { JournalForm } from '@/components/journal/journal-form';
import { JournalLoader } from '@/components/journal/journal-loader';
import { useUpdateJournalEntry } from '@/hooks/use-journal';
import type { JournalEntry } from '@/types/database';

export default function EditJournalEntryScreen() {
  return <JournalLoader>{(entry) => <EditEntry entry={entry} />}</JournalLoader>;
}

function EditEntry({ entry }: { entry: JournalEntry }) {
  const update = useUpdateJournalEntry();
  return (
    <JournalForm
      title="Edit entry"
      initial={entry}
      saving={update.isPending}
      error={update.error}
      onSave={(details) => update.mutateAsync({ id: entry.id, ...details })}
    />
  );
}
