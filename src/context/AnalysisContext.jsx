import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { buildAnalysisRecord, toAnalysisSummary } from '../lib/adapters';
import { analysesApi } from '../lib/endpoints';
import { downloadBlob } from '../lib/format';
import { AnalysisContext } from './useAnalysis';
import { useAuth } from './useAuth';

const ACTIVE_ANALYSIS_KEY = 'orbit_active_analysis_id';

function readStoredActiveId() {
  try {
    return window.localStorage.getItem(ACTIVE_ANALYSIS_KEY);
  } catch {
    return null;
  }
}

function storeActiveId(id) {
  try {
    if (id) window.localStorage.setItem(ACTIVE_ANALYSIS_KEY, id);
    else window.localStorage.removeItem(ACTIVE_ANALYSIS_KEY);
  } catch {
    // Abaikan storage yang diblokir.
  }
}

const optional = (promise) =>
  promise.catch((err) => (err.status === 409 ? null : Promise.reject(err)));

async function fetchAnalysisParts(id) {
  const [overview, dashboard, eda] = await Promise.all([
    analysesApi.overview(id),
    analysesApi.dashboard(id),
    optional(analysesApi.eda(id)),
  ]);

  let segments = null;
  if (overview.model_status === undefined) {
    const probed = await optional(analysesApi.segments(id));
    if (probed?.status !== 'completed') {
      return { overview, dashboard, eda, segments: probed, mf: null, rules: null, evaluation: null };
    }
    segments = probed;
  } else if (overview.model_status !== 'completed') {
    return { overview, dashboard, eda, segments: null, mf: null, rules: null, evaluation: null };
  }

  const [segData, mf, rules, evaluation] = await Promise.all([
    segments ? Promise.resolve(segments) : analysesApi.segments(id),
    analysesApi.membershipFunctions(id),
    analysesApi.rules(id),
    analysesApi.evaluation(id),
  ]);
  return { overview, dashboard, eda, segments: segData, mf, rules, evaluation };
}

