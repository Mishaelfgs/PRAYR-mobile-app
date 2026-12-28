import { randomUUID } from 'expo-crypto';
import { useState } from 'react';

import { PrayerForm } from '@/components/prayers/prayer-form';
import { useGoBack } from '@/hooks/use-go-back';
import { useCreatePrayerRequest } from '@/hooks/use-prayer-requests';

export default function NewPrayerScreen() {
  const goBack = useGoBack();
  // Fixed for this visit, so pressing the button again after a failure cannot save twice.
  const [id] = useState(randomUUID);
  const create = useCreatePrayerRequest();
  return (
    <PrayerForm
      title="What's on your heart?"
      subtitle="It's private to your account."
      saveLabel="Save prayer"
      saving={create.isPending}
      error={create.error}
      onSave={(details) => create.mutate({ id, ...details }, { onSuccess: goBack })}
    />
  );
}
