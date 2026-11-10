import { localToday } from "@shared/utils/brief";
import { useQuery } from "@tanstack/react-query";

import { getBrief } from "./brief.api";
import { briefKeys } from "./brief.keys";

// Fresh for a minute, as on the web: coming back to the app after that asks again.
export function useBrief() {
  const today = localToday();
  return useQuery({ queryKey: briefKeys.day(today), queryFn: () => getBrief(today), staleTime: 60_000 });
}
