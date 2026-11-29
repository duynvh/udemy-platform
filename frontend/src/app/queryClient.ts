import { QueryClient } from "@tanstack/react-query";

/**
 * Server-state cache for the whole app. One retry hides a short network blip without hiding a real
 * outage; mutations never retry, so a payment or an enrollment is not sent twice.
 * Example: `<QueryClientProvider client={createQueryClient()}>`.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: 1 },
      mutations: { retry: 0 },
    },
  });
}
