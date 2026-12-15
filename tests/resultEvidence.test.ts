import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { encodeProfile, feel, movesToward, recommend, type Profile } from "../engine/engine";
import type { Racket } from "../engine/types";
import { evidencedChange, evidencedNotes, evidencedScores, finderProfile } from "../app/src/lib/resultEvidence";
import { formatWeight, weightLabel } from "../app/src/lib/format";

const sample: Racket[] = JSON.parse(readFileSync("data/catalogue/rackets.sample.json", "utf8")).rackets;

function model(id: string): Racket {
  const racket = structuredClone(sample[0]);
  racket.id = id;
  racket.model = id;
  racket.specs.surface.value = "rough_sand";
  racket.specs.statedFeel.value = "medium";
  return racket;
}

describe("finder result evidence", () => {
  it("keeps an explicit negative spin answer in links without changing ranking", () => {
    const params = new URLSearchParams("path=upgrade&spin=false&level=intermediate");
    const profile = finderProfile(params);
    expect(new URLSearchParams(encodeProfile(profile)).get("spin")).toBe("false");
    expect(recommend(sample, profile)).toEqual(recommend(sample, { ...profile, spin: undefined }));
    params.delete("spin");
    expect(finderProfile(params).spin).toBeUndefined();
    params.set("spin", "true");
    expect(finderProfile(params).spin).toBe(true);
  });

  it("labels a single published limit without inventing the other", () => {
    expect(weightLabel(350, null)).toBe("Min weight");
    expect(weightLabel(null, 370)).toBe("Max weight");
    expect(weightLabel(350, 370)).toBe("Weight");
    expect(weightLabel(null, null)).toBe("Weight");
    expect(formatWeight(350, 370)).toBe("350–370g");
  });

  it("preserves the engine's change checks when both sides have evidence", () => {
    const a = model("candidate"), b = model("baseline");
    const changes: NonNullable<Profile["change"]> = ["more_power", "more_control", "lighter", "more_grip", "softer", "cheaper"];
    for (const change of changes) {
      expect(evidencedChange(change, a, feel(a), b, feel(b))).toBe(movesToward(change, a, feel(a), b, feel(b)));
    }
  });

  it("leaves unsupported comparisons undecided whichever side is missing", () => {
    const a = model("candidate"), b = model("baseline");
    a.specs.weightMax.value = null;
    a.specs.surface.value = null;
    a.specs.shape.value = null;
    a.specs.statedFeel.value = a.specs.core.value = null;
    const changes: NonNullable<Profile["change"]> = ["more_power", "more_control", "lighter", "more_grip", "softer"];
    for (const change of changes) {
      expect(evidencedChange(change, a, feel(a), b, feel(b))).toBeNull();
      expect(evidencedChange(change, b, feel(b), a, feel(a))).toBeNull();
    }
  });

  it("does not claim a rougher face when the liked model's surface is missing", () => {
    const liked = model("original"), replacement = model("alternative");
    liked.specs.surface.value = null;
    const profile: Profile = { path: "like", likedId: liked.id, change: ["more_grip"] };
    const { picks: [pick], target } = recommend([liked, replacement], profile);
    expect(evidencedScores(liked, target)).not.toHaveProperty("grip");
    expect(evidencedScores(liked, target)).toHaveProperty("control", target.control);
    expect(pick.reasons.join(" ")).toContain("Rougher face");
    const originalReasons = [...pick.reasons];
    expect(evidencedNotes(pick, liked).reasons.join(" ")).not.toMatch(/rougher|spin grip/i);
    expect(pick.reasons).toEqual(originalReasons);
  });

  it("keeps a missing-surface caveat instead of labelling the face smooth", () => {
    const candidate = model("candidate");
    candidate.specs.surface.value = null;
    const [pick] = recommend([candidate], { path: "upgrade", spin: true }).picks;
    expect(pick.tradeoffs.join(" ")).toContain("Smoother face");
    const notes = evidencedNotes(pick);
    expect(notes.tradeoffs.join(" ")).not.toMatch(/Smoother face/);
    expect(notes.tradeoffs.join(" ")).toMatch(/not published.*surface/i);
  });
});
