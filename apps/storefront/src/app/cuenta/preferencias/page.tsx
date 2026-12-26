import { privateScreen } from '@/lib/private-screen';
import { BuyerPreferences } from '@/components/buyer-preferences';

export const metadata = privateScreen('Preferencias y privacidad');

export default function Page() {
  return <BuyerPreferences />;
}
