import React, { useState } from 'react';
import { Search, UserCheck } from 'lucide-react';
import { beneficiariesApi } from '../api/beneficiariesApi';
import {
  extractApiError,
  formatArrayLabels,
  formatDisplayValue,
} from '../utils/formatters';

/**
 * Strictly Manual Beneficiary Search for Distributors:
 * - Starts completely empty with NO initial beneficiary list.
 * - NEVER performs live search or auto-suggestions while typing.
 * - Executes search ONLY when the user submits / clicks "بحث".
 * - Renders ONLY fullName and compact classifications (no code, phone, family, address, or financial history).
 */
export default function ManualBeneficiarySearch({ onSelectBeneficiary, selectedBeneficiary }) {
  const [searchText, setSearchText] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [results, setResults] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState(null);

  const runManualSearch = async (queryValue, pageNumber = 1) => {
    const trimmed = String(queryValue || '').trim();
    if (!trimmed) {
      setError('يرجى كتابة اسم المستفيد أو جزء منه ثم الضغط على زر بحث');
      setResults([]);
      setHasSearched(false);
      return;
    }

    setLoading(true);
    setError(null);
    setHasSearched(true);
    setSubmittedQuery(trimmed);

    try {
      const res = await beneficiariesApi.searchManualMinimal({
        q: trimmed,
        page: pageNumber,
        limit: 10,
      });
      setResults(res.data || []);
      setPagination(res.pagination || null);
    } catch (err) {
      setError(extractApiError(err, 'تعذر تنفيذ البحث'));
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    runManualSearch(searchText, 1);
  };

  return (
    <div className="amana-card">
      <div className="amana-card-body">
        <form onSubmit={handleSubmit}>
          <label htmlFor="distributor-manual-search" className="form-label fw-bold text-dark">
            البحث اليدوي عن المستفيد
          </label>
          <p className="small text-muted mb-2">
            اكتب اسم المستفيد (أو جزءاً منه مثل: محمد أو محمد أحمد) ثم اضغط على زر «بحث». لا تظهر أي قائمة تلقائية حفاظاً على خصوصية البيانات.
          </p>
          <div className="input-group input-group-lg">
            <input
              id="distributor-manual-search"
              type="text"
              className="form-control"
              placeholder="أدخل اسم المستفيد..."
              autoComplete="off"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
            <button type="submit" className="btn amana-btn-primary px-4" disabled={loading}>
              <Search size={18} className="ms-1" />
              {loading ? 'جاري البحث...' : 'بحث'}
            </button>
          </div>
        </form>

        {error && (
          <div className="alert alert-warning mt-3 mb-0 py-2 small" role="alert">
            {error}
          </div>
        )}

        {!loading && hasSearched && !error && results.length === 0 && (
          <div className="alert alert-light border mt-3 mb-0 text-center text-muted small">
            لا توجد نتائج مطابقة للاسم «{submittedQuery}» ضمن المستفيدين المعتمدين المكلفين لك.
          </div>
        )}

        {!loading && results.length > 0 && (
          <div className="mt-3">
            <div className="small fw-semibold text-muted mb-2">
              نتائج البحث ({pagination?.total ?? results.length}): اختر المستفيد للمتابعة
            </div>
            <div className="list-group">
              {results.map((person) => {
                const isSelected = selectedBeneficiary?.id === person.id;
                const classificationText =
                  formatDisplayValue(person.classificationSummaryAr, '') ||
                  formatArrayLabels(person.conditionLabels || person.conditions, ' • ');
                return (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => onSelectBeneficiary(person)}
                    className={`list-group-item list-group-item-action d-flex align-items-center justify-content-between gap-2 py-3 ${
                      isSelected ? 'active' : ''
                    }`}
                  >
                    <div>
                      <div className="fw-bold d-flex align-items-center gap-2">
                        {isSelected && <UserCheck size={16} />}
                        <span>{person.fullName}</span>
                      </div>
                      {classificationText && classificationText !== '—' && (
                        <div className={`small mt-1 ${isSelected ? 'text-white-50' : 'text-muted'}`}>
                          التصنيف: {classificationText}
                        </div>
                      )}
                    </div>
                    <span className={`small fw-semibold ${isSelected ? 'text-white' : 'text-primary'}`}>
                      {isSelected ? 'محدد' : 'اختيار'}
                    </span>
                  </button>
                );
              })}
            </div>

            {pagination && pagination.totalPages > 1 && (
              <div className="d-flex justify-content-between align-items-center mt-2 pt-2 border-top small">
                <span className="text-muted">
                  صفحة {pagination.page} من {pagination.totalPages}
                </span>
                <div className="btn-group btn-group-sm">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    disabled={pagination.page <= 1}
                    onClick={() => runManualSearch(submittedQuery, pagination.page - 1)}
                  >
                    السابق
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => runManualSearch(submittedQuery, pagination.page + 1)}
                  >
                    التالي
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
