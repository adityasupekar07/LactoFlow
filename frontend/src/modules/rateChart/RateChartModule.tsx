import React, { useMemo, useState } from 'react';
import {
  Plus,
  Download,
  Search,
  AlertTriangle,
  CheckCircle,
  Table2,
  Loader2,
  FileSpreadsheet,
  Trash2,
  PlayCircle,
  PauseCircle,
} from 'lucide-react';
import {
  useRateChartsQuery,
  useRateChartDetailQuery,
  useRateChartMutations,
} from './rateChart.queries';
import { useTranslation } from '../../store';
import { rateChartApi } from './rateChart.api';
import { RateChartTable } from './components/RateChartTable';
import { MatrixGridPreview } from './components/MatrixGridPreview';
import { CreateRateChartModal } from './components/CreateRateChartModal';
import { PAGE_SIZE_OPTIONS, getResponsivePageSize } from '../../components/PaginationControls';
import { ExcelMatrixImportModal } from './components/ExcelMatrixImportModal';
import { ActivationConflictModal } from './components/ActivationConflictModal';
import { RatePreviewModal } from './components/RatePreviewModal';
import { RateChartHistoryModal } from './components/RateChartHistoryModal';
import type {
  RateChart,
  MilkType,
  RateCalculationMethod,
  RateChartStatus,
  ActivationConflict,
} from './rateChart.types';