export function AnalysisProvider({ children }) {
  const { user, role, isAuthenticated, isChecking } = useAuth();
  const isAnalyst = isAuthenticated && !isChecking && role === 'analyst';
  const currentUserKey = isAnalyst ? `${user?.id ?? ''}:${user?.email ?? ''}` : '';

  const [state, setState] = useState({
    ownerKey: '',
    summaries: [],
    details: {},
    listStatus: 'idle',
    listError: '',
    listLoadedOnce: false,
    detailState: { id: null, status: 'idle', error: '' },
    runState: { id: null, error: '' },
  });
  const [activeAnalysisId, setActiveAnalysisId] = useState(readStoredActiveId);
  const [uploadInputType, setUploadInputType] = useState('raw');
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  const toastTimerRef = useRef(null);
  const listRequestRef = useRef(0);
  const detailRequestRef = useRef(0);
  const ownerKeyRef = useRef(currentUserKey);
  const activeAnalysisIdRef = useRef(activeAnalysisId);
  const runInFlightRef = useRef(false);

  useEffect(() => {
    ownerKeyRef.current = currentUserKey;
  }, [currentUserKey]);

  useEffect(() => {
    activeAnalysisIdRef.current = activeAnalysisId;
  }, [activeAnalysisId]);

  useEffect(() => () => window.clearTimeout(toastTimerRef.current), []);

  const showToast = useCallback((message) => {
    setToastMessage(message);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(''), 4200);
  }, []);

  const dismissToast = useCallback(() => {
    window.clearTimeout(toastTimerRef.current);
    setToastMessage('');
  }, []);

  const refreshAnalyses = useCallback(async () => {
    const owner = ownerKeyRef.current;
    if (!owner) return [];
    const reqId = ++listRequestRef.current;

    try {
      const items = (await analysesApi.list()).map(toAnalysisSummary);
      if (reqId !== listRequestRef.current || ownerKeyRef.current !== owner) return [];

      setState((prev) => {
        const sameOwner = prev.ownerKey === owner;
        return {
          ownerKey: owner,
          summaries: items,
          details: sameOwner ? prev.details : {},
          listStatus: 'ready',
          listError: '',
          listLoadedOnce: true,
          detailState: sameOwner ? prev.detailState : { id: null, status: 'idle', error: '' },
          runState: sameOwner ? prev.runState : { id: null, error: '' },
        };
      });

      setActiveAnalysisId((current) => {
        const next = items.some((a) => a.id === current) ? current : items[0]?.id ?? null;
        storeActiveId(next);
        return next;
      });
      return items;
    } catch (err) {
      if (reqId === listRequestRef.current && ownerKeyRef.current === owner) {
        setState((prev) => ({
          ...prev,
          ownerKey: owner,
          summaries: prev.ownerKey === owner ? prev.summaries : [],
          details: prev.ownerKey === owner ? prev.details : {},
          listStatus: 'error',
          listError: err.message || 'Gagal memuat daftar analisis.',
          listLoadedOnce: prev.ownerKey === owner ? prev.listLoadedOnce : false,
        }));
      }
      throw err;
    }
  }, []);

  const handleRetryList = useCallback(() => {
    setState((prev) => ({ ...prev, listStatus: 'loading', listError: '' }));
    return refreshAnalyses();
  }, [refreshAnalyses]);

  const loadAnalysisDetail = useCallback(async (id, targetSummary = null) => {
    const owner = ownerKeyRef.current;
    if (!id || !owner) return null;
    const reqId = ++detailRequestRef.current;

    try {
      const parts = await fetchAnalysisParts(id);
      if (reqId !== detailRequestRef.current || ownerKeyRef.current !== owner) return null;

      let resultRecord = null;
      setState((prev) => {
        const base =
          targetSummary ||
          prev.summaries.find((s) => s.id === id) ||
          toAnalysisSummary({
            analysis_id: id,
            filename: parts.overview.filename,
            created_at: parts.overview.created_at,
            source: parts.overview.source,
            raw_rows: parts.overview.raw_rows,
            clean_rows: parts.overview.clean_rows,
            model_status: parts.overview.model_status,
          });
        const record = buildAnalysisRecord(base, parts);
        resultRecord = record;
        return {
          ...prev,
          details: { ...(prev.ownerKey === owner ? prev.details : {}), [id]: record },
          detailState: { id, status: 'ready', error: '' },
        };
      });
      return resultRecord;
    } catch (err) {
      if (reqId === detailRequestRef.current && ownerKeyRef.current === owner) {
        setState((prev) => ({
          ...prev,
          detailState: { id, status: 'error', error: err.message || 'Gagal memuat detail analisis.' },
        }));
      }
      return null;
    }
  }, []);

  // Muat daftar analisis saat Analyst masuk; state session lama otomatis terisolasi per ownerKey.
  const ownerListLoaded = state.ownerKey === currentUserKey && state.listLoadedOnce;
  useEffect(() => {
    if (!isAnalyst || ownerListLoaded) return;
    if (state.ownerKey === currentUserKey && state.listStatus === 'error') return;
    refreshAnalyses().catch(() => {});
  }, [isAnalyst, ownerListLoaded, state.ownerKey, state.listStatus, currentUserKey, refreshAnalyses]);

  // Muat detail analisis aktif sekali per analysis_id, lalu simpan di cache state.details.
  const currentSummaries = useMemo(
    () => (isAnalyst && state.ownerKey === currentUserKey ? state.summaries : []),
    [isAnalyst, state.ownerKey, state.summaries, currentUserKey]
  );
  const currentDetails = useMemo(
    () => (isAnalyst && state.ownerKey === currentUserKey ? state.details : {}),
    [isAnalyst, state.ownerKey, state.details, currentUserKey]
  );

  const activeSummary = currentSummaries.find((s) => s.id === activeAnalysisId) || null;
  const activeDetailLoaded = Boolean(currentDetails[activeAnalysisId]);

  useEffect(() => {
    if (!isAnalyst || !activeSummary || activeDetailLoaded) return;
    if (state.detailState.id === activeAnalysisId && state.detailState.status === 'error') return;
    loadAnalysisDetail(activeAnalysisId, activeSummary);
  }, [
    isAnalyst,
    activeSummary,
    activeDetailLoaded,
    activeAnalysisId,
    state.detailState.id,
    state.detailState.status,
    loadAnalysisDetail,
  ]);

  const selectAnalysis = useCallback((analysisId) => {
    setActiveAnalysisId(analysisId);
    storeActiveId(analysisId);
    setSelectedCustomerId(null);
    setState((prev) => ({
      ...prev,
      detailState: prev.detailState.id === analysisId ? prev.detailState : { id: null, status: 'idle', error: '' },
    }));
  }, []);

  const retryActiveDetail = useCallback(() => {
    if (!activeAnalysisId) return;
    setState((prev) => ({ ...prev, detailState: { id: activeAnalysisId, status: 'loading', error: '' } }));
    loadAnalysisDetail(activeAnalysisId);
  }, [activeAnalysisId, loadAnalysisDetail]);

  const uploadDataset = useCallback(
    async ({ file, inputType, onProgress, signal }) => {
      const upload = inputType === 'rfm' ? analysesApi.importRfm : analysesApi.uploadTransactions;
      const created = await upload(file, { onProgress, signal });
      await refreshAnalyses();
      selectAnalysis(created.analysis_id);
      return created;
    },
    [refreshAnalyses, selectAnalysis]
  );

  const runModel = useCallback(
    async (analysisId, { c, m, seed = 42 } = {}) => {
      if (runInFlightRef.current) {
        throw new Error('Pemodelan sedang berjalan. Tunggu hingga selesai.');
      }
      const owner = ownerKeyRef.current;
      if (!owner || !analysisId) return null;

      runInFlightRef.current = true;
      setState((prev) => ({ ...prev, runState: { id: analysisId, error: '' } }));

      try {
        await analysesApi.run(analysisId, { c, m, seed });
      } catch (err) {
        runInFlightRef.current = false;
        if (ownerKeyRef.current !== owner) return null;
        setState((prev) => ({
          ...prev,
          runState: { id: null, error: err.message || 'Model gagal dijalankan.', failedId: analysisId },
        }));
        throw err;
      }

      if (ownerKeyRef.current !== owner) {
        runInFlightRef.current = false;
        return null;
      }

      try {
        const [items, parts] = await Promise.all([
          analysesApi.list().then((rows) => rows.map(toAnalysisSummary)),
          fetchAnalysisParts(analysisId),
        ]);
        if (ownerKeyRef.current !== owner) return null;

        let nextRecord = null;
        setState((prev) => {
          const base =
            items.find((s) => s.id === analysisId) ||
            prev.summaries.find((s) => s.id === analysisId) ||
            toAnalysisSummary({
              analysis_id: analysisId,
              filename: parts.overview.filename,
              created_at: parts.overview.created_at,
              source: parts.overview.source,
              raw_rows: parts.overview.raw_rows,
              clean_rows: parts.overview.clean_rows,
              model_status: parts.overview.model_status,
            });
          nextRecord = buildAnalysisRecord(base, parts);
          return {
            ...prev,
            ownerKey: owner,
            summaries: items,
            details: { ...(prev.ownerKey === owner ? prev.details : {}), [analysisId]: nextRecord },
            listStatus: 'ready',
            listError: '',
            listLoadedOnce: true,
            detailState:
              activeAnalysisIdRef.current === analysisId || prev.detailState.id === analysisId
                ? { id: analysisId, status: 'ready', error: '' }
                : prev.detailState,
            runState: { id: null, error: '' },
          };
        });
        return nextRecord;
      } catch (refreshErr) {
        if (ownerKeyRef.current !== owner) return null;
        setState((prev) => {
          const nextDetails = { ...(prev.ownerKey === owner ? prev.details : {}) };
          delete nextDetails[analysisId];
          return {
            ...prev,
            summaries: prev.summaries.map((s) =>
              s.id === analysisId
                ? { ...s, modelStatus: 'completed', config: { ...s.config, c: c ?? s.config?.c } }
                : s
            ),
            details: nextDetails,
            detailState:
              activeAnalysisIdRef.current === analysisId
                ? {
                    id: analysisId,
                    status: 'error',
                    error: `Model selesai dijalankan, tetapi gagal memuat hasil terbaru: ${refreshErr.message}`,
                  }
                : prev.detailState,
            runState: { id: null, error: '' },
          };
        });
        return { refreshError: refreshErr.message };
      } finally {
        runInFlightRef.current = false;
      }
    },
    []
  );

  const exportAnalysis = useCallback(async (analysisId, format) => {
    const { blob, filename } = await analysesApi.exportFile(analysisId, format);
    const ext = format ? String(format).toLowerCase() : '';
    const hasExt = /\.[a-z0-9]+$/i.test(filename || '');
    const safeName =
      hasExt && filename !== 'orbit-export'
        ? filename
        : `orbit_${analysisId}${ext ? `.${ext}` : ''}`;
    downloadBlob(blob, safeName);
    return safeName;
  }, []);

  const currentRunState = useMemo(
    () => (isAnalyst && state.ownerKey === currentUserKey ? state.runState : { id: null, error: '' }),
    [isAnalyst, state.ownerKey, state.runState, currentUserKey]
  );

  const analyses = useMemo(
    () =>
      currentSummaries.map((summary) => {
        const merged = currentDetails[summary.id]
          ? { ...summary, ...currentDetails[summary.id] }
          : summary;
        if (currentRunState.id === summary.id) return { ...merged, modelStatus: 'running' };
        if (currentRunState.failedId === summary.id && merged.modelStatus !== 'completed') {
          return { ...merged, modelStatus: 'failed', modelError: currentRunState.error };
        }
        return merged;
      }),
    [currentSummaries, currentDetails, currentRunState]
  );

  const activeAnalysis = useMemo(
    () => analyses.find((item) => item.id === activeAnalysisId) || null,
    [analyses, activeAnalysisId]
  );

  const listStatus =
    isAnalyst && state.ownerKey === currentUserKey
      ? state.listStatus === 'idle' && !state.listLoadedOnce
        ? 'loading'
        : state.listStatus
      : isAnalyst
      ? 'loading'
      : 'idle';

  const activeDetailStatus = !activeAnalysis
    ? 'idle'
    : activeAnalysis.isDetailLoaded
    ? 'ready'
    : state.ownerKey === currentUserKey && state.detailState.id === activeAnalysisId
    ? state.detailState.status === 'error'
      ? 'error'
      : 'loading'
    : 'loading';

  const value = useMemo(
    () => ({
      analyses,
      activeAnalysisId,
      activeAnalysis,
      listStatus,
      listError: state.ownerKey === currentUserKey ? state.listError : '',
      listLoadedOnce: isAnalyst && state.ownerKey === currentUserKey && state.listLoadedOnce,
      detailStatus: activeDetailStatus,
      detailError:
        state.ownerKey === currentUserKey && state.detailState.id === activeAnalysisId
          ? state.detailState.error
          : '',
      isModelRunning: Boolean(currentRunState.id),
      refreshAnalyses: handleRetryList,
      retryActiveDetail,
      selectAnalysis,
      uploadDataset,
      runModel,
      exportAnalysis,
      uploadInputType,
      setUploadInputType,
      selectedCustomerId,
      setSelectedCustomerId,
      toastMessage,
      showToast,
      dismissToast,
    }),
    [
      analyses,
      activeAnalysisId,
      activeAnalysis,
      listStatus,
      state,
      currentUserKey,
      isAnalyst,
      activeDetailStatus,
      currentRunState.id,
      handleRetryList,
      retryActiveDetail,
      selectAnalysis,
      uploadDataset,
      runModel,
      exportAnalysis,
      uploadInputType,
      selectedCustomerId,
      toastMessage,
      showToast,
      dismissToast,
    ]
  );

  return <AnalysisContext.Provider value={value}>{children}</AnalysisContext.Provider>;
}
