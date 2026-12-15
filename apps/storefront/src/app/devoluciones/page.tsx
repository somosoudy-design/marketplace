import { InformationPage, information } from '@/components/information-page';
const page = information('devoluciones');
export const metadata = { title: page.title, description: page.lead, alternates: { canonical: '/devoluciones' } };
export default function Page() { return <InformationPage slug="devoluciones" />; }
