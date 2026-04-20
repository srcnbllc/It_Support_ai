import React, { useState, useEffect } from "react";
import { 
    Database, Plus, Trash2, Zap, Server, Globe, 
    Key, Activity, Cloud, CheckCircle, AlertCircle, 
    Loader2, X, Link2, Ghost, RefreshCw, Landmark
} from "lucide-react";

const API = '/admin';

export default function Integrations() {
  const [integrations, setIntegrations] = useState([]);
  const [newConn, setNewConn] = useState({ name: "", type: "mysql", host: "", port: "3306", user: "", pass: "", db: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const DB_TYPES = [
    { id: "mysql", label: "MySQL / MariaDB", icon: Database, color: "text-blue-400" },
    { id: "postgres", label: "PostgreSQL", icon: Server, color: "text-indigo-400" },
    { id: "mssql", label: "MS SQL Server", icon: Database, color: "text-red-400" },
    { id: "oracle", label: "Oracle Database", icon: Landmark, color: "text-red-600" }
  ];

  useEffect(() => {
    fetchIntegrations();
  }, []);

  const showFeedback = (msg, type = 'success') => {
      setFeedback({ msg, type });
      setTimeout(() => setFeedback(null), 5000);
  };

  const fetchIntegrations = async () => {
    try {
      const res = await fetch(`${API}/integrations`);
      if (res.ok) setIntegrations(await res.json());
    } catch (e) {
      showFeedback("Konektörler yüklenemedi.", "error");
    } finally {
      setLoading(false);
    }
  };

  const addIntegration = async () => {
    if (!newConn.name || !newConn.host) {
        showFeedback("Lütfen zorunlu alanları doldurun.", "error");
        return;
    }
    setSaving(true);
    try {
      // 1. First, test connection in backend
      const testRes = await fetch(`${API}/test-db-connection`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newConn)
      });
      const testData = await testRes.json();
      
      if (!testRes.ok) {
        showFeedback("Bağlantı Hatası: " + testData.error, "error");
        return;
      }

      // 2. If test successful, save to disk
      const res = await fetch(`${API}/integrations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newConn)
      });
      if (res.ok) {
        showFeedback(testData.message);
        setNewConn({ name: "", type: "mysql", host: "", port: "3306", user: "", pass: "", db: "" });
        setShowAddModal(false);
        fetchIntegrations();
      }
    } catch (e) {
      showFeedback("Sunucu hatası oluştu.", "error");
    } finally {
      setSaving(false);
    }
  };

  const deleteIntegration = async (id) => {
      if (!window.confirm("Bu bağlantıyı silmek istediğinize emin misiniz?")) return;
      try {
          const res = await fetch(`${API}/integrations/${id}`, { method: 'DELETE' });
          if (res.ok) {
              showFeedback("Bağlantı başarıyla kaldırıldı.");
              fetchIntegrations();
          }
      } catch (e) {
          showFeedback("Silme işlemi başarısız.", "error");
      }
  };

  return (
    <div className="p-12 space-y-12 animate-fade min-h-screen relative">
      {/* Toast Feedback */}
      {feedback && (
          <div className={`fixed top-10 right-10 z-[200] px-8 py-5 rounded-3xl shadow-2xl border-2 flex items-center gap-4 animate-in slide-in-from-right-10 duration-300 ${
              feedback.type === 'success' ? 'bg-green-600/10 border-green-500 text-green-400' : 'bg-red-600/10 border-red-500 text-red-400'
          }`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${feedback.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`}>
                  {feedback.type === 'success' ? <CheckCircle size={18} className="text-white"/> : <AlertCircle size={18} className="text-white"/>}
              </div>
              <span className="font-black text-white tracking-wide">{feedback.msg}</span>
          </div>
      )}

      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-5xl font-black text-white font-outfit tracking-tighter">Entegrasyon Merkezi</h1>
          <p className="text-slate-400 text-lg mt-3 flex items-center gap-3 font-medium">
            <Zap size={20} className="text-blue-500" />
            Dış veritabanları ve kurumsal sistemlere güvenli (Service Mesh) bağlantılar.
          </p>
        </div>
        <button 
            onClick={() => setShowAddModal(true)}
            className="bg-blue-600 hover:bg-blue-500 text-white px-10 py-5 rounded-[28px] font-black flex items-center gap-4 shadow-2xl shadow-blue-500/30 transition-all hover:scale-105 active:scale-95"
        >
            <Plus size={24} />
            YENİ KONEKTÖR EKLE
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-8">
         {loading ? (
             <div className="col-span-full py-40 flex flex-col items-center gap-6">
                 <Loader2 className="w-16 h-16 text-blue-600 animate-spin" />
                 <span className="font-black text-sm uppercase tracking-[0.5em] text-blue-500">Konektörler Analiz Ediliyor</span>
             </div>
         ) : (
           integrations.map(conn => (
             <div key={conn.id} className="glass-panel p-8 rounded-[40px] border border-white/5 flex flex-col gap-8 hover:border-blue-500/30 transition-all group relative bg-slate-900/10 shadow-2xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-5">
                      <div className="bg-blue-600/10 p-5 rounded-[24px] text-blue-400 shadow-inner">
                          <Database size={32} />
                      </div>
                      <div>
                          <h4 className="text-white font-black text-xl tracking-tight">{conn.name}</h4>
                          <div className="flex items-center gap-2 mt-1">
                             <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                             <p className="text-[10px] text-slate-500 font-black uppercase tracking-[0.2em]">{conn.type} · {conn.host}</p>
                          </div>
                      </div>
                  </div>
                  <button onClick={() => deleteIntegration(conn.id)} className="text-slate-700 hover:text-red-500 p-2 transition-colors opacity-0 group-hover:opacity-100">
                      <Trash2 size={24} />
                  </button>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                   <div className="p-4 bg-[#0f172a] rounded-2xl border border-white/5 flex flex-col gap-1">
                      <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest">Port Durumu</span>
                      <span className="text-white font-bold">{conn.port} - Aktif</span>
                   </div>
                   <div className="p-4 bg-[#0f172a] rounded-2xl border border-white/5 flex flex-col gap-1">
                      <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest">Veri Tabanı</span>
                      <span className="text-white font-bold">{conn.db || 'Varsayılan'}</span>
                   </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-white/5">
                   <div className="flex items-center gap-3">
                      <div className="px-3 py-1 bg-green-500/10 text-green-500 rounded-full text-[10px] font-black tracking-widest border border-green-500/20">BAĞLI</div>
                      <div className="flex items-center gap-2 text-slate-600">
                         <Key size={12} className="text-amber-500" />
                         <span className="text-[10px] font-bold">SSL Aktif</span>
                      </div>
                   </div>
                   <Link2 size={18} className="text-slate-700 group-hover:text-blue-500 transition-all" />
                </div>
             </div>
           ))
         )}
         {integrations.length === 0 && !loading && (
             <div className="col-span-full py-40 bg-slate-900/10 rounded-[60px] border-4 border-dashed border-white/5 flex flex-col items-center justify-center text-center space-y-8">
                 <div className="w-32 h-32 bg-slate-800/20 rounded-full flex items-center justify-center text-slate-800">
                     <Ghost size={64} />
                 </div>
                 <div>
                    <h3 className="text-3xl font-black text-slate-700 font-outfit">Sistemler Henüz Bağlanmadı</h3>
                    <p className="text-slate-600 text-lg mt-2 font-medium">Dış verilerinize ulaşmak için ilk konektörü tanımlayın.</p>
                 </div>
             </div>
         )}
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-3xl p-4">
            <div className="glass-panel w-full max-w-4xl p-16 rounded-[60px] border border-white/10 shadow-2xl space-y-12 animate-fade text-white">
                <div className="flex justify-between items-center">
                    <div className="flex items-center gap-6">
                        <div className="w-20 h-20 bg-blue-600/20 text-blue-500 rounded-[32px] flex items-center justify-center shadow-inner">
                            <Zap size={40} />
                        </div>
                        <div>
                            <h3 className="text-4xl font-black font-outfit tracking-tighter">Yeni Konektör Tanımla</h3>
                            <p className="text-slate-500 text-xs font-black uppercase tracking-[0.4em] mt-2">Dış Veri Erişimi ve Senkronizasyon</p>
                        </div>
                    </div>
                    <button onClick={() => setShowAddModal(false)} className="text-slate-500 hover:text-white transition-colors">
                        <X size={40} />
                    </button>
                </div>
                
                <div className="grid grid-cols-2 gap-10">
                    <div className="col-span-2">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] block mb-4 ml-1">Bağlantı Kimliği (Name)</label>
                        <input className="w-full bg-[#0f172a] border-2 border-white/5 rounded-3xl p-6 text-xl font-bold text-white focus:border-blue-500 outline-none transition-all shadow-inner" 
                               value={newConn.name} onChange={e => setNewConn({...newConn, name: e.target.value})} placeholder="ör: Stok Veritabanı veya CRM API"/>
                    </div>
                    <div>
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] block mb-4 ml-1">Veri Tabanı Tipi</label>
                        <select className="w-full bg-[#0f172a] border-2 border-white/5 rounded-3xl p-6 text-xl font-bold text-white outline-none cursor-pointer focus:border-blue-500 transition-all appearance-none"
                                value={newConn.type} onChange={e => setNewConn({...newConn, type: e.target.value})}>
                            {DB_TYPES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                        </select>
                    </div>
                    <div className="flex gap-4">
                        <div className="flex-1">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] block mb-4 ml-1">Host / URL</label>
                            <input className="w-full bg-[#0f172a] border-2 border-white/5 rounded-3xl p-6 text-xl font-bold text-white outline-none" 
                                   value={newConn.host} onChange={e => setNewConn({...newConn, host: e.target.value})} placeholder="localhost"/>
                        </div>
                        <div className="w-32">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] block mb-4 ml-1">Port</label>
                            <input className="w-full bg-[#0f172a] border-2 border-white/5 rounded-3xl p-6 text-xl font-bold text-white outline-none" 
                                   value={newConn.port} onChange={e => setNewConn({...newConn, port: e.target.value})} placeholder="3306"/>
                        </div>
                    </div>
                    <div>
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] block mb-4 ml-1">Kullanıcı Adı</label>
                        <input className="w-full bg-[#0f172a] border-2 border-white/5 rounded-3xl p-6 text-xl font-bold text-white outline-none" 
                               value={newConn.user} onChange={e => setNewConn({...newConn, user: e.target.value})}/>
                    </div>
                    <div>
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] block mb-4 ml-1">Şifre / Secret</label>
                        <input type="password" className="w-full bg-[#0f172a] border-2 border-white/5 rounded-3xl p-6 text-xl font-bold text-white outline-none" 
                               value={newConn.pass} onChange={e => setNewConn({...newConn, pass: e.target.value})}/>
                    </div>
                </div>

                <div className="flex gap-6 pt-10">
                    <button disabled={saving} onClick={addIntegration} className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-black py-6 rounded-[32px] transition-all shadow-2xl shadow-blue-500/40 active:scale-95 flex items-center justify-center gap-4 text-xl">
                        {saving ? <RefreshCw className="animate-spin" size={28}/> : <><Zap size={28}/> YENİ BAĞLANTIYI AKTİF ET</>}
                    </button>
                    <button onClick={() => setShowAddModal(false)} className="px-16 py-6 bg-slate-800 text-slate-400 font-black rounded-[32px] hover:bg-slate-700 transition-all text-xl">
                        İPTAL
                    </button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
}
