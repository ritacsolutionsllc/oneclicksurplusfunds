import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';
import { format } from 'date-fns';

const ACTIVE_STATUSES = ['intake', 'researching', 'outreach', 'packet_prep', 'submitted', 'awaiting_response', 'approved'];

function escapeCsv(val) {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildCsv(claims) {
  const headers = [
    'Owner Name', 'County', 'State', 'Status', 'Surplus Amount',
    'Sale Date', 'Deadline Date', 'Score', 'Source',
    'Parcel ID', 'Address', 'Notes', 'Created Date', 'Workspace Link',
  ];

  const appBase = window.location.origin;

  const rows = claims.map((c) => [
    c.owner_name,
    c.county_name,
    c.state,
    c.status,
    c.surplus_amount,
    c.sale_date,
    c.deadline_date,
    c.score,
    c.source,
    c.parcel_id || c.parcel_number,
    c.address || c.property_addr,
    c.notes,
    c.created_date ? format(new Date(c.created_date), 'yyyy-MM-dd') : '',
    `${appBase}/workspace/${c.id}`,
  ].map(escapeCsv));

  return [headers.map(escapeCsv).join(','), ...rows.map(r => r.join(','))].join('\n');
}

export default function ExportClaimsButton({ claims = [], filterActive = false }) {
  const [loading, setLoading] = useState(false);

  function handleExport() {
    setLoading(true);
    try {
      const toExport = filterActive ? claims.filter(c => ACTIVE_STATUSES.includes(c.status)) : claims;
      const csv = buildCsv(toExport);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `claims-export-${format(new Date(), 'yyyy-MM-dd')}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button variant="outline" size="sm" onClick={handleExport} disabled={loading || claims.length === 0}>
      <Download className="w-4 h-4 mr-1.5" />
      Export CSV
    </Button>
  );
}