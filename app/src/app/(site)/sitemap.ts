import type { MetadataRoute } from "next";
import { getCatalogue } from "@/lib/catalogue";
import { getBalls } from "@/lib/balls";
import { getBrandPages, getComparePairs, getGuidePages, getUpgradePairs } from "@/lib/seo";
import { absUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const cat = getCatalogue();
  const balls = getBalls();
  const lastModified = new Date(`${cat.generatedAt.slice(0, 10)}T00:00:00Z`);
  const entry = (path: string, priority: number, changeFrequency: "daily" | "weekly" | "monthly"): MetadataRoute.Sitemap[number] => ({
    url: absUrl(path),
    lastModified,
    changeFrequency,
    priority,
  });
  return [
    entry("/", 1, "weekly"),
    entry("/best", 0.9, "weekly"),
    ...getGuidePages().map((p) => entry(p.path, 0.8, "weekly")),
    entry("/brands", 0.8, "weekly"),
    ...getBrandPages().map((p) => entry(p.path, 0.7, "weekly")),
    entry("/rackets", 0.8, "weekly"),
    ...getComparePairs().map((p) => entry(`/compare/${p.slug}`, 0.5, "weekly")),
    entry("/upgrade", 0.8, "weekly"),
    ...getUpgradePairs().map((p) => entry(`/upgrade/${p.slug}`, 0.4, "weekly")),
    entry("/balls", 0.8, "weekly"),
    ...balls.guides.map((g) => entry(g.path, 0.7, "weekly")),
    ...balls.balls.map((b) => entry(`/balls/${b.id}`, 0.6, "weekly")),
    entry("/find/first", 0.7, "monthly"),
    entry("/find/upgrade", 0.7, "monthly"),
    entry("/find/like", 0.7, "monthly"),
    entry("/how-we-rank", 0.5, "monthly"),
    entry("/about", 0.4, "monthly"),
    entry("/disclosure", 0.3, "monthly"),
    entry("/affiliate-disclosure", 0.3, "monthly"),
    entry("/privacy", 0.3, "monthly"),
    entry("/contact", 0.3, "monthly"),
    entry("/image-credits", 0.2, "monthly"),
    ...cat.rackets.map((r) => entry(`/rackets/${r.id}`, 0.6, "weekly")),
  ];
}
