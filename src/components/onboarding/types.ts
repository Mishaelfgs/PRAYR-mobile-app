import type { ReactNode } from 'react';

import type { Profile, ProfileUpdate } from '@/types/database';

export interface StepProps {
  profile: Profile;
  /** Back button and progress, shown above the step's title. */
  header: ReactNode;
  /** Saves progress, plus any profile changes, then moves on. Rejects if saving fails. */
  onNext: (change?: ProfileUpdate) => Promise<void>;
}
