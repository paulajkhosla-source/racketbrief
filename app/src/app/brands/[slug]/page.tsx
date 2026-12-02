import React from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getCatalogue } from "@/lib/catalogue";
import { getBrandPages } from "@/lib/seo";
import { pageMetadata } from "@/lib/site";
import { LandingView } from "@/components/LandingView";

export const dynamicParams = false;

export async function generateStaticParams() {
  return getBrandPages().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = getBrandPages().find((p) => p.slug === slug);
  if (!page) return { title: "Brand not found" };
  return pageMetadata({ title: page.metaTitle, description: page.description, path: page.path });
}

export default async function BrandPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = getBrandPages().find((p) => p.slug === slug);
  if (!page) notFound();
  return (
    <LandingView
      page={page}
      generatedAt={getCatalogue().generatedAt}
      crumbs={[
        { name: "Home", path: "/" },
        { name: "Brands", path: "/brands" },
        { name: page.navLabel, path: page.path },
      ]}
    />
  );
}
