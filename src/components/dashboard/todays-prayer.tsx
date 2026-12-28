import { useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { Button } from '@/components/common/button';
import { Card } from '@/components/common/card';
import { Notice } from '@/components/common/notice';
import { PrayerRequestCard } from '@/components/prayers/prayer-request-card';
import { spacing } from '@/constants/spacing';
import { usePrayerRequests } from '@/hooks/use-prayer-requests';
import { friendlyError } from '@/utils/friendly-error';
import { pickTodaysPrayer } from '@/utils/prayers';

export function TodaysPrayer() {
  const router = useRouter();
  const { data, error } = usePrayerRequests();
  if (error) return <Notice tone="error" message={friendlyError(error)} />;
  if (!data) return null;
  const request = pickTodaysPrayer(data);
  if (request) return <PrayerRequestCard request={request} />;
  return (
    <Card style={styles.empty}>
      <AppText variant="heading">Nothing here yet.</AppText>
      <AppText color="textMuted">{"What's on your heart?"}</AppText>
      <Button label="Add a prayer" variant="secondary" onPress={() => router.navigate('/prayers/new')} />
    </Card>
  );
}

const styles = StyleSheet.create({ empty: { gap: spacing.md } });
