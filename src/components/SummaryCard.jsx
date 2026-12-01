import React from 'react';

export default function SummaryCard({ label, value, sub, icon: Icon, tone = 'primary', mono = true }) {
  return (
    <div className="amana-kpi-card">
      <div className="d-flex align-items-start justify-content-between gap-2">
        <div className="amana-kpi-label">{label}</div>
        {Icon && (
          <span className={`text-${tone}`} style={{ opacity: 0.85 }}>
            <Icon size={18} />
          </span>
        )}
      </div>
      <div className={`amana-kpi-value ${mono ? 'tabular-nums' : ''}`}>{value}</div>
      {sub && <div className="amana-kpi-sub">{sub}</div>}
    </div>
  );
}
