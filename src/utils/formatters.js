import {
  ASSIGNMENT_STATUSES,
  BENEFICIARY_CONDITIONS,
  DISBURSEMENT_STATUSES,
  ECONOMIC_STATUS_OPTIONS,
  ELIGIBILITY_STATUSES,
  ERROR_CODE_MESSAGES_AR,
  HISTORICAL_LEDGER_LABELS,
  LEDGER_TYPES,
  PAYMENT_METHODS,
  PRIMARY_CASE_TYPE_OPTIONS,
  REQUEST_STATUSES,
  ROLES,
  SOCIAL_STATUS_OPTIONS,
  USER_STATUS_META,
} from '../constants/amana';

export function formatEGP(amount, lang = 'ar') {
  const num = Number(amount || 0);
  const formatted = num.toLocaleString(lang === 'en' ? 'en-EG' : 'ar-EG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return lang === 'en' ? `${formatted} EGP` : `${formatted} ج.م`;
}

export function formatNumber(val, lang = 'ar') {
  return Number(val || 0).toLocaleString(lang === 'en' ? 'en-EG' : 'ar-EG');
}

export function formatAssistanceValue({ amount = 0, quantity = 0, unitType = 'cash', unitLabel = 'وحدة' } = {}, lang = 'ar') {
  if (unitType === 'in_kind') {
    const qtyNum = Number(quantity || 0);
    const formattedQty = qtyNum.toLocaleString(lang === 'en' ? 'en-EG' : 'ar-EG', {
      maximumFractionDigits: 2,
    });
    return `${formattedQty} ${unitLabel || (lang === 'en' ? 'Unit' : 'وحدة')}`;
  }
  return formatEGP(amount, lang);
}

export function hasUserPermission(user, ...perms) {
  if (!user) return false;
  if (user.role === ROLES.SUPER_ADMIN) return true;
  if (user.role !== ROLES.ADMIN) return false;
  if (perms.length === 0) return true;
  const userPerms = Array.isArray(user.permissions) ? user.permissions : [];
  return perms.some((p) => userPerms.includes(p));
}

export function formatDateAr(dateStr, includeTime = true) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('ar-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...(includeTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}

function unwrapKeyOrObjectLabel(val, lang = 'ar') {
  if (val === null || val === undefined || val === '') return '';
  if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
    return String(val);
  }
  if (typeof val === 'object') {
    if (lang === 'en' && val.labelEn) return String(val.labelEn);
    if (val.labelAr) return String(val.labelAr);
    if (val.label) return String(val.label);
    if (val.nameAr) return String(val.nameAr);
    if (val.name) return String(val.name);
    if (val.title) return String(val.title);
    if (val.key) return String(val.key);
    if (val.value) return String(val.value);
    return '';
  }
  return '';
}

export function formatEconomicStatus(val, lang = 'ar') {
  const rawKey = typeof val === 'object' && val !== null ? val.key || val.value || val.economicStatus : val;
  if (!rawKey) return 'غير محدد';
  const found = ECONOMIC_STATUS_OPTIONS.find((o) => o.key === rawKey);
  if (found) return lang === 'en' ? found.labelEn : found.labelAr;
  return unwrapKeyOrObjectLabel(val, lang) || 'غير محدد';
}

export function formatSocialStatus(val, lang = 'ar') {
  const rawKey = typeof val === 'object' && val !== null ? val.key || val.value || val.socialStatus : val;
  if (!rawKey) return 'غير محدد';
  const found = SOCIAL_STATUS_OPTIONS.find((o) => o.key === rawKey);
  if (found) return lang === 'en' ? found.labelEn : found.labelAr;
  return unwrapKeyOrObjectLabel(val, lang) || 'غير محدد';
}

export function formatCaseType(val, lang = 'ar') {
  const rawKey = typeof val === 'object' && val !== null ? val.key || val.value || val.primaryCaseType || val.caseType : val;
  if (!rawKey) return 'غير محدد';
  const found =
    PRIMARY_CASE_TYPE_OPTIONS.find((o) => o.key === rawKey) ||
    BENEFICIARY_CONDITIONS.find((c) => c.key === rawKey);
  if (found) return lang === 'en' ? found.labelEn : found.labelAr;
  return unwrapKeyOrObjectLabel(val, lang) || 'غير محدد';
}

export function getConditionLabel(keyOrObj, lang = 'ar') {
  if (keyOrObj === null || keyOrObj === undefined) return '—';
  if (typeof keyOrObj === 'object') {
    if (lang === 'ar' && keyOrObj.labelAr) return String(keyOrObj.labelAr);
    if (lang === 'en' && keyOrObj.labelEn) return String(keyOrObj.labelEn);
  }
  const key = typeof keyOrObj === 'object' ? keyOrObj.key || keyOrObj.value : keyOrObj;
  const item =
    BENEFICIARY_CONDITIONS.find((c) => c.key === key) ||
    PRIMARY_CASE_TYPE_OPTIONS.find((c) => c.key === key) ||
    ECONOMIC_STATUS_OPTIONS.find((c) => c.key === key) ||
    SOCIAL_STATUS_OPTIONS.find((c) => c.key === key);
  if (!item) return unwrapKeyOrObjectLabel(keyOrObj, lang) || '—';
  return lang === 'en' ? item.labelEn : item.labelAr;
}

export function formatArrayLabels(arr, separator = ' • ', lang = 'ar') {
  if (!Array.isArray(arr) || arr.length === 0) return '—';
  const labels = arr
    .map((item) => getConditionLabel(item, lang))
    .filter((str) => str && str !== '—' && str !== '[object Object]');
  return labels.length > 0 ? labels.join(separator) : '—';
}

export function formatDisplayValue(val, fallback = '—', lang = 'ar') {
  if (val === null || val === undefined || val === '') return fallback;
  if (Array.isArray(val)) return formatArrayLabels(val, ' • ', lang) || fallback;
  if (typeof val === 'object') {
    const str = unwrapKeyOrObjectLabel(val, lang);
    return str || fallback;
  }
  return String(val);
}

export function formatBeneficiaryStatus(statusKey, lang = 'ar') {
  return getStatusMeta(statusKey, 'eligibility', lang).label;
}

export function getPaymentMethodLabel(key, lang = 'ar') {
  const item = PAYMENT_METHODS.find((m) => m.key === key);
  if (!item) return formatDisplayValue(key, '—', lang);
  return lang === 'en' ? item.labelEn : item.labelAr;
}

export function getStatusMeta(statusKey, group = 'disbursement', lang = 'ar') {
  const maps = {
    eligibility: ELIGIBILITY_STATUSES,
    request: REQUEST_STATUSES,
    disbursement: DISBURSEMENT_STATUSES,
    assignment: ASSIGNMENT_STATUSES,
    user: USER_STATUS_META,
  };
  const list = maps[group] || DISBURSEMENT_STATUSES;
  const found = list.find((s) => s.key === statusKey);
  if (!found) return { label: formatDisplayValue(statusKey, '—', lang), tone: 'muted' };
  return {
    label: lang === 'en' ? found.labelEn : found.labelAr,
    tone: found.tone,
  };
}

export function getLedgerTypeLabel(typeKey, lang = 'ar') {
  const found = LEDGER_TYPES.find((t) => t.key === typeKey);
  if (found) return lang === 'en' ? found.labelEn : found.labelAr;
  const hist = HISTORICAL_LEDGER_LABELS[typeKey];
  if (hist) return lang === 'en' ? hist.labelEn : hist.labelAr;
  return formatDisplayValue(typeKey, '—', lang);
}

export function triggerBlobDownload(blobData, filename) {
  const url = window.URL.createObjectURL(new Blob([blobData]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export function extractApiError(err, fallback = 'تعذر إتمام الطلب، يرجى المحاولة مرة أخرى') {
  const data = err?.response?.data;
  const msg = data?.message || err?.message;
  const code = data?.code;
  const details = data?.errors || data?.details;

  let baseMsg = msg || (code && ERROR_CODE_MESSAGES_AR[code]) || fallback;
  // Never show raw technical Mongoose/Mongo errors if an unexpected message slips through
  if (typeof baseMsg === 'string' && /CastError|E11000|ValidationError|MongooseError/i.test(baseMsg)) {
    baseMsg = (code && ERROR_CODE_MESSAGES_AR[code]) || fallback;
  }

  if (Array.isArray(details) && details.length > 0) {
    const detailMsgs = details.map((e) => e?.message || formatDisplayValue(e, '')).filter(Boolean);
    if (detailMsgs.length > 0) {
      return `${baseMsg} (${detailMsgs.join(' - ')})`.trim();
    }
  }
  return baseMsg;
}
