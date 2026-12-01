import React from 'react';
import { formatNumber } from '../utils/formatters';

export default function Pagination({ pagination, onPageChange }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  const { page, totalPages, total } = pagination;

  return (
    <div className="d-flex flex-column flex-sm-row align-items-center justify-content-between gap-2 pt-3 border-top">
      <div className="small text-muted tabular-nums">
        صفحة {formatNumber(page)} من {formatNumber(totalPages)} (إجمالي {formatNumber(total)} سجل)
      </div>
      <div className="btn-group btn-group-sm" role="group" aria-label="Pagination">
        <button
          type="button"
          className="btn btn-outline-secondary"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          السابق
        </button>
        <button
          type="button"
          className="btn btn-outline-secondary"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          التالي
        </button>
      </div>
    </div>
  );
}
