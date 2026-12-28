import type { StepProps } from '@/components/onboarding/types';
import { RemindersForm } from '@/components/reminders/reminders-form';

export function RemindersStep({ profile, header, onNext }: StepProps) {
  return (
    <RemindersForm
      profile={profile}
      header={header}
      title="A gentle nudge"
      subtitle="Choose when you'd like to be reminded to pray."
      saveLabel="Continue"
      onSaved={(timezone) => onNext({ timezone })}
    />
  );
}
