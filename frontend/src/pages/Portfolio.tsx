import React, { useEffect, useState, useRef } from 'react';
import api from '../api/axios';
import { CircleNotch, Plus, X, Lightning, ChartPieSlice, MagnifyingGlass } from '@phosphor-icons/react';

// Stock suggestions are now fetched dynamically from the backend
// via GET /stocks/search?q={query} → Yahoo Finance .search() filtered to .JK
interface StockSuggestion {
  symbol: string;
  name: string;
}

interface PortfolioItem {
  id: number;
  stockSymbol: string;
  shares: number;
  avgBuyPrice: number;
}

export default function Portfolio() {
  const [portfolios, setPortfolios] = useState<PortfolioItem[]>([]);
  const [marketPrices, setMarketPrices] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ stockSymbol: '', shares: '', avgBuyPrice: '' });
  const [formError, setFormError] = useState('');
  const [lookupPrice, setLookupPrice] = useState<number | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<StockSuggestion[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const lookupTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [portRes, stocksRes] = await Promise.all([
        api.get('/portfolio'),
        api.get('/stocks')
      ]);
      setPortfolios(portRes.data);
      const priceMap: Record<string, number> = {};
      stocksRes.data.forEach((stock: any) => {
        priceMap[stock.symbol] = stock.price;
      });
      setMarketPrices(priceMap);
    } catch (err) {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleDelete = async (id: number) => {
    if (!window.confirm('Remove asset from portfolio?')) return;
    try {
      await api.delete(`/portfolio/${id}`);
      fetchData();
    } catch (err) {
      alert('Failed to delete item.');
    }
  };

  const fetchLivePrice = async (symbol: string) => {
    setLookupLoading(true);
    setLookupPrice(null);
    try {
      const res = await api.get('/stocks');
      const found = res.data.find((s: any) => s.symbol === symbol);
      if (found && found.price > 0) {
        setLookupPrice(found.price);
        setForm(f => ({ ...f, avgBuyPrice: found.price.toString() }));
      } else {
        setLookupPrice(-1);
      }
    } catch {} finally {
      setLookupLoading(false);
    }
  };

  const handleSymbolChange = (val: string) => {
    const raw = val.toUpperCase();
    setForm(f => ({ ...f, stockSymbol: raw }));
    setLookupPrice(null);
    if (lookupTimer.current) clearTimeout(lookupTimer.current);

    if (raw.length < 1) {
      setSuggestions([]);
      setShowDropdown(false);
      setSearchLoading(false);
      return;
    }

    // Debounce: wait 300ms after user stops typing before hitting the API
    setSearchLoading(true);
    lookupTimer.current = setTimeout(async () => {
      try {
        const res = await api.get(`/stocks/search?q=${encodeURIComponent(raw)}`);
        const results: StockSuggestion[] = res.data;
        setSuggestions(results);
        setShowDropdown(results.length > 0);
      } catch {
        setSuggestions([]);
        setShowDropdown(false);
      } finally {
        setSearchLoading(false);
      }
    }, 300);
  };

  const handleSelectSuggestion = (symbol: string) => {
    setForm(f => ({ ...f, stockSymbol: symbol }));
    setSuggestions([]);
    setShowDropdown(false);
    setSearchLoading(false);
    if (lookupTimer.current) clearTimeout(lookupTimer.current);
    fetchLivePrice(symbol);
  };

  const resetModal = () => {
    setShowModal(false);
    setFormError('');
    setLookupPrice(null);
    setSuggestions([]);
    setShowDropdown(false);
    setForm({ stockSymbol: '', shares: '', avgBuyPrice: '' });
  };

  const handleAddAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!form.stockSymbol.trim()) return setFormError('Ticker symbol is required.');
    if (!form.shares || Number(form.shares) <= 0) return setFormError('Shares must be greater than 0.');
    if (!form.avgBuyPrice || Number(form.avgBuyPrice) < 1) return setFormError('Average buy price must be at least Rp 1.');

    setSubmitting(true);
    try {
      await api.post('/portfolio', {
        stockSymbol: form.stockSymbol.trim().toUpperCase(),
        shares: Number(form.shares),
        avgBuyPrice: Number(form.avgBuyPrice),
      });
      resetModal();
      fetchData();
    } catch (err: any) {
      setFormError(err?.response?.data?.error || 'Failed to add asset. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Compute totals using real market prices
  const totalInvestment = portfolios.reduce((acc, item) => acc + item.shares * item.avgBuyPrice, 0);
  const totalCurrentValue = portfolios.reduce((acc, item) => {
    const price = marketPrices[item.stockSymbol] || item.avgBuyPrice;
    return acc + item.shares * price;
  }, 0);
  const unrealizedPL = totalCurrentValue - totalInvestment;
  const plPercent = totalInvestment > 0 ? (unrealizedPL / totalInvestment) * 100 : 0;

  if (loading) {
    return <div className="flex h-[80vh] items-center justify-center"><CircleNotch className="animate-spin text-gray-200" size={32} weight="bold" /></div>;
  }

  return (
    <>
      <div className="max-w-[1400px] mx-auto animate-fade-in-up min-h-[70vh] p-2 sm:p-4 md:p-6 w-full">
        {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-6 mt-2 pb-4 border-b border-stone-200">
        <div>
          <h2 className="text-2xl sm:text-[28px] font-bold text-stone-950 tracking-tight">Portfolio</h2>
          <p className="text-stone-500 text-[15px] mt-0.5">Manage your active investments</p>
        </div>
        <button onClick={() => setShowModal(true)} className="bg-stone-900 text-white px-4 py-2 w-full sm:w-auto rounded flex items-center justify-center gap-2 hover:bg-violet-600 transition-colors shadow-sm">
          <Plus size={18} weight="bold" />
          <span>Add Asset</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 mb-8">
        <div className="p-3 sm:p-4 rounded border border-stone-300 bg-white shadow-sm">
          <p className="text-xs sm:text-sm font-medium text-stone-500 mb-1 sm:mb-2">Total Investment</p>
          <p className="text-xl sm:text-2xl lg:text-3xl font-semibold text-stone-950">Rp {totalInvestment.toLocaleString()}</p>
        </div>
        <div className="p-3 sm:p-4 rounded border border-stone-300 bg-white shadow-sm">
          <p className="text-xs sm:text-sm font-medium text-stone-500 mb-1 sm:mb-2">Current Valuation</p>
          <p className="text-xl sm:text-2xl lg:text-3xl font-semibold text-stone-950">Rp {totalCurrentValue.toLocaleString()}</p>
          <p className="text-[10px] sm:text-xs text-stone-400 mt-1 sm:mt-2">Live market prices</p>
        </div>
        <div className="p-3 sm:p-4 rounded border border-stone-300 bg-white shadow-sm">
          <p className="text-xs sm:text-sm font-medium text-stone-500 mb-1 sm:mb-2">Unrealized P/L</p>
          <p className={`text-xl sm:text-2xl lg:text-3xl font-semibold ${unrealizedPL >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {unrealizedPL >= 0 ? '+' : ''}Rp {Math.abs(unrealizedPL).toLocaleString()}
          </p>
          <p className={`text-xs font-medium mt-2 ${unrealizedPL >= 0 ? 'text-green-600 bg-green-100 px-2 py-1 rounded inline-block' : 'text-red-600 bg-red-100 px-2 py-1 rounded inline-block'}`}>
            {unrealizedPL >= 0 ? '+' : ''}{plPercent.toFixed(2)}% overall
          </p>
        </div>
      </div>

      {/* Table */}
      <div className="p-0 rounded border border-stone-300 bg-white shadow-sm overflow-x-auto">
        <table className="min-w-full">
          <thead className="bg-stone-50 border-b border-stone-200">
            <tr>
              <th className="px-3 sm:px-6 py-4 text-left text-[12px] font-bold text-stone-500 uppercase tracking-widest">Symbol</th>
              <th className="px-3 sm:px-6 py-4 text-right text-[12px] font-bold text-stone-500 uppercase tracking-widest">Holdings</th>
              <th className="px-3 sm:px-6 py-4 text-right text-[12px] font-bold text-stone-500 uppercase tracking-widest">Current Price</th>
              <th className="px-3 sm:px-6 py-4 text-right text-[12px] font-bold text-stone-500 uppercase tracking-widest">Return</th>
              <th className="px-3 sm:px-6 py-4 text-center text-[12px] font-bold text-stone-500 uppercase tracking-widest">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200">
            {portfolios.map((item) => {
              const currentPrice = marketPrices[item.stockSymbol] || item.avgBuyPrice;
              const investment = item.shares * item.avgBuyPrice;
              const currentValue = item.shares * currentPrice;
              const pl = currentValue - investment;
              const plPct = (pl / investment) * 100;
              const isProfit = pl >= 0;
              const hasLivePrice = !!marketPrices[item.stockSymbol];

              return (
                <tr key={item.id} className="hover:bg-stone-50 transition-colors group">
                  <td className="px-3 sm:px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded bg-stone-200 flex items-center justify-center font-bold text-stone-600 text-sm">
                        {item.stockSymbol[0]}
                      </div>
                      <div>
                        <span className="font-semibold text-[15px] text-stone-900">{item.stockSymbol}</span>
                        {!hasLivePrice && (
                          <p className="text-[10px] text-stone-400">Using buy price (no live data)</p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-3 sm:px-6 py-4 text-right">
                    <p className="font-medium text-[15px] text-stone-900">{item.shares.toLocaleString()}</p>
                    <p className="text-[12px] text-stone-500">@ Rp {item.avgBuyPrice.toLocaleString()}</p>
                  </td>
                  <td className="px-3 sm:px-6 py-4 text-right">
                    <p className="font-semibold text-[15px] text-stone-900">Rp {currentPrice.toLocaleString()}</p>
                    <p className="text-[12px] text-stone-400">Total: Rp {(currentValue / 1000000).toFixed(1)}M</p>
                  </td>
                  <td className="px-3 sm:px-6 py-4 text-right">
                    <div className="flex justify-end">
                      <div className={`px-3 py-1 rounded text-[12px] font-bold ${isProfit ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {isProfit ? '+' : ''}Rp {Math.abs(pl).toLocaleString()}
                      </div>
                    </div>
                    <p className={`text-[11px] text-right mt-1 font-medium ${isProfit ? 'text-green-600' : 'text-red-600'}`}>
                      {isProfit ? '+' : ''}{plPct.toFixed(2)}%
                    </p>
                  </td>
                  <td className="px-3 sm:px-6 py-4 text-center">
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="text-[13px] font-medium text-stone-400 hover:text-red-600 bg-transparent hover:bg-red-50 px-3 py-1.5 rounded transition-colors opacity-0 group-hover:opacity-100"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              );
            })}
            {portfolios.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-20 text-center bg-stone-50">
                  <div className="flex flex-col items-center">
                    <div className="w-16 h-16 bg-stone-200 rounded flex items-center justify-center text-stone-400 mb-4">
                      <ChartPieSlice size={32} weight="duotone" />
                    </div>
                    <p className="text-[15px] text-stone-500 font-medium">Belum ada aset terdaftar.</p>
                    <p className="text-[12px] text-stone-400 mt-1">Klik tombol "Add Asset" untuk mulai membangun portofolio.</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>

      {/* Add Asset Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-stone-950/20 backdrop-blur-sm transition-opacity" onClick={resetModal}></div>
          
          {/* Modal Panel */}
          <div className="bg-white rounded shadow-lg border border-stone-200 w-full max-w-md p-7 pt-8 pb-8 flex flex-col relative animate-zoom-in z-10">
            <button onClick={resetModal} className="absolute top-5 right-5 w-8 h-8 flex items-center justify-center rounded bg-stone-100 text-stone-500 hover:bg-stone-200 hover:text-stone-900 transition-colors">
              <X size={16} weight="bold" />
            </button>

            <div className="mb-6">
              <h3 className="text-[22px] font-bold text-stone-950 tracking-tight">Add New Asset</h3>
              <p className="text-[14px] text-stone-500 mt-1">Search IDX stocks, live price will automatically fill.</p>
            </div>

            <form onSubmit={handleAddAsset} className="space-y-6 flex-1">
              {/* Symbol Input with Autocomplete Dropdown */}
              <div>
                <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-widest mb-2 ml-1">Stock Symbol</label>
                <div className="relative" ref={dropdownRef}>
                  <input
                    type="text"
                    placeholder="Ketik nama/kode saham... (e.g. BNI, BCA, Telkom)"
                    className="w-full bg-stone-50 border border-stone-300 rounded px-3 py-2 pr-10 text-sm text-stone-950 transition-colors outline-none focus:bg-white focus:border-violet-500"
                    value={form.stockSymbol}
                    onChange={e => handleSymbolChange(e.target.value)}
                    onFocus={() => suggestions.length > 0 && setShowDropdown(true)}
                    autoComplete="off"
                  />
                  {/* Search spinner (debounce in progress) or price-lookup spinner */}
                  {(searchLoading || lookupLoading) && (
                    <CircleNotch size={18} className="animate-spin absolute right-3 top-1/2 -translate-y-1/2 text-violet-500" weight="bold" />
                  )}
                  {!searchLoading && !lookupLoading && form.stockSymbol.length > 0 && (
                    <MagnifyingGlass size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-300" />
                  )}

                  {/* Dropdown suggestions */}
                  {showDropdown && suggestions.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded shadow-lg border border-stone-200 overflow-hidden z-50">
                      {suggestions.map(({ symbol: sym, name }) => (
                        <button
                          key={sym}
                          type="button"
                          onClick={() => handleSelectSuggestion(sym)}
                          className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-stone-50 transition-colors text-left group"
                        >
                          <div className="w-8 h-8 rounded bg-stone-200 flex items-center justify-center font-bold text-stone-600 text-xs shrink-0 group-hover:bg-violet-100 group-hover:text-violet-600 transition-colors">
                            {sym[0]}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-[14px] text-stone-900 group-hover:text-violet-600 transition-colors truncate">{sym}</p>
                            <p className="text-[12px] text-stone-400 truncate">{name}</p>
                          </div>
                          {marketPrices[sym] && (
                            <span className="ml-auto text-[12px] font-medium text-green-600 shrink-0">
                              Rp {marketPrices[sym].toLocaleString()}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {lookupPrice !== null && lookupPrice > 0 && (
                  <p className="text-[12px] text-green-600 font-medium mt-1 flex items-center gap-1">
                    <Lightning size={14} weight="duotone" /> Harga pasar saat ini: Rp {lookupPrice.toLocaleString()} — auto-terisi di bawah
                  </p>
                )}
                {lookupPrice === -1 && !lookupLoading && (
                  <p className="text-[12px] text-amber-500 font-medium mt-1">
                    ⚠ Harga live tidak tersedia. Masukkan harga beli manual.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-widest mb-2 ml-1">Shares (Lembar)</label>
                  <input
                    type="number"
                    placeholder="e.g. 100"
                    className="w-full bg-stone-50 border border-stone-300 rounded px-3 py-2 text-sm text-stone-950 transition-colors outline-none focus:bg-white focus:border-violet-500"
                    value={form.shares}
                    onChange={e => setForm(f => ({ ...f, shares: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-widest mb-2 ml-1">Buy Price (Rp)</label>
                  <input
                    type="number"
                    placeholder="e.g. 9500"
                    className="w-full bg-stone-50 border border-stone-300 rounded px-3 py-2 text-sm text-stone-950 transition-colors outline-none focus:bg-white focus:border-violet-500"
                    value={form.avgBuyPrice}
                    onChange={e => setForm(f => ({ ...f, avgBuyPrice: e.target.value }))}
                  />
                </div>
              </div>

              {formError && (
                <div className="text-red-600 bg-red-50 px-4 py-3 rounded text-[13px] font-medium mt-4 border border-red-200">{formError}</div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-stone-900 text-white rounded flex justify-center items-center py-3 mt-6 hover:bg-violet-600 transition-colors shadow-sm font-medium"
              >
                {submitting ? <CircleNotch className="animate-spin" size={20} weight="bold" /> : 'Save Position'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
