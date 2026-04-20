import React, { useState, useEffect } from "react";
import { BrainCircuit, Users, FileText, Zap, Activity, AlertCircle, Cpu, Database, TrendingUp, Info } from "lucide-react";
import Chart from "react-apexcharts";

const API = '/admin';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [auditLogs, setAuditLogs] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, auditRes] = await Promise.all([
          fetch(`${API}/stats`),
          fetch(`${API}/audit-logs`)
        ]);
        if (statsRes.ok) setStats(await statsRes.json());
        if (auditRes.ok) setAuditLogs(await auditRes.json());
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    fetchData();
    const interval = setInterval(fetchData, 30000); // 30 saniyede bir güncelle
    return () => clearInterval(interval);
  }, []);

  const statCards = [
    { title: "Toplam Sorgu", value: stats?.totalRequests ?? '—', icon: Zap, color: "text-blue-500", bg: "bg-blue-500/10" },
    { title: "Ort. Güven", value: stats?.avgConfidence ? `%${Math.round(stats.avgConfidence * 100)}` : '—', icon: BrainCircuit, color: "text-green-500", bg: "bg-green-500/10" },
    { title: "Memnuniyet", value: stats?.satisfactionRate ? `%${stats.satisfactionRate}` : '—', icon: TrendingUp, color: "text-yellow-500", bg: "bg-yellow-500/10" },
    { title: "Bilinmeyen", value: stats?.failedQueriesCount ?? '—', icon: AlertCircle, color: "text-red-400", bg: "bg-red-500/10" },
  ];

  const chartOptions = {
    chart: { id: "perf-chart", toolbar: { show: false }, background: 'transparent' },
    theme: { mode: 'dark' },
    xaxis: { categories: stats?.trend?.categories || ["-", "-", "-", "-", "-", "-", "-"], labels: { style: { colors: '#64748b' } } },
    yaxis: { labels: { style: { colors: '#64748b' } } },
    colors: ["#3b82f6", "#8b5cf6"],
    stroke: { curve: "smooth", width: 2 },
    fill: { type: 'gradient', gradient: { shadeIntensity: 1, opacityFrom: 0.3, opacityTo: 0.05 } },
    legend: { labels: { colors: '#94a3b8' } },
    grid: { borderColor: '#1e293b' },
    tooltip: { theme: 'dark' }
  };

  const chartSeries = [
    { name: "Sorgu Hacmi", data: stats?.trend?.data || [0, 0, 0, 0, 0, 0, 0] },
    { name: "AI Çözümleri", data: stats?.trend?.data ? stats.trend.data.map(v => Math.floor(v * 0.95)) : [0, 0, 0, 0, 0, 0, 0] }
  ];

  const donutOptions = {
    chart: { type: 'donut' },
    labels: ['Rule Engine', 'FAQ/SSS', 'RAG (Docs)', 'AI Generative', 'Action Engine'],
    colors: ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444'],
    legend: { position: 'bottom', labels: { colors: '#94a3b8' } },
    stroke: { show: false }
  };

  const donutSeries = stats?.layerUsage ? [
    stats.layerUsage.layer1 || 0,
    stats.layerUsage.layer2 || 0,
    stats.layerUsage.layer3 || 0,
    stats.layerUsage.layer5 || 0,
    stats.layerUsage.layer4 || 0
  ] : [20, 15, 25, 30, 10];

  return (
    <div className="p-8 space-y-8 animate-fade min-h-screen bg-slate-950/20">
      {/* Header */}
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-black text-slate-100 font-outfit tracking-tight">Enterprise Raporlama Paneli</h1>
          <p className="text-slate-400 text-sm mt-2 flex items-center gap-2">
            <Activity size={14} className="text-blue-500" />
            Boğaziçi Yönetim Veri Hub · Gerçek Zamanlı Analitik
          </p>
        </div>
        <div className="flex gap-3">
            <div className="px-4 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs font-bold text-slate-400">
                GÜNCELLEME: {new Date().toLocaleTimeString()}
            </div>
            <button onClick={() => window.print()} className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all active:scale-95 shadow-lg shadow-blue-600/20">
                PDF RAPORU AL
            </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {statCards.map((stat, idx) => (
          <div key={idx} className="glass-panel p-6 rounded-[24px] border border-slate-800 hover:border-blue-500/30 transition-all flex flex-col justify-between h-32">
            <div className="flex justify-between items-start">
                <p className="text-slate-500 text-[10px] font-bold uppercase tracking-[0.2em]">{stat.title}</p>
                <div className={`${stat.bg} ${stat.color} p-2 rounded-lg`}>
                   <stat.icon size={16} />
                </div>
            </div>
            <h2 className="text-3xl font-black text-white">
                {loading ? '···' : stat.value}
            </h2>
          </div>
        ))}
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-panel p-8 rounded-[32px] border border-slate-800 bg-slate-900/10">
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-xl font-bold text-white">Operasyonel Sorgu Trendi</h3>
            <div className="flex gap-2">
                <span className="flex items-center gap-1.5 text-[10px] font-bold text-blue-500 bg-blue-500/10 px-2 py-1 rounded-md">
                    <Activity size={12} /> +12.5% BU HAFTA
                </span>
            </div>
          </div>
          <Chart options={chartOptions} series={chartSeries} type="area" height={280} />
        </div>

        <div className="glass-panel p-8 rounded-[32px] border border-slate-800 flex flex-col items-center">
            <h3 className="text-xl font-bold text-white w-full text-left mb-8">Çözüm Dağılımı</h3>
            <Chart options={donutOptions} series={donutSeries} type="donut" width="100%" />
            <div className="mt-4 p-4 bg-slate-900/50 rounded-2xl border border-slate-800 w-full">
                <p className="text-[10px] text-slate-500 font-bold uppercase mb-2">Sistem Notu</p>
                <p className="text-xs text-slate-400 italic">Sorguların %{stats?.layerUsage?.layer5 ? Math.round((stats.layerUsage.layer5 / stats.totalRequests) * 100) : 30}'u yapay zeka tarafından doğrudan yanıtlanmaktadır.</p>
            </div>
        </div>
      </div>

      {/* Lists Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Questions */}
        <div className="glass-panel p-8 rounded-[32px] border border-slate-800">
           <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-purple-500/10 text-purple-400 rounded-xl"><Info size={20} /></div>
                <h3 className="text-xl font-bold text-white">En Çok Sorulan Konular</h3>
           </div>
           <div className="space-y-3">
                {stats?.topInquiries ? stats.topInquiries.map((item, i) => (
                    <div key={i} className="flex items-center justify-between p-4 bg-slate-900/50 rounded-2xl border border-slate-800 hover:bg-slate-800 transition-colors">
                        <span className="text-sm font-medium text-slate-200 capitalize">{item.query}</span>
                        <div className="flex items-center gap-2">
                            <div className="h-1.5 w-24 bg-slate-800 rounded-full overflow-hidden">
                                <div className="h-full bg-purple-500" style={{width: `${(item.count / stats.topInquiries[0].count) * 100}%`}}></div>
                            </div>
                            <span className="text-xs font-bold text-purple-400">{item.count}</span>
                        </div>
                    </div>
                )) : (
                    <p className="text-slate-600 text-sm italic py-10 text-center">Yeterli veri toplandığında burada en popüler sorular listelenecek.</p>
                )}
           </div>
        </div>

        {/* Audit Logs */}
        <div className="glass-panel p-8 rounded-[32px] border border-slate-800">
           <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-orange-500/10 text-orange-400 rounded-xl"><Database size={20} /></div>
                <h3 className="text-xl font-bold text-white">Son Sistem Operasyonları</h3>
           </div>
           <div className="space-y-3">
                {auditLogs.length > 0 ? auditLogs.slice(0, 5).map((log, i) => (
                    <div key={i} className="flex items-center justify-between p-4 bg-slate-900/50 rounded-2xl border border-slate-800">
                        <div className="flex flex-col">
                            <span className="text-xs font-bold text-slate-100">{log.action || 'Sistem İşlemi'}</span>
                            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{log.actor || 'Admin'} · {log.details?.name || log.details?.host || 'Genel'}</span>
                        </div>
                        <span className="text-[10px] font-mono text-slate-600">
                            {new Date(log.timestamp).toLocaleTimeString()}
                        </span>
                    </div>
                )) : (
                    <p className="text-slate-600 text-sm italic py-10 text-center">Henüz sistem operasyonu kaydedilmemiş.</p>
                )}
           </div>
        </div>
      </div>
    </div>
  );
}