export const RateChartModule: React.FC = () => {
  const { t } = useTranslation();
  // Query Filter States
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(() => getResponsivePageSize(10, 5));
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMilkType, setFilterMilkType] = useState<MilkType | ''>('');
  const [filterMethod, setFilterMethod] = useState<RateCalculationMethod | ''>('');
  const [filterStatus, setFilterStatus] = useState<RateChartStatus | ''>('');

  // Modals States
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [importTargetChart, setImportTargetChart] = useState<RateChart | null>(null);
  const [previewTargetChart, setPreviewTargetChart] = useState<RateChart | null>(null);
  const [historyTargetChart, setHistoryTargetChart] = useState<RateChart | null>(null);
  const [deleteTargetChart, setDeleteTargetChart] = useState<RateChart | null>(null);
  const [statusActionTarget, setStatusActionTarget] = useState<{
    chart: RateChart;
    action: 'activate' | 'deactivate';
  } | null>(null);

  // Activation Conflict State (HTTP 409)
  const [conflictModalData, setConflictModalData] = useState<{
    isOpen: boolean;
    chartId: string;
    chartName: string;
    conflicts: ActivationConflict[];
  }>({
    isOpen: false,
    chartId: '',
    chartName: '',
    conflicts: [],
  });

  // Alerts
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [selectedPreviewChartId, setSelectedPreviewChartId] = useState<string>('');

  // Queries & Mutations
  const { data, isLoading, isError, error: queryError, refetch } = useRateChartsQuery({
    page,
    limit: pageSize,
    search: searchTerm || undefined,
    milkType: filterMilkType || undefined,
    method: filterMethod || undefined,
    status: filterStatus || undefined,
  });

  const chartsList = data?.charts || [];
  const inlinePreviewChart = useMemo(() => {
    if (chartsList.length === 0) return null;
    if (selectedPreviewChartId) {
      const found = chartsList.find((c) => c.id === selectedPreviewChartId);
      if (found) return found;
    }
    return chartsList.find((c) => c.status === 'ACTIVE') || chartsList[0];
  }, [chartsList, selectedPreviewChartId]);

  const {
    data: inlinePreviewDetail,
    isLoading: isInlinePreviewLoading,
    error: inlinePreviewError,
  } = useRateChartDetailQuery(inlinePreviewChart?.id);
  const inlinePreviewCells = inlinePreviewDetail?.cells || [];

  const { activateChart, deactivateChart, deleteChart } = useRateChartMutations();

  // Handlers
  const handleActivate = (chart: RateChart) => {
    setStatusActionTarget({ chart, action: 'activate' });
  };

  const handleDeactivate = (chart: RateChart) => {
    setStatusActionTarget({ chart, action: 'deactivate' });
  };

  const handleConfirmStatusAction = async () => {
    if (!statusActionTarget) return;
    const { chart, action } = statusActionTarget;
    setFeedbackMsg(null);

    if (action === 'deactivate') {
      try {
        await deactivateChart.mutateAsync(chart.id);
        setFeedbackMsg({ type: 'success', text: `${chart.name}: ${t('rateChart', 'deactivatedSuccess')}` });
        setStatusActionTarget(null);
        refetch();
      } catch (err: any) {
        setFeedbackMsg({ type: 'error', text: err.message || 'Failed to deactivate chart.' });
        setStatusActionTarget(null);
      }
      return;
    }

    try {
      await activateChart.mutateAsync({ id: chart.id, confirmReplace: false });
      setFeedbackMsg({ type: 'success', text: `${chart.name}: ${t('rateChart', 'activatedSuccess')}` });
      setStatusActionTarget(null);
      refetch();
    } catch (err: any) {
      setStatusActionTarget(null);
      if (err.statusCode === 409 || err.status === 409) {
        // Show conflict resolution modal
        const rawConflicts = err.errors || err.data?.conflicts || [];
        const mappedConflicts: ActivationConflict[] =
          rawConflicts.length > 0
            ? rawConflicts.map((c: any) => ({
                chartId: c.id || c.chartId || 'conflict',
                name: c.name || 'Existing Active Chart',
                effectiveFrom: c.effectiveFrom || chart.effectiveFrom,
                effectiveTo: c.effectiveTo ?? null,
                message: c.message,
              }))
            : [
                {
                  chartId: 'conflict',
                  name: 'Existing Active Chart',
                  effectiveFrom: chart.effectiveFrom,
                  effectiveTo: null,
                  message: err.message,
                },
              ];

        setConflictModalData({
          isOpen: true,
          chartId: chart.id,
          chartName: chart.name,
          conflicts: mappedConflicts,
        });
      } else {
        setFeedbackMsg({ type: 'error', text: err.message || 'Failed to activate chart.' });
      }
    }
  };

  const handleConfirmReplace = async (chartId: string) => {
    try {
      await activateChart.mutateAsync({ id: chartId, confirmReplace: true });
      setConflictModalData({ isOpen: false, chartId: '', chartName: '', conflicts: [] });
      setFeedbackMsg({
        type: 'success',
        text: t('rateChart', 'replacedSuccess'),
      });
      refetch();
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message || 'Replacement activation failed.' });
    }
  };

  const handleDelete = (chart: RateChart) => {
    setDeleteTargetChart(chart);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTargetChart) return;
    setFeedbackMsg(null);
    try {
      await deleteChart.mutateAsync(deleteTargetChart.id);
      setFeedbackMsg({ type: 'success', text: `${deleteTargetChart.name}: ${t('rateChart', 'deletedSuccess')}` });
      setDeleteTargetChart(null);
      refetch();
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message || 'Cannot delete rate chart.' });
      setDeleteTargetChart(null);
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      await rateChartApi.downloadTemplate();
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message || 'Failed to download Excel template.' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Actions */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#091e42] tracking-tight">{t('rateChart', 'title')}</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            {t('rateChart', 'subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="px-3.5 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold rounded-xl transition cursor-pointer flex items-center gap-1.5 border border-gray-200"
            title={t('rateChart', 'excelTemplateTitle')}
          >
            <Download className="w-3.5 h-3.5 text-gray-700" />
            <span>{t('rateChart', 'excelTemplate')}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="px-4 py-2 bg-[#0052cc] hover:bg-[#0747a6] text-white text-xs font-bold rounded-xl transition shadow-sm cursor-pointer flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>{t('rateChart', 'createRateChart')}</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedbackMsg && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium flex items-center justify-between shadow-2xs ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedbackMsg.type === 'success' ? (
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            )}
            <span>{feedbackMsg.text}</span>
          </div>
          <button
            onClick={() => setFeedbackMsg(null)}
            className="font-bold hover:opacity-75 cursor-pointer ml-4 text-base leading-none px-1"
          >
            ×
          </button>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder={t('rateChart', 'searchPlaceholder')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full light-input rounded-xl text-xs py-2 pl-9 pr-3"
            />
          </div>

          {/* Milk Type Filter */}
          <div>
            <select
              value={filterMilkType}
              onChange={(e) => setFilterMilkType(e.target.value as any)}
              className="w-full light-input rounded-xl text-xs py-2 px-3 bg-white font-medium"
            >
              <option value="">{t('rateChart', 'allMilkTypes')}</option>
              <option value="COW">{t('rateChart', 'cowMilk')}</option>
              <option value="BUFFALO">{t('rateChart', 'buffaloMilk')}</option>
            </select>
          </div>

          {/* Method Filter */}
          <div>
            <select
              value={filterMethod}
              onChange={(e) => setFilterMethod(e.target.value as any)}
              className="w-full light-input rounded-xl text-xs py-2 px-3 bg-white font-medium"
            >
              <option value="">{t('rateChart', 'allMethods')}</option>
              <option value="BASE_DIFFERENTIAL">{t('rateChart', 'baseDifferential')}</option>
              <option value="RATE_TABLE">{t('rateChart', 'fatSnfTableExcel')}</option>
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as any)}
              className="w-full light-input rounded-xl text-xs py-2 px-3 bg-white font-medium"
            >
              <option value="">{t('rateChart', 'allStatuses')}</option>
              <option value="ACTIVE">{t('rateChart', 'statusActive')}</option>
              <option value="DRAFT">{t('rateChart', 'statusDraft')}</option>
              <option value="INACTIVE">{t('rateChart', 'statusInactive')}</option>
              <option value="ARCHIVED">{t('rateChart', 'statusArchived')}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Query Error Banner */}
      {isError && (
        <div className="p-3.5 rounded-xl border bg-red-50 border-red-200 text-red-900 text-xs font-medium flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{t('rateChart', 'failedLoad')} {(queryError as any)?.message || t('common', 'unknownError')}</span>
          </div>
          <button
            onClick={() => refetch()}
            className="px-3 py-1 bg-white border border-red-200 rounded-lg font-bold hover:bg-red-100 cursor-pointer text-xs"
          >
            {t('common', 'retry')}
          </button>
        </div>
      )}

      {/* Main Table Card */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        <RateChartTable
          charts={data?.charts || (data as any)?.items || []}
          isLoading={isLoading}
          onActivate={handleActivate}
          onDeactivate={handleDeactivate}
          onDelete={handleDelete}
          onPreview={(chart) => {
            setSelectedPreviewChartId(chart.id);
            setPreviewTargetChart(chart);
          }}
          onHistory={(chart) => setHistoryTargetChart(chart)}
          onImportMatrix={(chart) => setImportTargetChart(chart)}
        />

        {/* Pagination Bar */}
        {data?.pagination && (
          <div className="px-4 py-3 border-t border-gray-200 flex flex-wrap items-center justify-between gap-3 text-xs text-gray-600 bg-gray-50/70">
            <div className="flex items-center gap-3">
              <span>
                {t('common', 'page')} <strong>{data.pagination.page}</strong> {t('common', 'of')} <strong>{data.pagination.totalPages}</strong> ({data.pagination.total} {t('rateChart', 'chartsCountSuffix')})
              </span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                aria-label="Rows per page for rate charts"
                className="px-2 py-1 border border-gray-200 rounded-md bg-white text-xs font-medium text-gray-700"
              >
                {[...PAGE_SIZE_OPTIONS].map((size) => (
                  <option key={size} value={size}>
                    {size} / {t('common', 'perPage')}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50 font-semibold cursor-pointer"
              >
                {t('common', 'previous')}
              </button>
              <button
                disabled={page >= data.pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50 font-semibold cursor-pointer"
              >
                {t('common', 'next')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Inline Complete Rate Chart Matrix Preview */}
      {chartsList.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-200 bg-gray-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#deebff] text-[#0052cc] flex items-center justify-center shrink-0">
                <Table2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-[#091e42] uppercase tracking-wider">
                  Complete Rate Chart Preview
                </h3>
                {inlinePreviewChart && (
                  <p className="text-xs text-gray-500">
                    {inlinePreviewChart.name} · {inlinePreviewChart.milkType} ·{' '}
                    {inlinePreviewChart.method === 'RATE_TABLE' ? 'FAT/SNF Table' : 'Base + Differential'}
                    {inlinePreviewCells.length > 0 ? ` · ${inlinePreviewCells.length} cells` : ''}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="inline-rate-chart-select" className="text-xs font-semibold text-gray-500">
                Chart:
              </label>
              <select
                id="inline-rate-chart-select"
                value={inlinePreviewChart?.id || ''}
                onChange={(e) => setSelectedPreviewChartId(e.target.value)}
                className="px-3 py-1.5 border border-gray-200 rounded-lg bg-white text-xs font-semibold text-[#091e42] focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {chartsList.map((chart) => (
                  <option key={chart.id} value={chart.id}>
                    {chart.name} ({chart.milkType} · {chart.status})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="p-4">
            {isInlinePreviewLoading && (
              <div className="py-12 flex flex-col items-center justify-center gap-2.5 text-gray-500 text-xs">
                <Loader2 className="w-6 h-6 animate-spin text-[#0052cc]" />
                <span className="font-semibold">Loading complete rate chart matrix...</span>
              </div>
            )}

            {inlinePreviewError && (
              <div className="p-4 bg-red-50 border border-red-200 text-red-800 text-xs rounded-xl flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{(inlinePreviewError as any)?.message || 'Failed to load rate chart matrix.'}</span>
              </div>
            )}

            {!isInlinePreviewLoading && !inlinePreviewError && inlinePreviewCells.length === 0 && (
              <div className="py-10 text-center text-gray-500 space-y-1.5 border border-dashed border-gray-300 rounded-xl bg-gray-50/50">
                <FileSpreadsheet className="w-8 h-8 mx-auto text-gray-300" />
                <p className="text-sm font-bold text-gray-700">No Rate Matrix Available</p>
                <p className="text-xs text-gray-500">
                  {inlinePreviewChart?.method === 'RATE_TABLE'
                    ? 'Upload an Excel rate matrix to this chart to preview all FAT/SNF rates.'
                    : 'This chart uses Base + Differential formula calculation.'}
                </p>
              </div>
            )}

            {!isInlinePreviewLoading && !inlinePreviewError && inlinePreviewCells.length > 0 && inlinePreviewChart && (
              <MatrixGridPreview
                cells={inlinePreviewCells}
                milkType={inlinePreviewChart.milkType}
                chartName={inlinePreviewChart.name}
              />
            )}
          </div>
        </div>
      )}

      {/* Modals */}
      <CreateRateChartModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={(createdChart, matrixImported) => {
          refetch();
          if (matrixImported && createdChart) {
            setFeedbackMsg({
              type: 'success',
              text: `Draft "${createdChart.name}" saved with Excel rate matrix. Preview rates or Activate when ready.`,
            });
          } else if (createdChart && createdChart.method === 'RATE_TABLE') {
            setImportTargetChart(createdChart);
            setFeedbackMsg({
              type: 'success',
              text: `Draft "${createdChart.name}" created. Upload and validate your Excel matrix to continue.`,
            });
          } else {
            setFeedbackMsg({ type: 'success', text: 'New draft rate chart created.' });
          }
        }}
      />

      {importTargetChart && (
        <ExcelMatrixImportModal
          isOpen={!!importTargetChart}
          chartId={importTargetChart.id}
          chartName={importTargetChart.name}
          milkType={importTargetChart.milkType}
          onClose={() => setImportTargetChart(null)}
          onSuccess={() => {
            refetch();
            setFeedbackMsg({ type: 'success', text: t('rateChart', 'matrixImportedSuccess') });
          }}
        />
      )}

      {conflictModalData.isOpen && (
        <ActivationConflictModal
          isOpen={conflictModalData.isOpen}
          chartId={conflictModalData.chartId}
          chartName={conflictModalData.chartName}
          conflicts={conflictModalData.conflicts}
          onClose={() => setConflictModalData({ isOpen: false, chartId: '', chartName: '', conflicts: [] })}
          onConfirmReplace={handleConfirmReplace}
          isLoading={activateChart.isPending}
        />
      )}

      {previewTargetChart && (
        <RatePreviewModal
          isOpen={!!previewTargetChart}
          chart={previewTargetChart}
          onClose={() => setPreviewTargetChart(null)}
        />
      )}

      {historyTargetChart && (
        <RateChartHistoryModal
          isOpen={!!historyTargetChart}
          chartId={historyTargetChart.id}
          chartName={historyTargetChart.name}
          onClose={() => setHistoryTargetChart(null)}
        />
      )}

      {statusActionTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-gray-200">
            <div
              className={`px-6 py-4 border-b flex items-center gap-3 ${
                statusActionTarget.action === 'activate'
                  ? 'bg-emerald-50 border-emerald-100'
                  : 'bg-amber-50 border-amber-100'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  statusActionTarget.action === 'activate'
                    ? 'bg-emerald-100 text-emerald-600'
                    : 'bg-amber-100 text-amber-600'
                }`}
              >
                {statusActionTarget.action === 'activate' ? (
                  <PlayCircle className="w-5 h-5" />
                ) : (
                  <PauseCircle className="w-5 h-5" />
                )}
              </div>
              <div>
                <h3 className="font-extrabold text-base text-[#091e42]">
                  {statusActionTarget.action === 'activate'
                    ? t('rateChart', 'activateChart')
                    : t('rateChart', 'deactivateChart')}
                </h3>
                <p
                  className={`text-xs font-medium ${
                    statusActionTarget.action === 'activate' ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {statusActionTarget.chart.name} · {statusActionTarget.chart.milkType} (
                  {statusActionTarget.chart.status})
                </p>
              </div>
            </div>

            <div className="p-6 space-y-5">
              <p className="text-sm text-gray-700 leading-relaxed">
                {statusActionTarget.action === 'activate'
                  ? `${t('rateChart', 'activateChart')} (${statusActionTarget.chart.name})?`
                  : t('rateChart', 'confirmDeactivate')}
              </p>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  disabled={activateChart.isPending || deactivateChart.isPending}
                  onClick={() => setStatusActionTarget(null)}
                  className="px-4 py-2 text-sm font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition cursor-pointer disabled:opacity-50"
                >
                  {t('common', 'cancel')}
                </button>
                <button
                  type="button"
                  disabled={activateChart.isPending || deactivateChart.isPending}
                  onClick={handleConfirmStatusAction}
                  className={`px-5 py-2 text-sm font-bold text-white rounded-xl transition shadow-sm cursor-pointer inline-flex items-center gap-2 ${
                    statusActionTarget.action === 'activate'
                      ? 'bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300'
                      : 'bg-amber-600 hover:bg-amber-700 disabled:bg-amber-300'
                  }`}
                >
                  {activateChart.isPending || deactivateChart.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{t('common', 'loading')}</span>
                    </>
                  ) : statusActionTarget.action === 'activate' ? (
                    <>
                      <PlayCircle className="w-4 h-4" />
                      <span>{t('rateChart', 'activateChart')}</span>
                    </>
                  ) : (
                    <>
                      <PauseCircle className="w-4 h-4" />
                      <span>{t('rateChart', 'deactivateChart')}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {deleteTargetChart && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-gray-200">
            <div className="px-6 py-4 bg-red-50 border-b border-red-100 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-[#091e42]">
                  {deleteTargetChart.status === 'DRAFT' ? t('rateChart', 'deleteDraft') : t('common', 'delete')}
                </h3>
                <p className="text-xs text-red-700 font-medium">
                  {deleteTargetChart.name} · {deleteTargetChart.milkType} ({deleteTargetChart.status})
                </p>
              </div>
            </div>

            <div className="p-6 space-y-5">
              <p className="text-sm text-gray-700 leading-relaxed">
                {t('rateChart', 'confirmDelete')}
              </p>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  disabled={deleteChart.isPending}
                  onClick={() => setDeleteTargetChart(null)}
                  className="px-4 py-2 text-sm font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition cursor-pointer disabled:opacity-50"
                >
                  {t('common', 'cancel')}
                </button>
                <button
                  type="button"
                  disabled={deleteChart.isPending}
                  onClick={handleConfirmDelete}
                  className="px-5 py-2 text-sm font-bold text-white bg-red-600 hover:bg-red-700 disabled:bg-red-300 rounded-xl transition shadow-sm cursor-pointer inline-flex items-center gap-2"
                >
                  {deleteChart.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{t('common', 'loading')}</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4" />
                      <span>{t('common', 'delete')}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default RateChartModule;
