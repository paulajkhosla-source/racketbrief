import React from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import type { Path } from "@engine/engine";
import { finderProfile } from "@/lib/resultEvidence";
import { getSlimCatalogue } from "@/lib/catalogue";
import { quizCatalogue } from "@/lib/slim";
import { QuizFlow } from "@/components/QuizFlow";

const VALID_PATHS: Path[] = ["first", "upgrade", "like"];

const PATH_META: Record<Path, { title: string; description: string }> = {
  first: {
    title: "Buying my first racket",
    description: "Four quick, jargon-free questions to find a forgiving UK padel racket.",
  },
  upgrade: {
    title: "Ready to upgrade",
    description: "Match your court side, level, arm comfort and frustration to UK rackets.",
  },
  like: {
    title: "Like my racket",
    description: "Start from a racket you already love and tweak feel, weight or price.",
  },
};

export async function generateStaticParams() {
  return VALID_PATHS.map((path) => ({ path }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ path: string }>;
}): Promise<Metadata> {
  const { path } = await params;
  if (!VALID_PATHS.includes(path as Path)) return {};
  return pageMetadata({ ...PATH_META[path as Path], path: `/find/${path}` });
}

export default async function FindPathPage({
  params,
  searchParams,
}: {
  params: Promise<{ path: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { path } = await params;
  if (!VALID_PATHS.includes(path as Path)) {
    notFound();
  }

  const sp = await searchParams;
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    if (typeof v === "string") qs.set(k, v);
    else if (Array.isArray(v) && v[0]) qs.set(k, v[0]);
  }
  qs.set("path", path);

  const initialProfile = finderProfile(qs);
  // The decoder treats an omitted price as no cap. On a fresh quiz
  // no choice has been made yet, so leave all four answers unpressed.
  if (!qs.has("budgetMax") && !sp.path) delete initialProfile.budgetMax;
  const slim = getSlimCatalogue();

  return (
    <div className="court-mesh min-h-[calc(100dvh-4rem)]">
      <QuizFlow key={qs.toString()} {...quizCatalogue(initialProfile.path, slim.items)} initialProfile={initialProfile} />
    </div>
  );
}
