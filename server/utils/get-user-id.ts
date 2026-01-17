export const getUserId = (claims: unknown) =>
  (claims as { sub?: string; id?: string } | null)?.sub ??
  (claims as { id?: string } | null)?.id;
