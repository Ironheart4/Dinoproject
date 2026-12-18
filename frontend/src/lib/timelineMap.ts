// timelineMap.ts — Approximate map coordinates inferred from a dinosaur's `livedIn` text.
// Matches the longest (most specific) location phrase so examples like "South Africa"
// do not fall through to the broader "Africa" region.

export const REGION_COORDINATES: Record<string, [number, number]> = {
  'north america': [-100, 45], 'usa': [-98, 39], 'united states': [-98, 39],
  'canada': [-106, 56], 'mexico': [-102, 23], 'montana': [-110, 47],
  'utah': [-111, 39], 'colorado': [-105, 39], 'wyoming': [-107, 43],
  'alberta': [-115, 53], 'new mexico': [-106, 34], 'texas': [-100, 31],
  'south america': [-60, -15], 'argentina': [-63, -38], 'brazil': [-51, -14],
  'chile': [-71, -35], 'patagonia': [-70, -45],
  'europe': [10, 50], 'england': [-1, 52], 'uk': [-2, 54],
  'germany': [10, 51], 'france': [2, 46], 'spain': [-4, 40],
  'portugal': [-8, 39], 'belgium': [4, 50], 'romania': [25, 46],
  'africa': [20, 5], 'egypt': [30, 26], 'morocco': [-5, 32],
  'tanzania': [35, -6], 'niger': [8, 17], 'madagascar': [47, -19],
  'south africa': [25, -30],
  'asia': [105, 35], 'china': [105, 35], 'mongolia': [105, 46],
  'gobi': [105, 43], 'japan': [138, 36], 'india': [78, 20],
  'thailand': [100, 15], 'kazakhstan': [67, 48],
  'australia': [133, -25], 'queensland': [145, -20],
  'antarctica': [0, -75],
}

const REGION_PATTERNS = Object.entries(REGION_COORDINATES)
  .map(([region, coords]) => ({ region, coords }))
  .sort((a, b) => b.region.length - a.region.length)

// Map inference helper: tries to map free-text `livedIn` values to approximate [lng, lat].
// Returns null for unknown locations. The `seed` adds small offsets to prevent marker overlap.
export function getCoordinates(livedIn: string | null, seed: number = 0): [number, number] | null {
  if (!livedIn) return null
  const lower = livedIn.toLowerCase()

  const match = REGION_PATTERNS.find(({ region }) => lower.includes(region))
  if (!match) return null

  // Slight offset based on seed to prevent stacking
  const offsetLng = ((seed * 7) % 10) * 0.8 - 4
  const offsetLat = ((seed * 11) % 10) * 0.8 - 4
  return [match.coords[0] + offsetLng, match.coords[1] + offsetLat]
}
