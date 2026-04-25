import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { MagnifyingGlass, ChartLineUp, Brain, ArrowSquareUpRight, Stack, CircleNotch, ArrowsClockwise, Info, Article, ChartPieSlice, TrendUp, Plus } from '@phosphor-icons/react';



const TABS = ['Overview', 'Company Profile'];

export default function Dashboard() {
  const [greeting, setGreeting] = useState('');
  const [user, setUser] = useState<{name: string}>({ name: 'Guest' });
  const [searchInput, setSearchInput] = useState('');
  const [selectedStock, setSelectedStock] = useState('BBCA');
  const [activeTab, setActiveTab] = useState('Overview');
  const [suggestions, setSuggestions] = useState<{symbol: string, name: string}[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const dropdownRef = React.useRef<HTMLFormElement>(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [marketStatus, setMarketStatus] = useState('OPEN');
  
  const [portfolioData, setPortfolioData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Fundamentals State
  const [fundamentalData, setFundamentalData] = useState<any>(null);
  const [loadingFundamentals, setLoadingFundamentals] = useState(false);

  // Top Stocks & News State
  const [topStocks, setTopStocks] = useState<any[]>([]);
  const [newsFeed, setNewsFeed] = useState<any[]>([]);
  const [loadingNews, setLoadingNews] = useState(false);

  useEffect(() => {
    const d = new Date();
    const hour = d.getHours();
    const mins = d.getMinutes();
    
    if (hour < 11) setGreeting('Good morning');
    else if (hour < 15) setGreeting('Good afternoon');
    else if (hour < 18) setGreeting('Good evening');
    else setGreeting('Good night');

    const localUser = localStorage.getItem('user');
    if (localUser) setUser(JSON.parse(localUser));

    // Valid IDX Trading Hours Check
    const isWeekend = d.getDay() === 0 || d.getDay() === 6;
    if (isWeekend) {
      setMarketStatus('CLOSED');
    } else {
      const timeVal = hour + mins/60;
      if (timeVal < 9 || timeVal >= 16) {
        setMarketStatus('CLOSED');
      } else if (timeVal >= 12 && timeVal < 13.5) {
        setMarketStatus('ISTIRAHAT');
      } else {
        setMarketStatus('OPEN');
      }
    }
    
    fetchPortfolioData();
    fetchTopStocks();

    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node))
        setShowDropdown(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    fetchAnalysis(selectedStock);
    fetchFundamentals(selectedStock);
    fetchNews(selectedStock);
  }, [selectedStock]);

  const fetchPortfolioData = async () => {
    try {
      setLoading(true);
      const portRes = await api.get('/portfolio');
      setPortfolioData(portRes.data);
    } catch (err) {} finally {
      setLoading(false);
    }
  };

  const fetchTopStocks = async () => {
    try {
      const res = await api.get('/stocks');
      setTopStocks(res.data);
    } catch (err) {}
  };

  const fetchAnalysis = async (symbol: string) => {
    setLoadingAnalysis(true);
    try {
      const res = await api.get(`/sentiment/analysis/${symbol}`);
      setAnalysisResult(res.data);
    } catch (err) {
      setAnalysisResult({ error: true });
    } finally {
      setLoadingAnalysis(false);
    }
  };

  const fetchFundamentals = async (symbol: string) => {
    setLoadingFundamentals(true);
    try {
      const res = await api.get(`/stocks/fundamentals/${symbol}`);
      setFundamentalData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingFundamentals(false);
    }
  };

  const fetchNews = async (symbol: string) => {
    setLoadingNews(true);
    try {
      const res = await api.get(`/news/${symbol}`);
      setNewsFeed(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingNews(false);
    }
  };

  const handleSearchInput = useCallback((val: string) => {
    setSearchInput(val);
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
    setSelectedStock(symbol);
    setSearchInput('');
    setSuggestions([]);
    setShowDropdown(false);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      if (suggestions.length > 0) {
        setSelectedStock(suggestions[0].symbol);
      } else {
        // Treat raw input as direct ticker
        setSelectedStock(searchInput.trim().toUpperCase());
      }
      setSearchInput('');
      setShowDropdown(false);
    }
  };

  if (loading) {
    return <div className="flex h-[80vh] items-center justify-center"><CircleNotch className="animate-spin text-gray-300" size={32} weight="bold" /></div>;
  }

  const totalInvestment = portfolioData.reduce((acc: number, item: any) => acc + (item.shares * item.avgBuyPrice), 0);
  
  // Use real-time market prices from Yahoo Finance (via topStocks)
  const totalCurrentValue = portfolioData.reduce((acc: number, item: any) => {
    const marketStock = topStocks.find((s: any) => s.symbol === item.stockSymbol);
    const currentPrice = marketStock?.price || item.avgBuyPrice;
    return acc + (item.shares * currentPrice);
  }, 0);
  const unrealizedPL = totalCurrentValue - totalInvestment;
  const plPercent = totalInvestment > 0 ? (unrealizedPL / totalInvestment) * 100 : 0;

  const currentStockInfo = topStocks.find((s: any) => s.symbol === selectedStock) || { symbol: selectedStock, price: 0, change: 0, changePercent: 0, name: '-' };

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto p-4 md:p-6">
      
      {/* HEADER SECTION */}
      <div className="border-b px-4 mb-4 mt-2 pb-4 border-stone-200 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-transparent animate-fade-in-up">
        <div>
          <h1 className="text-[28px] font-bold text-stone-950 tracking-tight">
            {greeting}, <span className="text-violet-500">{user.name.split(' ')[0]}</span>
          </h1>
          <p className="text-stone-500 text-[15px] mt-0.5">Here's your intelligent market summary.</p>
        </div>
        <div className="flex w-full lg:w-auto items-center gap-4">
          <form onSubmit={handleSearch} className="relative w-full lg:w-72" ref={dropdownRef}>
            <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" size={18} weight="bold" />
            <input 
              type="text" 
              placeholder="Search ticker… (e.g. BCA, Telkom)"
              className="w-full bg-stone-100 border border-stone-300 rounded px-3 py-2 pl-9 text-sm text-stone-950 transition-colors outline-none focus:bg-white focus:border-violet-500"
              value={searchInput}
              onChange={(e) => handleSearchInput(e.target.value)}
              onFocus={() => suggestions.length > 0 && setShowDropdown(true)}
              autoComplete="off"
            />
            {(showDropdown && suggestions.length > 0) || loadingSearch ? (
              <div className="absolute top-full left-0 right-0 mt-1.5 bg-white rounded shadow border border-stone-200 overflow-hidden z-[200] animate-slide-down">
                {loadingSearch ? (
                  <div className="flex items-center gap-2 px-4 py-3 text-stone-400 text-[13px]">
                    <CircleNotch className="animate-spin" size={14} weight="bold" /> Mencari...
                  </div>
                ) : suggestions.map((s) => (
                  <button
                    key={s.symbol}
                    type="button"
                    onClick={() => handleSelectSuggestion(s.symbol)}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-stone-100 transition-colors text-left group"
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
          </form>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: OVERVIEW, STOCKS & NEWS */}
        <div className="xl:col-span-3 space-y-6 flex flex-col">
          
          <div className="p-4 rounded border border-stone-300 bg-white animate-fade-in-up animation-delay-100">
             <div className="flex justify-between items-center mb-5">
                 <h3 className="font-bold text-[14px] flex items-center gap-2 text-stone-500 uppercase tracking-widest">
                   <ChartLineUp size={18} weight="duotone" className="text-violet-500" /> Status Bursa
                 </h3>
               <div className="flex items-center gap-1.5">
                 <div className={`w-2 h-2 rounded-full ${marketStatus === 'OPEN' ? 'bg-green-600 animate-pulse' : marketStatus === 'ISTIRAHAT' ? 'bg-amber-500 animate-pulse' : 'bg-stone-400'}`}></div>
                 <span className="text-[11px] font-bold tracking-widest text-stone-500">{marketStatus}</span>
               </div>
             </div>
             <div>
               <div className="flex items-end gap-3">
                 <p className="text-[32px] font-bold text-stone-950 tracking-tight leading-none">IDX Jakarta</p>
               </div>
             </div>
          </div>

          <div className="p-4 rounded border border-stone-300 bg-white flex flex-col h-[320px] animate-fade-in-up animation-delay-200">
             <h3 className="text-sm font-semibold mb-4 text-stone-500">Top Actives & Portfolio</h3>
             <div className="flex-1 overflow-y-auto pr-1 space-y-1 custom-scrollbar">
               {topStocks.map((stock) => (
                 <div 
                   key={stock.symbol} 
                   onClick={() => setSelectedStock(stock.symbol)}
                   className={`p-2.5 rounded cursor-pointer transition-all flex justify-between items-center ${selectedStock === stock.symbol ? 'bg-stone-100 border border-stone-200' : 'hover:bg-stone-50 border border-transparent'}`}
                 >
                   <div className="min-w-0 pr-3">
                     <p className={`font-semibold text-[15px] ${selectedStock === stock.symbol ? 'text-violet-600' : 'text-stone-900'}`}>{stock.symbol}</p>
                     <p className="text-[11px] text-stone-500 truncate max-w-[100px]">{stock.name}</p>
                   </div>
                   <div className="text-right">
                     <p className="font-bold text-[14px] text-stone-900">Rp {stock.price.toLocaleString()}</p>
                     <p className={`text-[12px] font-medium flex items-center justify-end ${stock.change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                         {stock.change >= 0 ? <ArrowSquareUpRight size={14} weight="fill" className="mr-0.5" /> : null}
                         {stock.change >= 0 ? '+' : ''}{stock.changePercent?.toFixed(2)}%
                     </p>
                   </div>
                 </div>
               ))}
               {topStocks.length === 0 && <div className="text-stone-400 text-sm text-center mt-4">Memuat saham...</div>}
             </div>
          </div>

          <div className="p-4 rounded border border-stone-300 bg-white flex flex-col h-[320px] animate-fade-in-up animation-delay-300">
             <div className="flex justify-between items-center mb-4">
               <h3 className="text-sm font-semibold text-stone-500 flex items-center gap-2">
                 <Article size={18} weight="duotone" className="text-violet-500" />
                 News
                 <span className="inline-flex items-center px-2 py-0.5 rounded bg-stone-100 text-violet-600 border border-stone-200 text-[11px] font-bold">
                   {selectedStock}
                 </span>
               </h3>
               <button
                 onClick={() => fetchNews(selectedStock)}
                 className="text-stone-400 hover:text-violet-500 transition-colors p-1"
                 title="Refresh news"
               >
                  <ArrowsClockwise size={16} weight="bold" className={loadingNews ? 'animate-spin text-violet-500' : ''} />
               </button>
             </div>
             <div className="flex-1 overflow-y-auto pr-1 space-y-4 custom-scrollbar">
               {loadingNews ? (
                   <div className="flex justify-center items-center h-full"><CircleNotch className="animate-spin text-stone-300" size={28} weight="bold" /></div>
               ) : (
                 newsFeed.map((news) => (
                   <a href={news.link} target="_blank" rel="noreferrer" key={news.id} className="block group">
                     <p className="text-[13px] font-medium text-stone-800 leading-snug group-hover:text-violet-600 transition-colors line-clamp-3 mb-1">
                       {news.title}
                     </p>
                     <div className="flex justify-between items-center text-[11px] text-stone-500 font-medium">
                       <span>{news.source}</span>
                       <span>{new Date(news.date).toLocaleDateString()}</span>
                     </div>
                   </a>
                 ))
               )}
               {!loadingNews && newsFeed.length === 0 && <p className="text-stone-400 text-sm">Belum ada berita terkait.</p>}
             </div>
          </div>
        </div>

        {/* MAIN COLUMN */}
        <div className="xl:col-span-9 space-y-6">
          
          {portfolioData.length === 0 ? (
            <div className="p-4 rounded border border-stone-300 px-5 py-4 flex items-center gap-4 animate-fade-in-up animation-delay-100 bg-white shadow-sm">
              <div className="w-10 h-10 shrink-0 bg-violet-600 rounded-lg flex items-center justify-center text-white shadow">
                <ChartPieSlice size={20} weight="duotone" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[14px] font-bold text-stone-950 leading-tight">Portofolio belum ada</p>
                <p className="text-[12px] text-stone-500 mt-0.5 truncate">Tambahkan saham untuk memantau valuasi & sentimen secara real-time.</p>
              </div>
              <Link
                to="/portfolio"
                className="shrink-0 flex items-center gap-1.5 px-4 py-2 rounded bg-stone-900 text-white text-[13px] font-bold transition-all hover:bg-violet-600 hover:shadow-md active:scale-[0.98]"
              >
                <Plus size={14} weight="bold" />
                Tambah Saham
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fade-in-up animation-delay-100">
              <div className="p-4 rounded border border-stone-300 bg-white shadow-sm">
                <p className="text-sm text-stone-500 mb-2">Active Assets</p>
                <p className="text-3xl font-semibold text-stone-950">{portfolioData.length} Assets</p>
                <p className="text-xs text-stone-500 mt-2">Diversity check</p>
              </div>
              <div className="p-4 rounded border border-stone-300 bg-white shadow-sm">
                <p className="text-sm text-stone-500 mb-2">Unrealized P/L</p>
                <p className={`text-3xl font-semibold ${unrealizedPL >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {unrealizedPL >= 0 ? '+' : ''}Rp {Math.abs(unrealizedPL).toLocaleString()}
                </p>
                <p className={`text-xs font-medium mt-2 ${unrealizedPL >= 0 ? 'text-green-600 bg-green-100 px-2 py-1 rounded inline-block' : 'text-red-600 bg-red-100 px-2 py-1 rounded inline-block'}`}>
                  {unrealizedPL >= 0 ? '+' : ''}{plPercent.toFixed(2)}% overall
                </p>
              </div>
              <div className="p-4 rounded border border-stone-300 bg-white shadow-sm">
                <p className="text-sm text-stone-500 mb-2">Current Valuation</p>
                <p className="text-3xl font-semibold text-stone-950">Rp {totalCurrentValue.toLocaleString()}</p>
                <p className="text-xs text-stone-500 mt-2">Live market prices</p>
              </div>
            </div>
          )}

          <div className="p-4 rounded border border-stone-300 bg-white shadow-sm overflow-hidden h-[420px] flex flex-col animate-fade-in-up animation-delay-200">
             <div className="flex justify-between items-start mb-6">
                  <div>
                    <h2 className="text-xl font-bold text-stone-950 flex items-center gap-2">
                       {currentStockInfo.symbol} <span className="text-[11px] text-stone-500 font-medium px-2 py-0.5 border border-stone-200 rounded">LIVE</span>
                    </h2>
                    <p className="text-[13px] text-stone-500 mt-0.5">{currentStockInfo.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-stone-950 tracking-tight">Rp {currentStockInfo.price.toLocaleString()}</p>
                    <p className={`text-[13px] font-medium ${currentStockInfo.change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {currentStockInfo.change >= 0 ? '+' : ''}{currentStockInfo.changePercent.toFixed(2)}%
                    </p>
                  </div>
             </div>
             
             <div className="flex-1 min-h-[0]">
               <iframe 
                src={`https://s.tradingview.com/widgetembed/?symbol=IDX:${selectedStock}&interval=D&hidesidetoolbar=1&symboledit=1&saveimage=1&toolbarbg=f1f3f6&studies=%5B%5D&theme=light&style=1&timezone=Asia%2FJakarta&studies_overrides=%7B%7D&overrides=%7B%7D&enabled_features=%5B%5D&disabled_features=%5B%5D&locale=en`} 
                width="100%" 
                height="100%" 
                frameBorder="0" 
                className="rounded border border-stone-200 overflow-hidden"
                allowTransparency={true} 
                scrolling="no" 
                allowFullScreen
              />
             </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in-up animation-delay-300">
            
            {/* AI Recommendation Panel */}
            <div className="lg:col-span-1 p-4 rounded border border-stone-300 bg-white shadow-sm flex flex-col relative overflow-hidden">
               <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-violet-500 to-green-600"></div>
               <div className="flex justify-between items-center mb-6">
                 <h3 className="text-[16px] font-bold text-stone-950 flex items-center gap-2">
                   <Brain size={18} weight="duotone" className="text-violet-500" /> Quant Analysis
                 </h3>
                 <div className="flex items-center gap-2">
                    <div className="h-px w-8 bg-stone-200"></div>
                    <span className="text-[11px] font-bold text-stone-500 uppercase tracking-widest">Model Results</span>
                 </div>
              </div>
               
               {loadingAnalysis ? (
                 <div className="flex-1 flex flex-col items-center justify-center space-y-3">
                   <CircleNotch className="animate-spin text-stone-300" size={28} weight="bold" />
                 </div>
               ) : analysisResult && !analysisResult.error ? (
                 <div className="flex flex-col h-full">
                   <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                     <div className="space-y-1">
                       <p className="text-stone-500 text-[11px] font-bold uppercase tracking-widest">Verdict</p>
                       <p className={`text-[28px] font-bold tracking-tight ${
                         analysisResult.recommendation === 'BUY' ? 'text-green-600' : 
                         analysisResult.recommendation === 'SELL' ? 'text-red-600' : 'text-stone-700'
                       }`}>
                         {analysisResult.recommendation}
                       </p>
                     </div>
                     <div className="space-y-1">
                       <p className="text-stone-500 text-[11px] font-bold uppercase tracking-widest">Confidence Score</p>
                       <div className="flex items-baseline gap-1">
                           <p className="text-2xl font-semibold text-stone-950">{(analysisResult.confidence_score * 100).toFixed(0)}<span className="text-lg text-stone-500">%</span></p>
                       </div>
                     </div>
                   </div>
                   
                   <div className="flex-1 mt-6">
                     <div className="bg-stone-50 p-4 rounded border border-stone-200">
                       <div className="flex justify-between items-center text-[13px] mb-2">
                         <span className="text-stone-500">Pipeline Status</span>
                         <div className="flex items-center gap-2 text-violet-600 font-bold tracking-tight">
                           <div className="w-1.5 h-1.5 rounded-full bg-violet-600 animate-pulse"></div> IndoBERT Processing
                         </div>
                       </div>
                       <p className="text-[13px] text-stone-600 leading-relaxed">
                         {analysisResult.reasoning || "NLP mapping suggests balanced outlook."}
                       </p>
                     </div>
                   </div>
                 </div>
               ) : (
                  <div className="h-full flex flex-col justify-center items-center">
                    <p className="text-sm text-stone-400 text-center mb-2">Analysis unavailable</p>
                    <p className="text-[10px] text-stone-400 text-center max-w-[150px]">Please ensure Python NLP Engine is running on port 8000.</p>
                  </div>
               )}
            </div>

            {/* Financial Details Tabs */}
            <div className="lg:col-span-2 p-4 rounded border border-stone-300 bg-white shadow-sm flex flex-col">
               <div className="flex px-2 pt-2 border-b border-stone-200 overflow-x-auto hide-scroll-arrows">
                 {TABS.map(tab => (
                   <button 
                     key={tab}
                     onClick={() => setActiveTab(tab)}
                     className={`px-4 py-3 text-[14px] font-medium transition-colors relative ${activeTab === tab ? 'text-stone-950' : 'text-stone-500 hover:text-stone-700'}`}
                   >
                     {tab}
                     {activeTab === tab && <div className="absolute bottom-0 left-0 w-full h-[2px] bg-violet-500 rounded-t-full"></div>}
                   </button>
                 ))}
               </div>
               
               <div className="flex-1 overflow-y-auto custom-scrollbar p-5 relative min-h-[220px]">
                 {activeTab === 'Overview' && (
                   <div className="animate-fade-in-up h-full">
                     
                     <div className="flex justify-between items-center mb-5">
                       <h4 className="text-stone-950 font-semibold text-[15px] flex items-center gap-2">
                          <Stack size={18} weight="duotone" className="text-violet-500" />
                         Performance Highlights
                       </h4>
                       <div className="flex items-center gap-3">
                         {/* Live/Cached Indicators */}
                         {!loadingFundamentals && fundamentalData && (
                           <span className="flex items-center">
                             {fundamentalData.source === 'LIVE' || fundamentalData.source === 'CRON_AUTO' ? (
                               <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-green-100 text-green-700">
                                 <span className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1.5 animate-pulse"></span> LIVE YF DATA
                               </span>
                             ) : (
                               <div className="group relative flex items-center">
                                 <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-700 cursor-help">
                                   <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mr-1.5"></span> CACHED DATA
                                 </span>
                                 <div className="absolute right-0 top-full mt-2 w-48 opacity-0 group-hover:opacity-100 transition-opacity bg-stone-900 text-white text-[11px] px-3 py-2 rounded-lg shadow-lg pointer-events-none z-10">
                                   Last fetched: {fundamentalData.lastUpdated ? new Date(fundamentalData.lastUpdated).toLocaleString() : 'N/A'}<br/>
                                   <span className="text-stone-400">Yahoo Finance API timed out or is unavailable. Safely loaded from DB.</span>
                                 </div>
                               </div>
                             )}
                           </span>
                         )}

                          <button 
                            onClick={() => fetchFundamentals(selectedStock)}
                            className="text-stone-400 hover:text-violet-500 transition-colors p-1"
                            title="Refresh Data"
                          >
                            <ArrowsClockwise size={18} weight="bold" className={loadingFundamentals ? "animate-spin text-violet-500" : ""} />
                          </button>
                       </div>
                     </div>

                     {loadingFundamentals ? (
                       <div className="h-[120px] flex items-center justify-center">
                           <CircleNotch className="animate-spin text-stone-300" size={28} weight="bold" />
                       </div>
                     ) : (
                       <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-6 gap-x-4">
                         <Metric val={fundamentalData?.mcap || 'N/A'} label="Market Cap" />
                         <Metric val={fundamentalData?.avgVol || 'N/A'} label="Avg Volume" />
                         <Metric val={fundamentalData?.per || 'N/A'} label="P/E Ratio" />
                         <Metric val={fundamentalData?.pbv || 'N/A'} label="P/B Ratio" />
                         <Metric val={fundamentalData?.eps ? `Rp ${fundamentalData.eps}` : 'N/A'} label="EPS (TTM)" />
                         <Metric val={fundamentalData?.roe || 'N/A'} label="ROE" />
                         <Metric val={fundamentalData?.der || 'N/A'} label="Debt/Eq" />
                         <Metric val={fundamentalData?.roa || 'N/A'} label="ROA" />
                       </div>
                     )}
                   </div>
                 )}

                 {activeTab === 'Company Profile' && (
                   <div className="animate-fade-in-up h-full">
                     {loadingFundamentals ? (
                        <div className="h-full flex items-center justify-center min-h-[180px]">
                          <CircleNotch className="animate-spin text-stone-300" size={28} weight="bold" />
                        </div>
                     ) : fundamentalData && fundamentalData.description ? (
                        <div className="space-y-4">
                          <div className="flex gap-4 mb-2">
                             <div className="bg-stone-50 px-3 py-1.5 rounded border border-stone-200">
                               <p className="text-[11px] font-bold text-stone-500 uppercase tracking-widest mb-1">P/E Ratio</p>
                               <p className="text-lg font-bold text-stone-950">{fundamentalData.peRatio?.toFixed(2) || '—'}</p>
                             </div>
                             <div className="bg-stone-50 px-3 py-1.5 rounded border border-stone-200">
                               <p className="text-[11px] font-bold text-stone-500 uppercase tracking-widest mb-1">Div Yield</p>
                               <p className="text-lg font-bold text-stone-950">{fundamentalData.yield?.toFixed(2) || '0.00'}%</p>
                             </div>
                          </div>
                          <p className="text-[13px] text-stone-600 leading-relaxed text-justify">
                            {fundamentalData.description}
                          </p>
                        </div>
                     ) : (
                        <div className="h-full flex flex-col items-center justify-center text-stone-400">
                            <Info size={24} weight="duotone" className="mb-2 text-stone-300" />
                           <p className="text-[14px]">Profile data unavailable from Yahoo Finance.</p>
                        </div>
                     )}
                   </div>
                 )}
               </div>
            </div>

          </div>

        </div>
      </div>
    </div>
  );
}

function Metric({ val, label }: { val: string, label: string }) {
  return (
    <div>
      <p className="text-sm text-stone-500 font-medium mb-1">{label}</p>
      <p className="text-2xl font-semibold text-stone-950">{val}</p>
    </div>
  );
}
