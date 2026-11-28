import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { buildDefaultAnalyses } from '../data/mockAnalyses';
import { AnalysisContext } from './useAnalysis';

export function AnalysisProvider({ children }) {
  const [analyses, setAnalyses] = useState(buildDefaultAnalyses);
  const [activeAnalysisId, setActiveAnalysisId] = useState('ana_uci_01');
  const [uploadInputType, setUploadInputType] = useState('raw');
  const [selectedCustomerId, setSelectedCustomerId] = useState('12346');
  const [toastMessage, setToastMessage] = useState('');
  const toastTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message) => {
    setToastMessage(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage('');
      toastTimerRef.current = null;
    }, 3600);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToastMessage('');
  }, []);

  const activeAnalysis = useMemo(
    () => analyses.find((item) => item.id === activeAnalysisId) || analyses[0] || null,
    [analyses, activeAnalysisId]
  );

  const selectAnalysis = useCallback(
    (analysisId) => {
      setActiveAnalysisId(analysisId);
      const target = analyses.find((item) => item.id === analysisId);
      setSelectedCustomerId(target?.customers?.[0]?.id ?? null);
    },
    [analyses]
  );

  const addAnalysis = useCallback((analysisRecord) => {
    setAnalyses((prev) => [analysisRecord, ...prev]);
    setActiveAnalysisId(analysisRecord.id);
    setSelectedCustomerId(analysisRecord.customers?.[0]?.id ?? null);
  }, []);

  const updateAnalysis = useCallback((analysisId, updater) => {
    setAnalyses((prev) =>
      prev.map((item) => {
        if (item.id !== analysisId) return item;
        return typeof updater === 'function' ? updater(item) : { ...item, ...updater };
      })
    );
  }, []);

  const removeAnalysis = useCallback(
    (analysisId) => {
      const next = analyses.filter((item) => item.id !== analysisId);
      setAnalyses(next);
      if (activeAnalysisId === analysisId) {
        const fallback = next[0] || null;
        setActiveAnalysisId(fallback?.id ?? null);
        setSelectedCustomerId(fallback?.customers?.[0]?.id ?? null);
      }
    },
    [analyses, activeAnalysisId]
  );

  const value = useMemo(
    () => ({
      analyses,
      activeAnalysisId,
      activeAnalysis,
      uploadInputType,
      setUploadInputType,
      selectedCustomerId,
      setSelectedCustomerId,
      toastMessage,
      showToast,
      dismissToast,
      selectAnalysis,
      addAnalysis,
      updateAnalysis,
      removeAnalysis,
    }),
    [
      analyses,
      activeAnalysisId,
      activeAnalysis,
      uploadInputType,
      selectedCustomerId,
      toastMessage,
      showToast,
      dismissToast,
      selectAnalysis,
      addAnalysis,
      updateAnalysis,
      removeAnalysis,
    ]
  );

  return (
    <AnalysisContext.Provider value={value}>
      {children}
    </AnalysisContext.Provider>
  );
}
