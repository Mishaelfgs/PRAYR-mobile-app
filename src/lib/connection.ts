import { focusManager, onlineManager } from '@tanstack/react-query';
import { addNetworkStateListener, getNetworkStateAsync, type NetworkState } from 'expo-network';
import { AppState, Platform } from 'react-native';

const isOnline = ({ isConnected, isInternetReachable }: NetworkState) =>
  isConnected !== false && isInternetReachable !== false;

/** Refreshes what is on screen when the app or the connection comes back. Browsers do this already. */
export function watchConnection(): () => void {
  if (Platform.OS === 'web') return () => undefined;
  const app = AppState.addEventListener('change', (state) => focusManager.setFocused(state === 'active'));
  const network = addNetworkStateListener((state) => onlineManager.setOnline(isOnline(state)));
  getNetworkStateAsync().then((state) => onlineManager.setOnline(isOnline(state)), () => undefined);
  return () => {
    app.remove();
    network.remove();
  };
}
