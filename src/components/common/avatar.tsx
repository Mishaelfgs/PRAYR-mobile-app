import User from 'lucide-react-native/icons/user';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { usePhoto } from '@/hooks/use-profile';
import { useTheme } from '@/hooks/use-theme';
import type { Profile } from '@/types/database';
import { initials } from '@/utils/initials';

const SIZE = 96;

/** The person's photo, or their initials while it loads, without a connection, or when there is none. */
export function Avatar({ profile }: { profile: Profile }) {
  const { colors } = useTheme();
  const { data: photo } = usePhoto(profile);
  const [broken, setBroken] = useState<string>();
  const letters = initials(profile.full_name);
  return (
    <View style={[styles.circle, { backgroundColor: colors.accentSoft }]}>
      {photo && photo !== broken ? (
        <Image
          source={{ uri: photo }}
          style={styles.photo}
          onError={() => setBroken(photo)}
          accessible
          accessibilityLabel="Your photo"
        />
      ) : letters ? (
        <AppText variant="title" color="accent" accessible={false}>
          {letters}
        </AppText>
      ) : (
        <User size={40} color={colors.accent} strokeWidth={1.6} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  photo: { width: SIZE, height: SIZE },
});
