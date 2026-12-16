import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/components/Information.module.css";
import { ArrowUpRight, Camera, Mail, MessageSquare, PencilLine } from "lucide-react";
import { Information, NextLinks, Topic } from "@/components/Information";
import { pageMetadata, PUBLIC_EMAIL, PUBLIC_MAILTO } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Contact",
  description:
    "Contact RacketBrief for general questions, catalogue corrections or photo takedown requests.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <Information title={<>Get in <strong>touch.</strong></>} name="Contact"
      path="/contact" icon={Mail} lead={
        <a href={PUBLIC_MAILTO} className={styles.cta}>{PUBLIC_EMAIL}<ArrowUpRight size={18} aria-hidden /></a>
      }>
      <div className={styles.grid}>
        <Topic title="General questions" icon={MessageSquare}>
          <p>Ask about the finder or check <Link href="/how-we-rank">how we rank</Link> rackets.</p>
        </Topic>
        <Topic title="Corrections" icon={PencilLine}>
          <p>Send the page link, the mistake and a public source we can check.</p>
        </Topic>
        <Topic title="Photo takedowns" icon={Camera}>
          <p>Send the page link and identify the photo. We remove images within 48 hours.</p>
        </Topic>
      </div>
      <NextLinks links={[[ "/image-credits", "Image credits" ], ["/privacy", "Privacy policy"]]} />
    </Information>
  );
}
