import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

function formatEnumLabel(raw) {
  return String(raw || '')
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function downloadCallsPdfReport({ calls = [], orders = [], filterLabel = 'All Calls' }) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const orderMap = new Map((orders || []).map((o) => [o.orderId, o.customer]));

  // Deep Plum Velvet Header Banner
  doc.setFillColor(24, 13, 34);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 78, 'F');

  doc.setTextColor(253, 233, 201);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('Aura Skincare — Aria AI Voice Support Report', 28, 34);

  doc.setTextColor(216, 200, 224);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(
    `Filter: ${filterLabel}   |   Generated: ${new Date().toLocaleString()}   |   Total Calls: ${calls.length}`,
    28,
    56
  );

  const resolvedCount = calls.filter((c) => c.resolution_status === 'RESOLVED').length;
  const handoffCount = calls.filter((c) => c.handed_off_to_human).length;
  const resolvedPct = calls.length > 0 ? Math.round((resolvedCount / calls.length) * 100) : 0;

  // KPI Strip
  doc.setTextColor(35, 22, 48);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(
    `Summary:  Total Calls: ${calls.length}    |    Resolved: ${resolvedCount} (${resolvedPct}%)    |    Human Transfers: ${handoffCount}`,
    28,
    102
  );

  // Order ascending (CALL-0001, CALL-0002, ...) for clean report reading
  const orderedCalls = [...calls].sort((a, b) =>
    String(a.call_id || '').localeCompare(String(b.call_id || ''))
  );

  const rows = orderedCalls.map((c) => {
    const customerName =
      c.handoff?.customer ||
      (c.order_id && orderMap.get(c.order_id)) ||
      (c.customer_verified ? 'Verified Caller' : 'Guest Caller');
    const createdStr = c.created_at
      ? new Date(c.created_at).toLocaleString([], {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        })
      : '—';

    return [
      c.call_id || '—',
      createdStr,
      customerName,
      c.order_id || '—',
      formatEnumLabel(c.customer_intent || 'OTHER'),
      formatEnumLabel(c.resolution_status || 'UNRESOLVED'),
      c.language || 'English',
      `${c.duration_seconds ?? 0}s`,
      (c.tools_used || []).join(', ') || 'None',
      c.call_summary || ''
    ];
  });

  autoTable(doc, {
    startY: 118,
    margin: { left: 28, right: 28 },
    head: [
      ['Call ID', 'Time', 'Customer', 'Order', 'Intent', 'Status', 'Lang', 'Dur', 'Tools', 'Summary']
    ],
    body: rows.length > 0 ? rows : [['—', '—', 'No calls matching filter', '—', '—', '—', '—', '—', '—', '']],
    styles: {
      fontSize: 8.5,
      cellPadding: 5,
      textColor: [30, 20, 40],
      overflow: 'linebreak'
    },
    headStyles: {
      fillColor: [34, 18, 48],
      textColor: [253, 233, 201],
      fontStyle: 'bold'
    },
    alternateRowStyles: {
      fillColor: [250, 240, 235]
    },
    columnStyles: {
      0: { cellWidth: 56 },
      1: { cellWidth: 68 },
      2: { cellWidth: 74 },
      3: { cellWidth: 50 },
      4: { cellWidth: 84 },
      5: { cellWidth: 74 },
      6: { cellWidth: 46 },
      7: { cellWidth: 32 },
      8: { cellWidth: 82 },
      9: { cellWidth: 'auto' }
    }
  });

  const safeFilter = filterLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`aura-skincare-report-${safeFilter}.pdf`);
}
