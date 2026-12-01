import React, { useEffect, useState } from 'react';
import { Search, X, RefreshCw, UserCheck } from 'lucide-react';
import { beneficiariesApi } from '../api/beneficiariesApi';
import { extractApiError } from '../utils/formatters';
import StatusBadge from './StatusBadge';

/**
 * Reusable Admin-only debounced server-paginated searchable beneficiary selector
 * built for 1,000+ beneficiaries. Never preloads the full database.
 */
export default function BeneficiarySearchSelect({
  value,
  onChange,
  onlyApproved = false,
  label = 'اختيار المستفيد',
  placeholder = 'ابحث بالاسم أو كود المستفيد أو الهاتف أو كود الأسرة أو اسم رب الأسرة...',
  disabled = false,
}) {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [page, setPage] = useState(1);
  const [results, setResults] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
      setPage(1);
    }, 320);
    return () => clearTimeout(timer);
  }, [query]);

  const fetchResults = async (targetQuery, targetPage) => {
    if (!targetQuery || targetQuery.length < 1) {
      setResults([]);
      setPagination(null);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await beneficiariesApi.listAdmin({
        q: targetQuery,
        page: targetPage,
        limit: 10,
        ...(onlyApproved ? { eligibilityStatus: 'APPROVED' } : {}),
      });
      setResults(res.data || []);
      setPagination(res.pagination || null);
      setOpen(true);
    } catch (err) {
      setError(extractApiError(err, 'تعذر البحث عن المستفيدين'));
      setOpen(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (debouncedQuery) {
      fetchResults(debouncedQuery, page);
    } else {
      setResults([]);
      setPagination(null);
      setOpen(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQuery, page, onlyApproved]);

  const handleClearSelection = () => {
    onChange(null);
    setQuery('');
    setResults([]);
    setOpen(false);
  };

  if (value) {
    return (
      <div>
        {label && <label className="form-label fw-semibold small">{label}</label>}
        <div className="border rounded-3 p-3 bg-light d-flex align-items-start justify-content-between gap-3">
          <div>
            <div className="d-flex align-items-center gap-2 fw-bold text-dark">
              <UserCheck size={16} className="text-success" />
              <span>{value.fullName}</span>
              <span className="small text-muted tabular-nums">({value.beneficiaryCode})</span>
            </div>
            <div className="small text-muted mt-1 d-flex flex-wrap gap-3">
              {(value.maskedPhone || value.phoneMasked) && (
                <span className="tabular-nums">الهاتف: {value.maskedPhone || value.phoneMasked}</span>
              )}
              {value.familyCode && (
                <span>
                  الأسرة: <strong className="tabular-nums">{value.familyCode}</strong>
                  {value.familyHeadName || value.headName ? ` — ${value.familyHeadName || value.headName}` : ''}
                </span>
              )}
              {value.classificationSummaryAr && <span>{value.classificationSummaryAr}</span>}
              <StatusBadge status={value.eligibilityStatus} group="eligibility" />
            </div>
          </div>
          {!disabled && (
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary flex-shrink-0"
              onClick={handleClearSelection}
            >
              <X size={14} className="ms-1" />
              تغيير
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="amana-search-select">
      {label && <label className="form-label fw-semibold small">{label}</label>}
      <div className="input-group">
        <span className="input-group-text bg-white">
          <Search size={16} className="text-muted" />
        </span>
        <input
          type="text"
          className="form-control"
          placeholder={placeholder}
          value={query}
          disabled={disabled}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => {
            if (results.length > 0 || error) setOpen(true);
          }}
        />
        {query && (
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={() => {
              setQuery('');
              setResults([]);
              setOpen(false);
            }}
          >
            <X size={15} />
          </button>
        )}
      </div>

      {open && (
        <div className="amana-search-dropdown">
          {loading && (
            <div className="p-3 text-center small text-muted">
              <span className="spinner-border spinner-border-sm ms-2" />
              جاري البحث في قاعدة بيانات المستفيدين...
            </div>
          )}

          {!loading && error && (
            <div className="p-3 d-flex align-items-center justify-content-between gap-2 text-danger small">
              <span>{error}</span>
              <button
                type="button"
                className="btn btn-sm btn-outline-danger"
                onClick={() => fetchResults(debouncedQuery, page)}
              >
                <RefreshCw size={13} className="ms-1" />
                إعادة المحاولة
              </button>
            </div>
          )}

          {!loading && !error && results.length === 0 && (
            <div className="p-3 text-center small text-muted">
              لا توجد نتائج مطابقة لـ «{debouncedQuery}»
            </div>
          )}

          {!loading && !error && results.length > 0 && (
            <>
              {results.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="amana-search-item"
                  onClick={() => {
                    onChange(item);
                    setOpen(false);
                  }}
                >
                  <div className="d-flex align-items-center justify-content-between gap-2">
                    <span className="fw-bold text-dark">{item.fullName}</span>
                    <span className="small text-muted tabular-nums">{item.beneficiaryCode}</span>
                  </div>
                  <div className="small text-muted d-flex flex-wrap gap-3 mt-1">
                    <span className="tabular-nums">{item.maskedPhone || item.phoneMasked || '—'}</span>
                    {item.familyCode && (
                      <span>
                        أسرة: {item.familyCode} {item.familyHeadName || item.headName ? `(${item.familyHeadName || item.headName})` : ''}
                      </span>
                    )}
                    {item.classificationSummaryAr && <span>{item.classificationSummaryAr}</span>}
                    <StatusBadge status={item.eligibilityStatus} group="eligibility" />
                  </div>
                </button>
              ))}

              {pagination && pagination.totalPages > 1 && (
                <div className="d-flex align-items-center justify-content-between p-2 bg-light small">
                  <span className="text-muted tabular-nums">
                    صفحة {pagination.page} / {pagination.totalPages} ({pagination.total})
                  </span>
                  <div className="btn-group btn-group-sm">
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      disabled={pagination.page <= 1}
                      onClick={() => setPage((p) => p - 1)}
                    >
                      السابق
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      disabled={pagination.page >= pagination.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      التالي
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
