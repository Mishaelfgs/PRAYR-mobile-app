import { useEffect, useState } from 'react';
import { BackHandler, StyleSheet } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { FirstPrayerStep } from '@/components/onboarding/first-prayer-step';
import { PreferencesStep } from '@/components/onboarding/preferences-step';
import { RemindersStep } from '@/components/onboarding/reminders-step';
import { StartStep } from '@/components/onboarding/start-step';
import { StepProgress } from '@/components/onboarding/step-progress';
import { WelcomeStep } from '@/components/onboarding/welcome-step';
import { useProfile, useUpdateProfile } from '@/hooks/use-profile';
import type { ProfileUpdate } from '@/types/database';

const steps = [WelcomeStep, PreferencesStep, RemindersStep, FirstPrayerStep, StartStep];

/** One screen for all five steps, because the saved step decides where someone resumes. */
export default function OnboardingScreen() {
  const { data: profile } = useProfile();
  const { mutateAsync: update } = useUpdateProfile();
  const [step, setStep] = useState(profile?.onboarding_step ?? 0);

  // Android's back button goes back a step, and leaves the app only from the first.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step === 0) return false;
      setStep(step - 1);
      return true;
    });
    return () => subscription.remove();
  }, [step]);

  if (!profile) return null;

  const onNext = async (change: ProfileUpdate = {}) => {
    const next = Math.min(step + 1, steps.length - 1);
    // Going back and forward again must not lose progress already saved.
    await update({ ...change, onboarding_step: Math.max(next, profile.onboarding_step) });
    setStep(next);
  };

  const Step = steps[step];
  return (
    <Animated.View key={step} entering={FadeIn.duration(300)} style={styles.screen}>
      <Step
        profile={profile}
        onNext={onNext}
        header={<StepProgress step={step} total={steps.length} onBack={() => setStep(step - 1)} />}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1 } });
