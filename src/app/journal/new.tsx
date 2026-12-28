import { randomUUID } from 'expo-crypto';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { JournalForm } from '@/components/journal/journal-form';
import { useCreateJournalEntry } from '@/hooks/use-journal';

export default function NewJournalEntryScreen() {
  const { requestId } = useLocalSearchParams<{ requestId?: string }>();
  // Fixed for this visit, so pressing the button again after a failure cannot save twice.
  const [id] = useState(randomUUID);
  const create = useCreateJournalEntry();
  return (
    <JournalForm
      title="A new page"
      initial={{ prayer_request_id: requestId }}
      saving={create.isPending}
      error={create.error}
      onSave={(details) => create.mutateAsync({ id, ...details })}
    />
  );
}
