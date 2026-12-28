import { ActivityIndicator, StyleSheet } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { Card } from '@/components/common/card';
import { Notice } from '@/components/common/notice';
import { spacing } from '@/constants/spacing';
import { useTestimony } from '@/hooks/use-prayer-requests';
import { useTheme } from '@/hooks/use-theme';
import { formatDate } from '@/utils/dates';
import { friendlyError } from '@/utils/friendly-error';

export function TestimonyCard({ requestId }: { requestId: string }) {
  const { colors } = useTheme();
  const { data, error, isPending } = useTestimony(requestId);
  if (error) return <Notice tone="error" message={friendlyError(error)} />;
  if (isPending) return <ActivityIndicator />;
  if (!data) return null;
  return (
    <Card style={[styles.card, { backgroundColor: colors.goldSoft, borderColor: colors.goldSoft }]}>
      <AppText variant="caption" color="gold">
        {`Answered ${formatDate(data.answered_at)}`}
      </AppText>
      {data.title ? <AppText variant="heading">{data.title}</AppText> : null}
      <AppText>{data.testimony || "Take a moment to remember what you're grateful for."}</AppText>
    </Card>
  );
}

const styles = StyleSheet.create({ card: { gap: spacing.sm } });
