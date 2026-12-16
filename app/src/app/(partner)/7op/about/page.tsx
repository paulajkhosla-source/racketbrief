import AboutPage from "../../../(site)/about/page";
import { AboutPartnerPanel } from "@/components/Partnership";

export { metadata } from "../../../(site)/about/page";

export default function PartnerAboutPage() {
  return <AboutPage partnership={<AboutPartnerPanel />} />;
}
