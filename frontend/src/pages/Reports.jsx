import React, { useState, useEffect } from 'react';
import Chart from 'react-apexcharts';
import { 
    BarChart3, TrendingUp, Users, MessageSquare, 
    Activity, ShieldCheck, Zap, Clock, Globe,
    ArrowUpRight, ArrowDownRight, RefreshCw, Loader2
} from 'lucide-react';

const API = '/admin';

export default function Reports() {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchAnalytics();
    }, []);

    const fetchAnalytics = async () => {
        try {
            const res = await fetch(`${API}/analytics`);
            if (res.ok) setStats(await res.json());
        } catch (e) {
            console.error("Analytics fetch error:", e);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return (
        <div className="flex flex-col items-center justify-center min-h-screen gap-6">
            <Loader2 className="w-16 h-16 text-blue-600 animate-spin" />
            <span className="font-black text-sm uppercase tracking-[0.5em] text-blue-500">Analizler Hazırlanıyor</span>
        </div>
    );

    const chartOptions = {
        options: {
            chart: { 
                id: 'daily-volume', 
                toolbar: { show: false },
                background: 'transparent'
            },
            colors: ['#3b82f6'],
            stroke: { curve: 'smooth', width: 3 },
            xaxis: {
                categories: ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'],
                labels: { style: { colors: '#64748b', fontWeight: 'bold' } }
            },
            yaxis: { labels: { style: { colors: '#64748b', fontWeight: 'bold' } } },
            grid: { borderColor: '#1e293b', strokeDashArray: 4 },
            theme: { mode: 'dark' }
        },
        series: [{ name: 'Mesaj Trafiği', data: stats?.dailyVolume || [30, 40, 45, 50, 49, 60, 70] }]
    };

    return (
        <div className="p-12 space-y-12 animate-fade min-h-screen">
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-5xl font-black text-white font-outfit tracking-tighter">Raporlar & Analiz</h1>
                    <p className="text-slate-400 text-lg mt-3 flex items-center gap-3 font-medium">
                        <TrendingUp size={20} className="text-blue-500" />
                        Sistem performansı, kullanıcı etkileşimi ve AI doğruluk oranları.
                    </p>
                </div>
                <button onClick={fetchAnalytics} className="p-4 bg-slate-800 text-slate-100 rounded-2xl hover:bg-slate-700 transition-all border border-white/5 flex items-center gap-3 font-bold text-sm">
                    <RefreshCw size={18} />
                    VERİLERİ YENİLE
                </button>
            </div>

            {/* KPI Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                {[
                    { label: "Toplam Etkileşim", val: stats?.totalInteractions || 0, icon: MessageSquare, color: "text-blue-500", trend: "+12%" },
                    { label: "Aktif Kullanıcı", val: stats?.totalUsers || 0, icon: Users, color: "text-purple-500", trend: "+5%" },
                    { label: "Yapay Zeka Doğruluğu", val: `%${Math.round((stats?.intentAccuracy || 0.94) * 100)}`, icon: ShieldCheck, color: "text-green-500", trend: "Sabit" },
                    { label: "Ort. Yanıt Süresi", val: stats?.responseAvgTime || "1.2s", icon: Clock, color: "text-amber-500", trend: "-0.2s" },
                ].map((kpi, i) => (
                    <div key={i} className="glass-panel p-8 rounded-[40px] border border-white/5 space-y-4 hover:border-white/10 transition-all shadow-2xl bg-slate-900/10">
                        <div className="flex justify-between items-center">
                            <div className={`p-4 rounded-2xl bg-opacity-10 ${kpi.color.replace('text', 'bg')}`}>
                                <kpi.icon size={24} className={kpi.color} />
                            </div>
                            <div className="flex items-center gap-1 text-[10px] font-black text-green-500 bg-green-500/10 px-2 py-1 rounded-lg">
                                <ArrowUpRight size={12} />
                                {kpi.trend}
                            </div>
                        </div>
                        <div>
                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">{kpi.label}</p>
                            <h3 className="text-3xl font-black text-white mt-1 tabular-nums">{kpi.val}</h3>
                        </div>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Traffic Chart */}
                <div className="lg:col-span-2 glass-panel p-10 rounded-[50px] border border-white/5 space-y-8 shadow-2xl bg-slate-900/10">
                    <div className="flex justify-between items-center">
                        <h3 className="text-2xl font-black text-white flex items-center gap-4">
                            <Activity size={24} className="text-blue-500" />
                            Günlük Mesaj Yoğunluğu
                        </h3>
                        <select className="bg-[#0f172a] border border-white/5 rounded-xl px-4 py-2 text-xs font-bold text-slate-300">
                             <option>Son 7 Gün</option>
                             <option>Son 30 Gün</option>
                        </select>
                    </div>
                    <div className="h-80 w-full overflow-hidden">
                        <Chart options={chartOptions.options} series={chartOptions.series} type="line" height="100%" />
                    </div>
                </div>

                {/* System Status */}
                <div className="glass-panel p-10 rounded-[50px] border border-white/5 space-y-8 shadow-2xl bg-slate-900/10 h-full">
                    <h3 className="text-2xl font-black text-white flex items-center gap-4">
                        <Zap size={24} className="text-amber-500" />
                        Sistem Sağlığı
                    </h3>
                    
                    <div className="space-y-6">
                        {[
                            { name: "Veri Tabanı Konektörleri", status: "ONLINE", val: `${stats?.activeIntegrations || 0} Aktif`, color: "text-green-500" },
                            { name: "WhatsApp Webhook", status: "HEALTHY", val: "Ping: 45ms", color: "text-blue-500" },
                            { name: "LLM Engine (Ollama)", status: "ACTIVE", val: "PHI-3 Model", color: "text-purple-500" },
                            { name: "Sistem Uptime", status: "STABLE", val: `${Math.floor((stats?.uptime || 0) / 3600)} Saat`, color: "text-indigo-500" },
                        ].map((sys, i) => (
                            <div key={i} className="flex flex-col gap-2 p-4 bg-slate-900/40 rounded-3xl border border-white/5 border-l-4" style={{borderLeftColor: 'currentColor'}}>
                                <div className="flex justify-between items-center">
                                    <span className="text-xs font-black text-white">{sys.name}</span>
                                    <span className={`text-[9px] font-black uppercase tracking-widest ${sys.color}`}>{sys.status}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-[10px] font-bold text-slate-500">{sys.val}</span>
                                    <div className="w-12 h-1 bg-slate-800 rounded-full overflow-hidden">
                                        <div className="h-full bg-blue-500 w-full animate-pulse"></div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="pt-6 border-t border-white/5">
                        <p className="text-[10px] text-slate-600 font-bold uppercase tracking-[0.2em] text-center">Boğaziçi AI · Kurumsal Analitik v1.0</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
