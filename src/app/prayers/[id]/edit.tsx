import { PrayerForm } from '@/components/prayers/prayer-form';
import { PrayerLoader } from '@/components/prayers/prayer-loader';
import { useGoBack } from '@/hooks/use-go-back';
import { useUpdatePrayerRequest } from '@/hooks/use-prayer-requests';
import type { PrayerRequest } from '@/types/database';

export default function EditPrayerScreen() {
  return <PrayerLoader>{(request) => <EditPrayer request={request} />}</PrayerLoader>;
}

function EditPrayer({ request }: { request: PrayerRequest }) {
  const goBack = useGoBack();
  const update = useUpdatePrayerRequest(request.id);
  return (
    <PrayerForm
      title="Edit prayer"
      initial={request}
      saveLabel="Save changes"
      saving={update.isPending}
      error={update.error}
      onSave={(details) => update.mutate(details, { onSuccess: goBack })}
    />
  );
}
