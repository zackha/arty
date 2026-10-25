// User-Agent Client Hints (Chromium only, not yet in TypeScript's "dom" lib): just what presence.client.ts reads,
// the system's name and version. Optional on Navigator because Safari and Firefox don't have it.
interface NavigatorUAData {
  readonly platform: string;
  getHighEntropyValues(hints: "platformVersion"[]): Promise<{ platform?: string; platformVersion?: string }>;
}

interface Navigator {
  readonly userAgentData?: NavigatorUAData;
}
