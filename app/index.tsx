import { Redirect } from 'expo-router';
import { useApp } from '../lib/store';

/** Entry point: send new users to onboarding, everyone else to the diary. */
export default function Index() {
  const { profile } = useApp();
  return <Redirect href={profile.onboarded ? '/(tabs)' : '/onboarding'} />;
}
