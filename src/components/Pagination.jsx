import { ChevronLeft, ChevronRight } from 'lucide-react';

export function paginateItems(items, page, pageSize) {
  if (!Array.isArray(items) || items.length === 0) return [];
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  return items.slice(start, start + pageSize);
}

export default function Pagination({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [3, 6, 9, 12],
}) {
  if (!totalItems || totalItems <= 0) {
    return null;
  }

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startItem = (safePage - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, safePage * pageSize);

  const getPageNumbers = () => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages = new Set([1, totalPages, safePage, safePage - 1, safePage + 1]);
    return Array.from(pages)
      .filter((p) => p >= 1 && p <= totalPages)
      .sort((a, b) => a - b);
  };

  const pageNumbers = getPageNumbers();

  return (
    <div className="bg-white rounded-2xl border border-[#DCE6F0] px-4 py-3 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-3 text-xs text-[#475569]">
        <span className="font-mono tabular-nums">
          Showing <strong className="text-[#14263A]">{startItem}</strong>–
          <strong className="text-[#14263A]">{endItem}</strong> of{' '}
          <strong className="text-[#14263A]">{totalItems}</strong>
        </span>

        {onPageSizeChange && (
          <label className="inline-flex items-center gap-1.5">
            <span>Per page:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                onPageSizeChange(Number(e.target.value));
                onPageChange(1);
              }}
              className="px-2 py-1 text-xs font-mono tabular-nums rounded-lg border border-[#DCE6F0] bg-[#F4F8FB] text-[#14263A] focus:outline-none focus:border-[#2B6CB0]"
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="flex items-center gap-1.5 self-end sm:self-auto">
        <button
          type="button"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#DCE6F0] text-xs font-semibold text-[#14263A] hover:bg-[#F4F8FB] disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          Prev
        </button>

        {pageNumbers.map((pageNum, idx) => {
          const prevNum = pageNumbers[idx - 1];
          const showEllipsis = prevNum && pageNum - prevNum > 1;
          return (
            <span key={pageNum} className="inline-flex items-center gap-1.5">
              {showEllipsis && <span className="px-1 text-xs text-[#64748B]">…</span>}
              <button
                type="button"
                onClick={() => onPageChange(pageNum)}
                className={`min-w-8 h-8 px-2 rounded-xl text-xs font-mono tabular-nums font-semibold transition-colors ${
                  pageNum === safePage
                    ? 'bg-[#1E7A3E] text-white'
                    : 'bg-[#F4F8FB] text-[#475569] hover:bg-[#EAF4EE] hover:text-[#1E7A3E]'
                }`}
              >
                {pageNum}
              </button>
            </span>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= totalPages}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#DCE6F0] text-xs font-semibold text-[#14263A] hover:bg-[#F4F8FB] disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap"
        >
          Next
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
