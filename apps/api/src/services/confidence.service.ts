import type { PlatformResult, ConfidenceLevel } from '@traceosint/types';

export function calculateAggregateConfidence(
  query: string,
  results: PlatformResult[],
): { level: ConfidenceLevel; signals: string[]; disclaimer: string } {
  const foundResults = results.filter((r) => r.status === 'found');
  const signals: string[] = [];

  if (foundResults.length === 0) {
    return {
      level: 'low',
      signals: [],
      disclaimer: 'Disclaimer: A discovered profile is a POSSIBLE MATCH. Matching usernames or public identifiers does not prove that profiles belong to the same person.',
    };
  }

  const matchingUsernames = foundResults.filter(
    (r) => r.username?.toLowerCase() === query.toLowerCase(),
  ).length;

  const displayNames = foundResults
    .map((r) => r.displayName?.toLowerCase().trim())
    .filter((n): n is string => Boolean(n));

  const uniqueDisplayNames = new Set(displayNames);
  const hasConsistentDisplayName = displayNames.length >= 2 && uniqueDisplayNames.size === 1;

  const locations = foundResults
    .map((r) => r.location?.toLowerCase().trim())
    .filter((l): l is string => Boolean(l));

  const uniqueLocations = new Set(locations);
  const hasConsistentLocation = locations.length >= 2 && uniqueLocations.size === 1;

  if (matchingUsernames >= 3) {
    signals.push(`Matching handle across ${matchingUsernames} independent platforms`);
  }
  if (hasConsistentDisplayName) {
    signals.push(`Consistent public display name across platforms`);
  }
  if (hasConsistentLocation) {
    signals.push(`Matching public location: ${Array.from(uniqueLocations)[0]}`);
  }

  let score = matchingUsernames * 10;
  if (hasConsistentDisplayName) score += 20;
  if (hasConsistentLocation) score += 20;

  let level: ConfidenceLevel = 'low';
  if (score >= 40) level = 'high';
  else if (score >= 20) level = 'medium';

  return {
    level,
    signals,
    disclaimer:
      'Disclaimer: A discovered profile is a POSSIBLE MATCH. Matching usernames or public identifiers does not confirm that profiles belong to the same person.',
  };
}

export function calculatePlatformConfidence(
  result: PlatformResult,
  query: string,
): PlatformResult {
  if (result.status !== 'found') return result;

  const signals = result.confidenceSignals ? [...result.confidenceSignals] : [];

  if (
    result.username?.toLowerCase() === query.toLowerCase() &&
    !signals.includes('Same username')
  ) {
    signals.push('Same username');
  }

  if (result.displayName && result.displayName.toLowerCase() !== result.username?.toLowerCase()) {
    if (!signals.some((s) => s.toLowerCase().includes('display name'))) {
      signals.push('Public display name available');
    }
  }

  let level: ConfidenceLevel = 'low';
  if (signals.length >= 3) level = 'medium';

  return {
    ...result,
    confidence: level,
    confidenceSignals: signals,
  };
}
