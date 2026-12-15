import { expect, it } from "vitest";
import { AXES } from "../engine/engine";
import { supportedAxes, supportsAxis } from "../app/src/lib/supportedAxes";

it("does not display neutral scores for missing measurements", () => {
  expect(supportedAxes(AXES.map((axis) => ({ axis })), {})).toEqual([]);
  expect(supportsAxis("grip", { surface: { value: null } })).toBe(false);
  expect(supportsAxis("control", { balance: { value: "medium" } })).toBe(false);
  expect(supportsAxis("power", { face: { value: "carbon" } })).toBe(false);
});

it("keeps only the estimates supported by the supplied specs, in their original order", () => {
  const scores = [{ axis: "control" }, { axis: "grip" }, { axis: "power" }, { axis: "comfort" }] as const;
  expect(supportedAxes(scores, { shape: { value: "round" } })).toEqual([scores[0], scores[2]]);
  expect(supportsAxis("comfort", { statedFeel: { value: "soft" } })).toBe(true);
  expect(supportsAxis("manoeuvrability", { weightMin: { value: 350 } })).toBe(true);
});
