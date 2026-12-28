import { useState } from 'react';

import { AppText } from '@/components/common/app-text';
import { Button } from '@/components/common/button';
import { Notice } from '@/components/common/notice';
import { friendlyError } from '@/utils/friendly-error';

interface ConfirmDeleteProps {
  /** What is deleted, such as "entry". */
  thing: string;
  onDelete: () => void;
  loading: boolean;
  error: unknown;
}

/** A delete button that asks once more before doing anything. */
export function ConfirmDelete({ thing, onDelete, loading, error }: ConfirmDeleteProps) {
  const [confirming, setConfirming] = useState(false);
  if (!confirming) return <Button label="Delete" variant="danger" onPress={() => setConfirming(true)} />;
  return (
    <>
      {error ? <Notice tone="error" message={friendlyError(error)} /> : null}
      <AppText color="textMuted">{`This permanently deletes the ${thing} and cannot be undone.`}</AppText>
      <Button label={`Delete this ${thing}`} variant="danger" loading={loading} onPress={onDelete} />
      <Button label="Keep it" variant="secondary" disabled={loading} onPress={() => setConfirming(false)} />
    </>
  );
}
