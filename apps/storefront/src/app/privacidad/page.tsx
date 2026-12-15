import { InformationPage, information } from '@/components/information-page';
const page = information('privacidad');
export const metadata = { title: page.title, description: page.lead, alternates: { canonical: '/privacidad' } };
export default function Page() { return <InformationPage slug="privacidad" />; }
