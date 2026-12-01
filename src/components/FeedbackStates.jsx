import React from 'react';

export function LoadingState({ message = 'جاري التحميل...' }) {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center py-5 text-muted">
      <div className="spinner-border text-primary mb-2" role="status" aria-hidden="true" />
      <span className="small fw-semibold">{message}</span>
    </div>
  );
}

export function EmptyState({ title = 'لا توجد بيانات', description = 'لم يتم العثور على سجلات مطابقة لمعايير العرض الحالية.' }) {
  return (
    <div className="text-center py-5 px-3">
      <div className="fw-bold text-dark mb-1">{title}</div>
      <div className="small text-muted">{description}</div>
    </div>
  );
}

export function ErrorState({ message = 'حدث خطأ أثناء تحميل البيانات', onRetry }) {
  return (
    <div className="alert alert-danger d-flex align-items-center justify-content-between gap-3 mb-0" role="alert">
      <div className="small fw-semibold">{message}</div>
      {onRetry && (
        <button type="button" className="btn btn-sm btn-outline-danger flex-shrink-0" onClick={onRetry}>
          إعادة المحاولة
        </button>
      )}
    </div>
  );
}
