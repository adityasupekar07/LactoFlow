import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2, ScrollText } from 'lucide-react';
import { adminApi, unwrapData } from '../api/client';
import type { AuditLogRecord } from '../types/superAdmin';

export function AuditLogsPage() {
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['super-admin', 'audit-logs', page],
    queryFn: async () => {
      const res = await adminApi.get('/audit-logs', { params: { page, limit: 25 } });
      return unwrapData<{
        logs: AuditLogRecord[];
        pagination: { total: number; page: number; totalPages: number };
      }>(res);
    },
  });

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-bold uppercase text-[10px] tracking-wider">
              <th className="py-3 px-4">Timestamp</th>
              <th className="py-3 px-4">Admin</th>
              <th className="py-3 px-4">Action</th>
              <th className="py-3 px-4">Target</th>
              <th className="py-3 px-4">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-gray-400">
                  <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#0052cc]" />
                  Loading audit logs...
                </td>
              </tr>
            ) : (data?.logs || []).length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-gray-400">
                  No audit logs recorded yet.
                </td>
              </tr>
            ) : (
              (data?.logs || []).map((log) => (
                <tr key={log.id} className="hover:bg-blue-50/30">
                  <td className="py-3 px-4 font-mono text-gray-500 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-bold text-[#091e42]">{log.superAdmin?.name || 'System'}</div>
                    <div className="text-[11px] text-gray-500">{log.superAdmin?.role}</div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0052cc] font-mono font-bold text-[10px] inline-flex items-center gap-1">
                      <ScrollText className="w-3 h-3" /> {log.action}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-gray-600">
                    {log.targetType} {log.targetId ? `(${log.targetId.slice(0, 8)}...)` : ''}
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-gray-500 max-w-xs truncate">
                    {log.details ? JSON.stringify(log.details) : '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {data?.pagination && data.pagination.totalPages > 1 && (
        <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between text-xs text-gray-600 bg-gray-50">
          <span>
            Page {data.pagination.page} of {data.pagination.totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1 rounded-lg border bg-white disabled:opacity-50 font-semibold cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= data.pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1 rounded-lg border bg-white disabled:opacity-50 font-semibold cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
