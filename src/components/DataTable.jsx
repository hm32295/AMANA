import React from 'react';
import { EmptyState, ErrorState, LoadingState } from './FeedbackStates';
import Pagination from './Pagination';

export default function DataTable({
  columns,
  rows = [],
  loading = false,
  error = null,
  onRetry,
  emptyTitle,
  emptyDescription,
  pagination,
  onPageChange,
  rowKey = (row, idx) => row.id || row._id || idx,
}) {
  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (!rows || rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div>
      <div className="table-responsive">
        <table className="table amana-table align-middle mb-0">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} className={col.headerClassName || ''}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr key={rowKey(row, idx)}>
                {columns.map((col) => (
                  <td key={col.key} className={col.cellClassName || ''}>
                    {col.render ? col.render(row, idx) : row[col.key] ?? '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pagination && onPageChange && (
        <div className="px-3 pb-3">
          <Pagination pagination={pagination} onPageChange={onPageChange} />
        </div>
      )}
    </div>
  );
}
