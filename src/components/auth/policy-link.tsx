import * as WebBrowser from 'expo-web-browser';

import { Button } from '@/components/common/button';
import { policyUrl } from '@/constants/policy';

export function PolicyLink() {
  return (
    <Button
      label="Read the privacy policy"
      variant="text"
      onPress={() => void WebBrowser.openBrowserAsync(policyUrl).catch(() => undefined)}
    />
  );
}
