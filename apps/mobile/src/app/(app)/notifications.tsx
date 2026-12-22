import { Redirect } from 'expo-router';

/** The notifications feed lives in the Pochta tab now; old links keep working. */
export default function Notifications() {
  return <Redirect href="/mail" />;
}
