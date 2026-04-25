import { useState, useEffect, useRef, useCallback } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend } from 'recharts';
import { CircleNotch, Brain, CheckCircle, Info, MagnifyingGlass, WarningOctagon, ArrowRight } from '@phosphor-icons/react';
import api from '../api/axios';

const COLORS = ['#059669', '#94A3B8', '#E11D48'];



export default function Sentiment() {
  const [stockSymbol, setStockSymbol] = useState('BBCA');
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [suggestions, setSuggestions] = useState<{symbol: string, name: string}[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [demoStage, setDemoStage] = useState<string>('');
  const [error, setError] = useState('');

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node))
        setShowDropdown(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    handleAnalyze('BBCA');
  }, []);

  const handleSymbolInput = useCallback((val: string) => {
    setStockSymbol(val.toUpperCase());
    if (searchTimer.current) clearTimeout(searchTimer.current);
    if (!val.trim()) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }
    setLoadingSearch(true);
    searchTimer.current = setTimeout(async () => {
      try {
        const res = await api.get(`/stocks/search?q=${encodeURIComponent(val.trim())}`);
        setSuggestions(res.data);
        setShowDropdown(res.data.length > 0);
      } catch {
        setSuggestions([]);
        setShowDropdown(false);
      } finally {
        setLoadingSearch(false);
      }
    }, 350);
  }, []);

  const handleSelectSuggestion = (symbol: string) => {
    setStockSymbol(symbol);
    setSuggestions([]);
    setShowDropdown(false);
  };

  const submitAnalysis = () => {
    setShowDropdown(false);
    const symbolToAnalyze = suggestions.length > 0 ? suggestions[0].symbol : stockSymbol.trim().toUpperCase();
    setStockSymbol(symbolToAnalyze);
    handleAnalyze(symbolToAnalyze, true);
  };

  const handleAnalyze = async (symbolToAnalyze = stockSymbol, isDemo = false) => {
    if (!symbolToAnalyze) return;
    
    setLoadingAnalysis(true);
    setError('');
    setAnalysisResult(null);
    
    try {
      if (isDemo) {
        setDemoStage('Fetching market news...');
        await new Promise(r => setTimeout(r, 1200));
        setDemoStage('Applying Sastrawi text preprocessing...');
        await new Promise(r => setTimeout(r, 1200));
        setDemoStage('Running IndoBERT deep learning inference...');
        await new Promise(r => setTimeout(r, 1500));
        setDemoStage('Calculating aggregated probabilities...');
        await new Promise(r => setTimeout(r, 800));
      } else {
        setDemoStage('Analyzing...');
      }

      const res = await api.get(`/sentiment/analysis/${symbolToAnalyze}`);
      setAnalysisResult(res.data);
    } catch (err) {
      setError('Failed to reach NLP Engine.');
    } finally {
      setLoadingAnalysis(false);
      setDemoStage('');
    }
  };

  const sentimentData = analysisResult ? [
    { name: 'Positive', value: analysisResult.distribution.positive },
    { name: 'Neutral', value: analysisResult.distribution.neutral },
    { name: 'Negative', value: analysisResult.distribution.negative }
  ].filter(d => d.value > 0) : [];

  return (
    <div className="space-y-8 max-w-[1400px] mx-auto pb-10 p-3 sm:p-4 md:p-6">
      <div className="flex justify-between items-end animate-fade-in-up">
        <div>
          <h2 className="text-2xl sm:text-[28px] font-bold text-[#111827] tracking-tight">AI Sentiment Engine</h2>
          <p className="text-gray-500 text-[15px] mt-0.5">NLP capabilities demonstration</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Analysis Tool & Explainability */}
        <div className="space-y-6">
          <div className="p-6 rounded border border-stone-300 bg-white shadow-sm animate-fade-in-up animation-delay-100">
            <h3 className="text-[16px] font-semibold text-stone-950 mb-4">Stock Inference Request</h3>
            
            <div className="flex flex-col gap-3 mb-2">
              {/* Autocomplete Symbol Input */}
              <div className="relative" ref={dropdownRef}>
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <MagnifyingGlass size={18} weight="bold" className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
                    <input 
                      type="text" 
                      value={stockSymbol}
                      onChange={(e) => handleSymbolInput(e.target.value)}
                      onFocus={() => suggestions.length > 0 && setShowDropdown(true)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          submitAnalysis();
                        }
                      }}
                      className="w-full bg-stone-50 border border-stone-300 rounded px-3 py-2 pl-9 text-sm text-stone-950 transition-colors outline-none focus:bg-white focus:border-violet-500"
                      placeholder="Cari saham IDX... (e.g. BCA, BNI, Telkom)"
                      autoComplete="off"
                    />
                    {/* Dropdown */}
                    {(showDropdown && suggestions.length > 0) || loadingSearch ? (
                      <div className="absolute top-full left-0 right-0 mt-1.5 bg-white rounded shadow-lg border border-stone-200 overflow-hidden z-50 animate-slide-down">
                        {loadingSearch ? (
                          <div className="flex items-center gap-2 px-4 py-3 text-stone-400 text-[13px]">
                            <CircleNotch className="animate-spin" size={14} weight="bold" /> Mencari saham...
                          </div>
                        ) : suggestions.map((s) => (
                          <button
                            key={s.symbol}
                            type="button"
                            onClick={() => handleSelectSuggestion(s.symbol)}
                            className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-stone-50 transition-colors text-left group"
                          >
                            <div className="w-8 h-8 rounded bg-stone-200 flex items-center justify-center font-bold text-stone-600 text-xs shrink-0 group-hover:bg-violet-100 group-hover:text-violet-600 transition-colors">
                              {s.symbol[0]}
                            </div>
                            <div>
                              <p className="font-semibold text-[13px] text-stone-900 group-hover:text-violet-600">{s.symbol}</p>
                              <p className="text-[11px] text-stone-400">{s.name}</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                    <button 
                      onClick={submitAnalysis}
                      disabled={loadingAnalysis}
                      className="group relative flex justify-center w-full sm:w-auto items-center gap-2 px-6 py-2.5 rounded bg-stone-900 text-white text-[14px] font-bold transition-all duration-300 hover:bg-violet-600 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                    >
                      {loadingAnalysis ? (
                        <CircleNotch className="animate-spin" size={18} weight="bold" />
                      ) : (
                        <>
                          <span>Mulai Analisis</span>
                          <ArrowRight size={14} weight="bold" className="group-hover:translate-x-1 transition-transform" />
                        </>
                      )}
                    </button>
                </div>
              </div>
              
              {loadingAnalysis && demoStage && (
                <div className="flex items-center gap-2 text-[13px] font-medium px-1" style={{ color: '#5B4FDE' }}>
                  <CircleNotch className="animate-spin shrink-0" size={16} weight="bold" />
                  {demoStage}
                </div>
              )}
            </div>
            {error && (
              <div className="flex items-center gap-3 px-4 py-3.5 rounded-2xl mt-6 text-[13px] font-semibold bg-[#FFF1F2] text-[#E11D48] border border-[#FECDD3]/50 animate-shake">
                <WarningOctagon size={20} weight="duotone" className="shrink-0" />
                <div className="flex-1">
                  <p className="leading-tight">{error}</p>
                  <p className="text-[11px] opacity-70 mt-0.5 font-medium">NLP Engine is currently unreachable via port 8000.</p>
                </div>
              </div>
            )}
          </div>

          {analysisResult && !loadingAnalysis && (
            <div className="p-6 rounded border border-stone-300 bg-white shadow-sm flex flex-col justify-between animate-fade-in-up animation-delay-300">
              <div className="flex justify-between flex-wrap gap-4 items-start mb-6 border-b border-stone-100 pb-6">
                <div>
                  <p className="text-[11px] font-bold text-stone-400 uppercase tracking-widest mb-1.5">Model Outlook</p>
                  <p className={`text-[32px] font-bold tracking-tight leading-none ${
                    analysisResult.sentiment_summary === 'Positive' ? 'text-green-600' : 
                    analysisResult.sentiment_summary === 'Negative' ? 'text-red-600' : 
                    'text-stone-500'
                  }`}>
                    {analysisResult.sentiment_summary}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-bold text-stone-400 uppercase tracking-widest mb-1.5">Algorithm Verdict</p>
                  <div className={`mt-0.5 inline-block px-4 py-1 rounded text-[15px] font-bold border ${
                    analysisResult.recommendation === 'BUY' ? 'border-green-200 bg-green-50 text-green-700' : 
                    analysisResult.recommendation === 'SELL' ? 'border-red-200 bg-red-50 text-red-700' : 
                    'border-stone-200 bg-stone-100 text-stone-600'
                  }`}>
                    {analysisResult.recommendation}
                  </div>
                </div>
              </div>
              
              <div className="mb-6">
                <p className="text-[12px] font-bold text-stone-400 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                  <Brain size={18} weight="duotone" /> Explainability Panel
                </p>
                <div className="bg-stone-50 p-4 rounded border border-stone-200 space-y-3">
                  <div className="flex justify-between items-center text-[14px]">
                    <span className="text-stone-500">Model Used</span>
                    <span className="font-semibold text-stone-950">IndoBERT (Transformers)</span>
                  </div>
                  <div className="flex justify-between items-center text-[13.5px]">
                    <span className="text-stone-500">Confidence</span>
                    <span className="font-semibold text-stone-950">{(analysisResult.confidence_score * 100).toFixed(2)}%</span>
                  </div>
                  <div className="pt-3 border-t border-stone-200 flex gap-2">
                    <span className="text-green-700 bg-green-100 px-2 py-0.5 rounded font-semibold text-[11px]">
                      {analysisResult.distribution.positive} Pos
                    </span>
                    <span className="text-red-700 bg-red-100 px-2 py-0.5 rounded font-semibold text-[11px]">
                      {analysisResult.distribution.negative} Neg
                    </span>
                    <span className="text-stone-600 bg-stone-200 px-2 py-0.5 rounded font-semibold text-[11px]">
                      {analysisResult.distribution.neutral} Neu
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-[12px] font-bold text-stone-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                  <CheckCircle size={18} weight="duotone" /> Market Reasoning
                </p>
                <div className="text-stone-700 text-[14px] leading-relaxed bg-stone-50 p-4 rounded border border-stone-200">
                  {analysisResult.reasoning}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="p-6 rounded border border-stone-300 bg-white shadow-sm animate-fade-in-up animation-delay-200">
             <h3 className="text-[16px] font-semibold text-stone-950 mb-1">Live Sentiment Distribution</h3>
             <p className="text-[13px] text-stone-500 mb-4">Analyzing recent datasets for {analysisResult?.stock_symbol || stockSymbol}</p>
             
             <div className="w-full" style={{ height: 220 }}>
               {loadingAnalysis ? (
                 <div className="flex items-center justify-center h-full">
                   <CircleNotch className="animate-spin text-stone-300" size={32} weight="duotone" />
                 </div>
               ) : sentimentData.length > 0 ? (
                 <ResponsiveContainer width="100%" height="100%">
                   <PieChart>
                     <Pie
                       data={sentimentData}
                       cx="50%"
                       cy="50%"
                       innerRadius={60}
                       outerRadius={82}
                       paddingAngle={4}
                       dataKey="value"
                       stroke="none"
                       cornerRadius={6}
                     >
                       {sentimentData.map((entry, index) => {
                         const colorMap: Record<string, string> = { "Positive": COLORS[0], "Neutral": COLORS[1], "Negative": COLORS[2] };
                         return <Cell key={`cell-${index}`} fill={colorMap[entry.name]} />;
                       })}
                     </Pie>
                     <RechartsTooltip 
                       contentStyle={{ borderRadius: '4px', border: '1px solid rgba(0,0,0,0.1)', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -1px rgba(0,0,0,0.06)', fontWeight: '500', fontSize: '13px' }}
                     />
                     <Legend verticalAlign="middle" align="right" layout="vertical" iconType="circle" wrapperStyle={{ fontWeight: 600, fontSize: '13px', color: '#0c0a09' }} />
                   </PieChart>
                 </ResponsiveContainer>
               ) : (
                 <div className="flex items-center justify-center h-full text-stone-400 font-medium text-[14px]">
                   Run analysis to see distribution.
                 </div>
               )}
             </div>
          </div>

          <div className="p-6 rounded border border-stone-300 bg-white shadow-sm animate-fade-in-up animation-delay-400 flex flex-col h-[400px]">
            <h3 className="text-[16px] font-semibold text-stone-950 mb-4 flex items-center gap-2">
              <Info size={18} weight="duotone" className="text-violet-500" />
              Analyzed News Sources
            </h3>
            
            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-3">
              {loadingAnalysis ? (
                <div className="flex items-center justify-center h-full">
                  <CircleNotch className="animate-spin text-stone-300" size={32} weight="bold" />
                </div>
              ) : analysisResult?.analyzed_items?.length > 0 ? (
                [...analysisResult.analyzed_items]
                  .sort((a: any, b: any) => {
                    const order: Record<string, number> = { Positive: 0, Negative: 1, Neutral: 2 };
                    return (order[a.label] ?? 3) - (order[b.label] ?? 3);
                  })
                  .map((item: any, idx: number) => (
                  <div key={idx} className="bg-stone-50 hover:bg-stone-100 border border-stone-200 p-4 rounded transition-colors">
                    <div className="flex justify-between items-start gap-4 mb-2">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold tracking-widest uppercase ${
                        item.label === 'Positive' ? 'bg-green-100 text-green-700' :
                        item.label === 'Negative' ? 'bg-red-100 text-red-700' :
                        'bg-stone-200 text-stone-600'
                      }`}>
                        {item.label}
                      </span>
                      <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest whitespace-nowrap">
                        {item.source}
                      </span>
                    </div>
                    <p className="text-[13px] text-stone-800 leading-snug font-medium">
                      {item.text}
                    </p>
                    <div className="mt-3 flex items-center gap-2">
                      <div className="flex-1 h-1 bg-stone-200 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full ${
                            item.label === 'Positive' ? 'bg-green-600' :
                            item.label === 'Negative' ? 'bg-red-600' :
                            'bg-stone-400'
                          }`}
                          style={{ width: `${item.confidence * 100}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-bold text-stone-400">
                        {(item.confidence * 100).toFixed(1)}% Conf
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-stone-400 space-y-2">
                  <Info size={24} weight="duotone" />
                  <p className="text-[13px] font-medium">Belum ada data berita yang dianalisis.</p>
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
