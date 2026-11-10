// The brief is keyed by day, so a new day asks for a new one.
export const briefKeys = {
  all: ["brief"] as const,
  day: (today: string) => [...briefKeys.all, today] as const,
};
