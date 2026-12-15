import { InformationPage, information } from '@/components/information-page';
import { SupportIntro } from '@/components/support-intro';
const page = information('contacto');
export const metadata = { title: page.title, description: page.lead, alternates: { canonical: '/contacto' } };
export default function Page() { return <InformationPage slug="contacto" Intro={SupportIntro} />; }
