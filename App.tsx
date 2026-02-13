
import React, { useState, useEffect, useCallback } from 'react';
import { fetchSalesData, calculateAnalytics } from './services/dataService.ts';
import { getAIInsights } from './services/geminiService.ts';
import { SaleRecord, SalesAnalytics, InsightReport } from './types.ts';
import Dashboard from './components/Dashboard.tsx';
import PivotTable from './components/PivotTable.tsx';
import { Layout, BarChart3, Database, MessageSquare, RefreshCw, AlertCircle, Loader2, Table as TableIcon, Menu, X, FileQuestion, Cloud } from 'lucide-react';

const App: React.FC = () => {
  const [records, setRecords] = useState<SaleRecord[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [analytics, setAnalytics] = useState<SalesAnalytics | null>(null);
  const [insights, setInsights] = useState<InsightReport | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'pivot' | 'raw-data'>('dashboard');
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchSalesData();
      if (data.records.length === 0) {
        setError('No sales records found in the spreadsheet.');
      } else {
        setRecords(data.records);
        setHeaders(data.headers);
        const calculated = calculateAnalytics(data.records);
        setAnalytics(calculated);
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred while syncing with Google Sheets.');
    } finally {
      setLoading(false);
    }
  }, []);

  const runAnalysis = async () => {
    if (!analytics) return;
    setAnalyzing(true);
    try {
      const report = await getAIInsights(analytics);
      setInsights(report);
    } catch (err) {
      console.error(err);
    } finally {
      setAnalyzing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const NavItems = () => (
    <>
      <button
        onClick={() => { setActiveTab('dashboard'); setIsSidebarOpen(false); }}
        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'dashboard' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-800'}`}
      >
        <div className="shrink-0"><Layout className="w-5 h-5" /></div>
        <span className="truncate">Dashboard</span>
      </button>
      <button
        onClick={() => { setActiveTab('pivot'); setIsSidebarOpen(false); }}
        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'pivot' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-800'}`}
      >
        <div className="shrink-0"><TableIcon className="w-5 h-5" /></div>
        <span className="truncate">Pivot Explorer</span>
      </button>
      <button
        onClick={() => { setActiveTab('raw-data'); setIsSidebarOpen(false); }}
        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'raw-data' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-800'}`}
      >
        <div className="shrink-0"><Database className="w-5 h-5" /></div>
        <span className="truncate">Source Data</span>
      </button>
    </>
  );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 p-6 text-center">
        <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
        <h2 className="text-xl font-bold text-slate-800">Syncing Cloud Database...</h2>
        <p className="text-slate-500 mt-2">Fetching records from Google Sheets</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col md:flex-row">
      <header className="md:hidden bg-slate-900 text-white p-4 flex items-center justify-between sticky top-0 z-30 shadow-md">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-blue-600 rounded-lg">
            <BarChart3 className="w-5 h-5" />
          </div>
          <span className="font-bold text-lg tracking-tight">SalesInsight</span>
        </div>
        <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 hover:bg-slate-800 rounded-lg transition-colors">
          {isSidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </header>

      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-40 md:hidden backdrop-blur-sm"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <aside className={`
        fixed md:sticky top-0 left-0 z-50 h-full w-72 bg-slate-900 text-white p-6 flex flex-col transform transition-transform duration-300 ease-in-out
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        md:translate-x-0 md:w-64
      `}>
        <div className="hidden md:flex items-center gap-3 mb-10">
          <div className="p-2 bg-blue-600 rounded-lg shadow-lg">
            <BarChart3 className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">SalesInsight</h1>
        </div>

        <nav className="flex-1 space-y-2">
          <NavItems />
        </nav>

        <div className="mt-auto pt-6 border-t border-slate-800 space-y-2">
          <button 
            onClick={loadData}
            className="w-full flex items-center gap-3 px-4 py-3 text-slate-400 hover:text-white transition-colors text-sm font-medium"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh Cloud Data
          </button>
        </div>
      </aside>

      <main className="flex-1 p-4 md:p-8 lg:p-10 overflow-x-hidden">
        <div className="max-w-7xl mx-auto">
          <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Cloud className="w-4 h-4 text-blue-500" />
                <span className="text-[10px] font-bold text-blue-500 uppercase tracking-widest">Live Cloud Sync Active</span>
              </div>
              <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
                {activeTab === 'dashboard' ? 'Performance Hub' : activeTab === 'pivot' ? 'Pivot Explorer' : 'Transaction Log'}
              </h2>
            </div>
            
            <div className="flex items-center gap-3">
               <button
                onClick={runAnalysis}
                disabled={analyzing || !analytics}
                className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-2xl font-bold transition-all shadow-xl active:scale-95 ${analyzing ? 'bg-slate-200 text-slate-500 cursor-not-allowed' : 'bg-slate-900 text-white hover:bg-slate-800 ring-4 ring-slate-900/10'}`}
              >
                {analyzing ? <RefreshCw className="w-5 h-5 animate-spin" /> : <MessageSquare className="w-5 h-5" />}
                {insights ? 'Refine Analysis' : 'Generate AI Insights'}
              </button>
            </div>
          </header>

          {error ? (
            <div className="bg-red-50 border border-red-100 text-red-800 p-8 rounded-3xl flex flex-col md:flex-row items-center gap-6 shadow-sm">
              <div className="w-16 h-16 bg-red-100 rounded-2xl flex items-center justify-center shrink-0">
                <AlertCircle className="w-8 h-8 text-red-600" />
              </div>
              <div className="text-center md:text-left">
                <p className="text-lg font-bold">Cloud sync interrupted</p>
                <p className="text-red-600/80">{error}</p>
                <div className="flex flex-col sm:flex-row gap-3 mt-4">
                  <button onClick={loadData} className="px-6 py-2 bg-red-600 text-white rounded-xl font-bold">Retry Connection</button>
                </div>
              </div>
            </div>
          ) : records.length === 0 ? (
            <div className="bg-white border border-slate-200 p-12 rounded-3xl flex flex-col items-center text-center gap-4 shadow-sm">
              <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center">
                <FileQuestion className="w-10 h-10 text-slate-300" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-800">No data synchronized</h3>
                <p className="text-slate-500 mt-1 max-w-md">The spreadsheet was accessed but appears empty. Check the source Google Sheet.</p>
              </div>
            </div>
          ) : activeTab === 'dashboard' && analytics ? (
            <Dashboard analytics={analytics} insights={insights} isAnalyzing={analyzing} />
          ) : activeTab === 'pivot' ? (
            <PivotTable data={records} headers={headers} />
          ) : (
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden animate-in fade-in duration-500">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-5 font-bold text-slate-600">ID</th>
                      <th className="px-6 py-5 font-bold text-slate-600">Date</th>
                      <th className="px-6 py-5 font-bold text-slate-600">Customer</th>
                      <th className="px-6 py-5 font-bold text-slate-600">Item</th>
                      <th className="px-6 py-5 font-bold text-slate-600 text-right">Sales</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {records.slice(0, 50).map((row, i) => (
                      <tr key={i} className="hover:bg-slate-50/80 transition-colors group">
                        <td className="px-6 py-4 text-slate-800 font-bold tabular-nums">{row.orderId}</td>
                        <td className="px-6 py-4 text-slate-500">{new Date(row.orderDate).toLocaleDateString()}</td>
                        <td className="px-6 py-4 text-slate-700 font-medium">{row.customerName}</td>
                        <td className="px-6 py-4 text-slate-500 truncate max-w-[200px]">{row.productName}</td>
                        <td className="px-6 py-4 text-right text-slate-900 font-bold tabular-nums">${row.sales.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="p-6 text-center border-t border-slate-100 bg-slate-50/50">
                   <p className="text-slate-400 font-medium">Displaying latest 50 synchronized records from cloud</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 flex items-center justify-around p-3 z-30 pb-safe">
        <button 
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all ${activeTab === 'dashboard' ? 'text-blue-600 bg-blue-50' : 'text-slate-400'}`}
        >
          <Layout className="w-6 h-6" />
          <span className="text-[10px] font-bold uppercase tracking-tighter">Dash</span>
        </button>
        <button 
          onClick={() => setActiveTab('pivot')}
          className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all ${activeTab === 'pivot' ? 'text-blue-600 bg-blue-50' : 'text-slate-400'}`}
        >
          <TableIcon className="w-6 h-6" />
          <span className="text-[10px] font-bold uppercase tracking-tighter">Pivot</span>
        </button>
        <button 
          onClick={() => setActiveTab('raw-data')}
          className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all ${activeTab === 'raw-data' ? 'text-blue-600 bg-blue-50' : 'text-slate-400'}`}
        >
          <Database className="w-6 h-6" />
          <span className="text-[10px] font-bold uppercase tracking-tighter">Data</span>
        </button>
      </nav>
      <div className="h-20 md:hidden" />
    </div>
  );
};

export default App;
