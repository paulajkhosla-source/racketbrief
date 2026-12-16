import HomePage from "../../(site)/page";
import { PartnershipBand } from "@/components/Partnership";

export { metadata } from "../../(site)/page";

export default function PartnerHomePage() {
  return <HomePage partnership={<PartnershipBand />} />;
}
