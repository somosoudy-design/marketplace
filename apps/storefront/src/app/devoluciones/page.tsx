import { InformationPage, informationMetadata } from '@/components/information-page';
import { SupportIntro } from '@/components/support-intro';
export const metadata = informationMetadata('devoluciones');
export default function Page() { return <InformationPage slug="devoluciones" Intro={SupportIntro} />; }
