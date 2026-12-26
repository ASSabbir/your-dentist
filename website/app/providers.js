'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { LangProvider } from '@/lib/i18n';
export default function Providers({ children }) {
  const [c] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 5000 } } }));
  return (
    <QueryClientProvider client={c}>
      <LangProvider>{children}</LangProvider>
    </QueryClientProvider>
  );
}
