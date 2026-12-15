import { InformationPage, information } from '@/components/information-page';
import { SupportIntro } from '@/components/support-intro';
const page = information('devoluciones');
export const metadata = { title: page.title, description: page.lead, alternates: { canonical: '/devoluciones' } };
export default function Page() { return <InformationPage slug="devoluciones" Intro={SupportIntro} />; }
