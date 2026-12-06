import { CheckCircle2, Clock, XCircle } from 'lucide-react';

const STATUS_STYLE = {
  Requested: 'text-[#475569] bg-[#F4F8FB] border border-[#DCE6F0]',
  Accepted: 'text-[#2B6CB0] bg-[#EFF6FF] border border-[#2B6CB0]/25',
  'On the way': 'text-[#1D4ED8] bg-[#DBEAFE] border border-[#2B6CB0]/30',
  'In Progress': 'text-amber-800 bg-amber-50 border border-amber-200',
  Completed: 'text-[#1E7A3E] bg-[#EAF4EE] border border-[#1E7A3E]/25',
  Cancelled: 'text-red-700 bg-red-50 border border-red-200',
};

export function getStatusBadgeClass(status) {
  return STATUS_STYLE[status] || 'text-[#475569] bg-[#F4F8FB] border border-[#DCE6F0]';
}

export default function StatusTimeline({ statusHistory = [] }) {
  if (!statusHistory || statusHistory.length === 0) {
    return (
      <p className="text-xs text-[#475569] py-2">No status transitions recorded yet.</p>
    );
  }

  return (
    <ol className="space-y-3">
      {statusHistory.map((entry, idx) => {
        const isLast = idx === statusHistory.length - 1;
        const isCancelled = entry.status === 'Cancelled';
        const isCompleted = entry.status === 'Completed';

        return (
          <li key={entry._id || `${entry.status}-${idx}`} className="flex items-start gap-3">
            <div className="flex flex-col items-center mt-0.5">
              {isCancelled ? (
                <XCircle className="w-4 h-4 text-red-600 shrink-0" />
              ) : isCompleted ? (
                <CheckCircle2 className="w-4 h-4 text-[#1E7A3E] shrink-0" />
              ) : isLast ? (
                <CheckCircle2 className="w-4 h-4 text-[#2B6CB0] shrink-0" />
              ) : (
                <Clock className="w-4 h-4 text-[#64748B] shrink-0" />
              )}
              {!isLast && <div className="w-px h-6 bg-[#DCE6F0] my-1" />}
            </div>

            <div className="flex-1 min-w-0 pb-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#14263A]">{entry.status}</span>
                <span className="text-[11px] font-mono tabular-nums text-[#64748B]">
                  {entry.changedAt ? new Date(entry.changedAt).toLocaleString() : ''}
                </span>
              </div>
              {entry.note && (
                <p className="text-xs text-[#475569] mt-0.5">{entry.note}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
