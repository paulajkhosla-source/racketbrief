import type { ReactNode } from "react";
import styles from "./FooterLayout.module.css";

type Props = {
  identity: ReactNode;
  partnership?: ReactNode;
  sources: ReactNode;
  run: ReactNode;
  exclusions: ReactNode;
  privacy: ReactNode;
  children: ReactNode;
};

export function FooterLayout({ identity, partnership, sources, run, exclusions, privacy, children }: Props) {
  return (
    <footer className={`no-print ${styles.footer}`}>
      <div className={styles.wrap}>
        <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-12">
          <div className="space-y-4 sm:col-span-2 lg:col-span-6">
            {identity}
            {partnership}
            {run}
            <p className="max-w-[65ch] text-sm leading-relaxed text-[var(--ink-muted)]">
              {exclusions}
            </p>
            <details className="rb-details max-w-md space-y-3 text-sm text-[var(--ink-muted)]">
              <summary className="cursor-pointer py-2 font-semibold text-white">Data and privacy</summary>
              {sources}
              <p>{privacy}</p>
            </details>
          </div>
          {children}
        </div>
      </div>
    </footer>
  );
}
