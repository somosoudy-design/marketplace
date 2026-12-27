import { InformationPage, informationMetadata } from '@/components/information-page';
import { SupportIntro } from '@/components/support-intro';
export const metadata = informationMetadata('contacto');
export default function Page() { return <InformationPage slug="contacto" Intro={SupportIntro} />; }
