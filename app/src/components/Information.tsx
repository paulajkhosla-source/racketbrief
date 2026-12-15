import type { ReactNode } from "react";
import { ArrowUpRight, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { GuideBand } from "./GuideBand";
import { GuideIllustration } from "./GuideIllustration";
import styles from "./Information.module.css";

export function Information({ title, name, path, icon, lead, children }: {
  title: ReactNode;
  name: string;
  path: string;
  icon: LucideIcon;
  lead?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={styles.page}>
      <GuideBand title={title} art={<GuideIllustration icon={icon} />}
        crumbs={[{ name: "Home", path: "/" }, { name, path }]}>
        {lead}
      </GuideBand>
      <div className={styles.wrap}>{children}</div>
    </div>
  );
}

export function Topic({ title, icon: Icon, children }: {
  title: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <section className={styles.topic}>
      <h2><Icon size={25} aria-hidden />{title}</h2>
      {children}
    </section>
  );
}

export function More({ title, children, id }: { title: string; children: ReactNode; id?: string }) {
  return (
    <details id={id} className={`rb-details rb-details-block ${styles.more}`}>
      <summary>{title}</summary>
      <div>{children}</div>
    </details>
  );
}

export function NextLinks({ links }: { links: [string, string][] }) {
  return (
    <nav aria-label="Related pages" className={styles.links}>
      {links.map(([url, label]) => (
        <Link key={url} href={url} prefetch={false}>{label}<ArrowUpRight aria-hidden size={16} /></Link>
      ))}
    </nav>
  );
}
