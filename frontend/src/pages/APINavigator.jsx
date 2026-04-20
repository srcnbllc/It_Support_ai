import React, { useState, useEffect } from "react";
import { Code2, Play, FileJson, Plus, Trash2, Send, Globe, Shield, RefreshCw } from "lucide-react";

const API = '/admin';

export default function APINavigator() {
  const [apiDefs, setApiDefs] = useState([]);
  const [activeTab, setActiveTab] = useState("list");
  const [newApi, setNewApi] = useState({ name: "", url: "", method: "GET", headers: "", body: "" });
  const [testResult, setTestResult] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchApiDefs();
  }, []);

  const fetchApiDefs = async () => {
    try {
      const res = await fetch(`${API}/api-defs`);
      if (res.ok) setApiDefs(await res.json());
    } catch (e) {
      console.error(e);
    }
  };

  const addApi = async () => {
    if (!newApi.name || !newApi.url) return;
    try {
      const res = await fetch(`${API}/api-defs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newApi)
      });
      if (res.ok) {
        setNewApi({ name: "", url: "", method: "GET", headers: "", body: "" });
        fetchApiDefs();
        setActiveTab("list");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const deleteApi = async (id) => {
    if (!window.confirm("Bu API tanımını silmek istediğinize emin misiniz?")) return;
    try {
      const res = await fetch(`${API}/api-defs/${id}`, { method: "DELETE" });
      if (res.ok) fetchApiDefs();
    } catch (e) { console.error(e); }
  };

  const importSwaggerFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const json = JSON.parse(ev.target.result);
        // Support Swagger/OpenAPI paths object
        const paths = json.paths || {};
        const entries = Object.entries(paths);
        if (entries.length === 0) { alert("Geçerli bir Swagger/OpenAPI dosyası bulunamadı."); return; }
        let imported = 0;
        for (const [path, methods] of entries) {
          for (const method of Object.keys(methods)) {
            const op = methods[method];
            await fetch(`${API}/api-defs`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ name: op.summary || path, url: path, method: method.toUpperCase() })
            });
            imported++;
          }
        }
        alert(`${imported} API tanımı başarıyla içe aktarıldı.`);
        fetchApiDefs();
        setActiveTab("list");
      } catch (err) { alert("Dosya ayrıştırılamadı: Geçerli bir JSON/Swagger dosyası yükleyin."); }
    };
    reader.readAsText(file);
  };

  const runTest = async (api) => {
    setLoading(true);
    setTestResult(null);
    try {
      const res = await fetch(`${API}/test-api`, { 
        method: "POST", 
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            url: api.url,
            method: api.method,
            headers: api.headers,
            body: api.body
        })
      });
      const data = await res.json();
      setTestResult({ status: res.status, data: data.data || data });
    } catch (e) {
      setTestResult({ status: "Error", message: e.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 space-y-8 animate-fade">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-100 font-outfit">API Navigator</h1>
          <p className="text-slate-400 text-sm mt-1">Kurumsal API servislerini yönetin, test edin ve asistanla entegre edin.</p>
        </div>
        <div className="flex gap-2">
            <button 
                onClick={() => setActiveTab("list")}
                className={`px-4 py-2 rounded-xl text-sm font-bold border transition-all ${activeTab === 'list' ? 'bg-blue-600 border-blue-500 text-white' : 'border-slate-700 text-slate-400 hover:bg-slate-800'}`}
            >
                API Listesi
            </button>
            <button 
                onClick={() => setActiveTab("new")}
                className={`px-4 py-2 rounded-xl text-sm font-bold border transition-all ${activeTab === 'new' ? 'bg-blue-600 border-blue-500 text-white' : 'border-slate-700 text-slate-400 hover:bg-slate-800'}`}
            >
                Yeni Ekle / İçe Aktar
            </button>
        </div>
      </div>

      {activeTab === "list" ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-4">
               {apiDefs.map((api, idx) => (
                 <div key={idx} className="glass-panel p-6 rounded-2xl border border-slate-700/50 hover:border-blue-500/30 transition-all group">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <span className={`text-[10px] font-bold px-2 py-1 rounded-md ${api.method === 'GET' ? 'bg-green-500/20 text-green-400' : 'bg-blue-500/20 text-blue-400'}`}>
                                {api.method}
                            </span>
                            <h4 className="text-white font-bold">{api.name}</h4>
                        </div>
                        <div className="flex gap-2">
                            <button onClick={() => runTest(api)} className="p-2 text-blue-400 hover:bg-blue-400/10 rounded-lg transition-colors">
                                <Play size={16} />
                            </button>
                            <button onClick={() => deleteApi(api.id)} className="p-2 text-slate-600 hover:text-red-400 rounded-lg transition-colors">
                                <Trash2 size={16} />
                            </button>
                        </div>
                    </div>
                    <code className="block w-full bg-black/30 p-3 rounded-lg text-xs text-blue-300 font-mono truncate">
                        {api.url}
                    </code>
                 </div>
               ))}
               {apiDefs.length === 0 && <div className="text-center py-20 text-slate-500 border border-dashed border-slate-800 rounded-3xl">Henüz bir API tanımı yok.</div>}
            </div>

            <div className="glass-panel p-8 rounded-2xl border border-slate-700/50 min-h-[400px] flex flex-col">
                <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                    <Send size={18} className="text-blue-400" />
                    Test Konsolu
                </h3>
                {loading ? <div className="flex-1 flex items-center justify-center text-slate-500 gap-3"><RefreshCw size={24} className="animate-spin" /> İstek Gönderiliyor...</div> : testResult ? (
                    <div className="flex-1 flex flex-col gap-4">
                        <div className="flex items-center justify-between p-3 bg-slate-900/50 rounded-xl border border-slate-700">
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Durum Kodu</span>
                            <span className={`text-sm font-bold ${testResult.status >= 400 ? 'text-red-400' : 'text-green-400'}`}>{testResult.status}</span>
                        </div>
                        <div className="flex-1 bg-black/40 p-4 rounded-xl border border-slate-700 overflow-auto font-mono text-[11px] text-green-300">
                            <pre>{JSON.stringify(testResult.data || testResult.message, null, 2)}</pre>
                        </div>
                    </div>
                ) : (
                    <div className="flex-1 flex items-center justify-center text-slate-500 text-sm italic">Sol listeden bir API seçerek test edin.</div>
                )}
            </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="glass-panel p-8 rounded-2xl border border-slate-700/50 space-y-6">
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                    <FileJson size={22} className="text-blue-400" />
                    Manuel Tanımlama
                </h3>
                <div className="space-y-4">
                    <input 
                        type="text" placeholder="Servis Başlığı (ör: Hava Durumu API)" 
                        className="w-full bg-slate-900/50 border border-slate-700 rounded-xl p-3 text-sm text-white"
                        value={newApi.name} onChange={e => setNewApi({...newApi, name: e.target.value})}
                    />
                    <div className="flex gap-3">
                        <select 
                            className="bg-slate-900/50 border border-slate-700 rounded-xl p-3 text-sm text-white"
                            value={newApi.method} onChange={e => setNewApi({...newApi, method: e.target.value})}
                        >
                            <option value="GET">GET</option>
                            <option value="POST">POST</option>
                            <option value="PUT">PUT</option>
                        </select>
                        <input 
                            type="text" placeholder="Endpoint URL (https://api...)" 
                            className="flex-1 bg-slate-900/50 border border-slate-700 rounded-xl p-3 text-sm text-white"
                            value={newApi.url} onChange={e => setNewApi({...newApi, url: e.target.value})}
                        />
                    </div>
                    <textarea 
                        placeholder="Headers (JSON formatta)" 
                        className="w-full bg-slate-900/50 border border-slate-700 rounded-xl p-3 text-sm text-white font-mono h-24"
                        value={newApi.headers} onChange={e => setNewApi({...newApi, headers: e.target.value})}
                    />
                    <button onClick={addApi} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition-all">
                        API SERVİSİNİ KAYDET
                    </button>
                </div>
            </div>

            <div className="glass-panel p-8 rounded-2xl border border-slate-700/50 flex flex-col justify-center items-center text-center space-y-6">
                <div className="w-20 h-20 bg-blue-600/10 rounded-full flex items-center justify-center text-blue-400">
                    <Globe size={40} />
                </div>
                <div>
                    <h3 className="text-xl font-bold text-white">Swagger / Postman İçe Aktar</h3>
                    <p className="text-slate-400 text-sm mt-2 max-w-xs mx-auto">Mevcut API koleksiyonlarınızı JSON olarak yükleyerek saniyeler içinde entegre edin.</p>
                </div>
                <input type="file" accept=".json" className="hidden" id="api-file" onChange={importSwaggerFile} />
                <button onClick={() => document.getElementById('api-file').click()} className="px-8 py-3 bg-slate-800 border border-slate-700 text-white font-bold rounded-xl hover:bg-slate-700 transition-all flex items-center gap-2">
                    <Plus size={18} />
                    DOSYA SEÇİN (.json)
                </button>
                <div className="flex items-center gap-2 text-[10px] text-slate-500 font-bold uppercase tracking-widest">
                    <Shield size={12} />
                    GÜVENLİ İNDİRME AKTİF
                </div>
            </div>
        </div>
      )}
    </div>
  );
}
