import { InformationPage, information } from '@/components/information-page';
const page = information('eliminar-cuenta');
export const metadata = { title: page.title, description: page.lead, alternates: { canonical: '/eliminar-cuenta' } };
export default function Page() { return <InformationPage slug="eliminar-cuenta" />; }
