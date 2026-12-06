import { HelpCircle, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import api, { getErrorMessage } from '../api/axios.js';
import Pagination, { paginateItems } from './Pagination.jsx';

const FAQ_CATEGORIES = ['All', 'General', 'Booking', 'Wallet', 'Provider', 'Safety'];

export default function PoliciesFaqTab() {
  const [faqs, setFaqs] = useState([]);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);

  useEffect(() => {
    let active = true;
    async function loadFaqs() {
      setLoading(true);
      setError('');
      try {
        const params = {};
        if (category !== 'All') params.category = category;
        if (search.trim()) params.search = search.trim();
        const { data } = await api.get('/faqs', { params });
        if (active) {
          setFaqs(data.faqs || []);
        }
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Failed to load FAQs.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadFaqs();
    return () => {
      active = false;
    };
  }, [category, search]);

  useEffect(() => {
    setPage(1);
  }, [category, search]);

  const paginatedFaqs = useMemo(
    () => paginateItems(faqs, page, pageSize),
    [faqs, page, pageSize]
  );

  return (
    <div className="space-y-6">
      {/* Filter Header */}
      <div className="bg-white rounded-2xl border border-[#DCE6F0] p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {FAQ_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                category === cat
                  ? 'bg-[#1E7A3E] text-white'
                  : 'bg-[#F4F8FB] text-[#475569] hover:bg-[#EAF4EE] hover:text-[#1E7A3E]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search policies or FAQs..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-[#DCE6F0] bg-[#F4F8FB] focus:outline-none focus:border-[#2B6CB0]"
          />
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-32 bg-white/70 rounded-2xl border border-[#DCE6F0] animate-pulse"
            />
          ))}
        </div>
      ) : faqs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#DCE6F0] p-10 text-center">
          <HelpCircle className="w-8 h-8 text-[#64748B] mx-auto mb-2" />
          <p className="text-sm font-semibold text-[#14263A]">No matching policies found</p>
          <p className="text-xs text-[#475569] mt-1">
            Try switching category filters or clearing your search query.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {paginatedFaqs.map((faq) => (
              <article
                key={faq._id}
                className="gsap-card bg-white rounded-2xl border border-[#DCE6F0] p-5 shadow-sm"
              >
                <p className="text-xs font-semibold text-[#2B6CB0] mb-1.5">{faq.category}</p>
                <h3 className="font-display text-base font-bold text-[#14263A]">{faq.question}</h3>
                <p className="text-sm text-[#475569] mt-2 leading-relaxed">{faq.answer}</p>
              </article>
            ))}
          </div>

          <Pagination
            currentPage={page}
            totalItems={faqs.length}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            pageSizeOptions={[4, 6, 10, 12]}
          />
        </>
      )}
    </div>
  );
}
