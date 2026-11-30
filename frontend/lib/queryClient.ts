import { QueryClient } from '@tanstack/react-query';
import { AuthenticationError } from '@/services/authApiService';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15 * 60 * 1000, // 15 minutes: data is completely fresh, instant cache hits
      gcTime: 60 * 60 * 1000,    // 60 minutes: keep data in cache
      refetchOnWindowFocus: false, // Don't refetch on window focus
      refetchOnMount: false,       // Do NOT re-fetch on component remount if cache exists
      refetchOnReconnect: true,   // Refetch if network recovers
      retry: (failureCount, error) => {
        if (error instanceof AuthenticationError || error instanceof Error && /Request failed \((?:401|403)\)/.test(error.message)) {
          return false;
        }
        return failureCount < 1;
      },
    },
    mutations: {
      retry: 1,
    },
  },
});
