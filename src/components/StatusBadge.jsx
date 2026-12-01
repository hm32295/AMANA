import React from 'react';
import { getStatusMeta } from '../utils/formatters';
import { useI18n } from '../context/I18nContext';

export default function StatusBadge({ status, group = 'disbursement', customLabel, customTone }) {
  const { lang } = useI18n();
  const meta = customLabel
    ? { label: customLabel, tone: customTone || 'muted' }
    : getStatusMeta(status, group, lang);

  return (
    <span className={`amana-status-text tone-${meta.tone}`}>
      <span className="amana-status-dot" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}
