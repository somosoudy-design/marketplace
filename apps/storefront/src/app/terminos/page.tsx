import { InformationPage, information } from '@/components/information-page';
const page = information('terminos');
export const metadata = { title: page.title, description: page.lead, alternates: { canonical: '/terminos' } };
export default function Page() { return <InformationPage slug="terminos" />; }
