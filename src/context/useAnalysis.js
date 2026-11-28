import { createContext, useContext } from 'react';

export const AnalysisContext = createContext(null);

export function useAnalysis() {
  const ctx = useContext(AnalysisContext);
  if (!ctx) {
    throw new Error('useAnalysis harus dipanggil di dalam <AnalysisProvider>.');
  }
  return ctx;
}
