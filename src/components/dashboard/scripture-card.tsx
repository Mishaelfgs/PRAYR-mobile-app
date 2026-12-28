import { StyleSheet } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { Card } from '@/components/common/card';
import { scriptureTranslation, type Scripture } from '@/constants/scriptures';
import { spacing } from '@/constants/spacing';

export function ScriptureCard({ scripture }: { scripture: Scripture }) {
  return (
    <Card style={styles.card}>
      <AppText variant="scripture">{scripture.text}</AppText>
      <AppText variant="caption" color="textMuted">
        {scripture.reference}, {scriptureTranslation}
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({ card: { gap: spacing.md } });
