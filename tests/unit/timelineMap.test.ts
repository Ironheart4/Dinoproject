import { describe, expect, it } from "vitest";
import { getCoordinates } from "../../frontend/src/lib/timelineMap";

describe("timelineMap getCoordinates", () => {
  it("places South Africa in South Africa rather than the center of Africa", () => {
    const [lng, lat] = getCoordinates("South Africa", 0) as [number, number];
    expect(lng).toBeCloseTo(21);
    expect(lat).toBeCloseTo(-34);
  });

  it("preserves substring matching for location adjectives like South African", () => {
    const [lng, lat] = getCoordinates("South African", 0) as [number, number];
    expect(lng).toBeCloseTo(21);
    expect(lat).toBeCloseTo(-34);
  });

  it("prefers New Mexico over Mexico", () => {
    const [lng, lat] = getCoordinates("New Mexico", 0) as [number, number];
    expect(lng).toBeCloseTo(-110);
    expect(lat).toBeCloseTo(30);
  });

  it("still maps a broader region when no more specific region matches", () => {
    const [lng, lat] = getCoordinates("Africa", 0) as [number, number];
    expect(lng).toBeCloseTo(16);
    expect(lat).toBeCloseTo(1);
  });

  it("applies the deterministic seed offset", () => {
    const [lng, lat] = getCoordinates("South Africa", 1) as [number, number];
    expect(lng).toBeCloseTo(26.6);
    expect(lat).toBeCloseTo(-33.2);
  });

  it("returns null for missing or unknown locations", () => {
    expect(getCoordinates(null)).toBeNull();
    expect(getCoordinates("")).toBeNull();
    expect(getCoordinates("Unknown Land")).toBeNull();
  });
});
