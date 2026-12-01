import React from 'react';

export default function DateRangeFilter({ from, to, onChange, onReset }) {
  return (
    <div className="d-flex align-items-end gap-2 flex-wrap no-print">
      <div>
        <label className="form-label small text-muted mb-1">من تاريخ</label>
        <input
          type="date"
          className="form-control form-control-sm"
          value={from || ''}
          onChange={(e) => onChange({ from: e.target.value, to })}
        />
      </div>
      <div>
        <label className="form-label small text-muted mb-1">إلى تاريخ</label>
        <input
          type="date"
          className="form-control form-control-sm"
          value={to || ''}
          onChange={(e) => onChange({ from, to: e.target.value })}
        />
      </div>
      {(from || to) && onReset && (
        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={onReset}>
          مسح التاريخ
        </button>
      )}
    </div>
  );
}
