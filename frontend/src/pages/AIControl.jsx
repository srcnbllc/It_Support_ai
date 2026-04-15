import React, { useState, useEffect } from 'react';
import { Settings, Cpu, Database, Activity, Save, RefreshCw, Terminal, CheckCircle, AlertCircle, Loader, Zap } from 'lucide-react';

const API = '/admin';

export default function AIControl() {
  const [config, setConfig] = useState(null);
  const [prompt, setPrompt] = useState('');
  const [memoryLogs, setMemoryLogs] = useState([]);
  const [failedQueries, setFailedQueries] = useState([]);
  const [toast, setToast] = useState(null);
  const [rebuilding, setRebuilding] = useState(false);
  const [saving, setSaving] = useState(false);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 5000);
  };

  const fetchAll = async () => {
    try {
      const [cfgRes, promptRes, memRes, fqRes] = await Promise.all([
        fetch(`${API}/config`),
        fetch(`${API}/prompt`),
        fetch(`${API}/memory-logs`),
        fetch(`${API}/failed-queries`),
      ]);
      if (cfgRes.ok) setConfig(await cfgRes.json());
      if (promptRes.ok) { const d = await promptRes.json(); setPrompt(d.prompt || ''); }
      if (memRes.ok) setMemoryLogs(await memRes.json());
      if (fqRes.ok) setFailedQueries(await fqRes.json());
    } catch (e) { console.error(e); }
  };

  useEffect(() => { fetchAll(); }, []);

  const handleSaveConfig = async () => {
    setSaving(true);
    try {
      const [cfgRes, promptRes] = await Promise.all([
        fetch(`${API}/config`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(config) }),
        fetch(`${API}/prompt`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt }) }),
      ]);
      if (cfgRes.ok && promptRes.ok) showToast('Konfigürasyon ve sistem promptu kaydedildi.');
      else showToast('Kayıt sırasında hata oluştu.', 'error');
    } catch (e) { showToast('Sunucu hatası.', 'error'); }
    finally { setSaving(false); }
  };

  const handleRebuildModel = async () => {
    if (!window.confirm('Kurumsal AI modeli yeniden oluşturulsun mu? Bu işlem birkaç dakika sürebilir.')) return;
    setRebuilding(true);
    try {
      const res = await fetch(`${API}/rebuild-model`, { method: 'POST' });
      const data = await res.json();
      if (res.ok) showToast(data.message || 'Model başarıyla yeniden oluşturuldu.');
      else showToast(data.error || 'Model oluşturulamadı.', 'error');
    } catch (e) { showToast('Sunucu hatası: Ollama erişilemiyor.', 'error'); }
    finally { setRebuilding(false); }
  };

  const handleResolveQuery = async (ts) => {
    try {
      const res = await fetch(`${API}/failed-queries/${ts}/resolve`, { method: 'PATCH' });
      if (res.ok) { showToast('Sorgu çözüldü olarak işaretlendi.'); fetchAll(); }
    } catch (e) { console.error(e); }
  };

  return (
    <div className="p-8 space-y-6 animate-fade text-slate-200">
      {toast && (
        <div className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-xl text-sm font-bold shadow-2xl border flex items-center space-x-2
          ${toast.type === 'error' ? 'bg-red-500/10 border-red-500/30 text-red-300' : 'bg-green-500/10 border-green-500/30 text-green-300'}`}>
          {toast.type === 'error' ? <AlertCircle size={16}/> : <CheckCircle size={16}/>}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold font-outfit">AI Kontrol Paneli</h1>
          <p className="text-slate-400 text-sm mt-1">LLM konfigürasyonu, sistem promptu ve karar logları</p>
        </div>
        <div className="flex space-x-3">
          <button onClick={fetchAll} className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-xl text-sm font-bold flex items-center space-x-2 transition-all">
            <RefreshCw size={16}/>
            <span>Yenile</span>
          </button>
          <button onClick={handleRebuildModel} disabled={rebuilding}
            className="bg-purple-600 hover:bg-purple-500 disabled:opacity-60 text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center space-x-2 transition-all shadow-lg shadow-purple-500/20">
            {rebuilding ? <Loader size={16} className="animate-spin"/> : <Zap size={16}/>}
            <span>{rebuilding ? 'Model Oluşturuluyor...' : 'Modeli Yeniden Oluştur'}</span>
          </button>
          <button onClick={handleSaveConfig} disabled={saving}
            className="bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center space-x-2 transition-all shadow-lg shadow-blue-500/20">
            {saving ? <Loader size={16} className="animate-spin"/> : <Save size={16}/>}
            <span>Ayarları Kaydet</span>
          </button>
        </div>
      </div>

      {/* Config + Resources */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* LLM Config */}
        <div className="glass-panel p-6 rounded-2xl space-y-4 border border-white/5">
          <div className="flex items-center space-x-2 text-blue-400 mb-2">
            <Settings size={20}/>
            <h3 className="font-bold">LLM Konfigürasyonu</h3>
          </div>
          {config && (
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-2">Aktif Model</label>
                <select value={config.model || 'bogazici-ai'} onChange={e => setConfig({...config, model: e.target.value})}
                  className="w-full bg-slate-800 border-none rounded-xl p-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                  <option value="bogazici-ai">Boğaziçi AI (Enterprise)</option>
                  <option value="mistral">Mistral (Reasoning)</option>
                  <option value="phi">Phi (Fast Chat)</option>
                  <option value="llama3.2">Llama 3.2</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-2">Sıcaklık (Temp): {config.temperature ?? 0.3}</label>
                  <input type="range" className="w-full accent-blue-500" min="0" max="1" step="0.05"
                    value={config.temperature ?? 0.3} onChange={e => setConfig({...config, temperature: parseFloat(e.target.value)})}/>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-2">Max Tokens</label>
                  <input type="number" className="w-full bg-slate-800 border-none rounded-xl p-2 text-sm outline-none"
                    value={config.maxTokens ?? 400} onChange={e => setConfig({...config, maxTokens: parseInt(e.target.value)})}/>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* System Resources */}
        <div className="glass-panel p-6 rounded-2xl space-y-4 border border-white/5">
          <div className="flex items-center space-x-2 text-purple-400 mb-2">
            <Activity size={20}/>
            <h3 className="font-bold">Sistem Kaynakları</h3>
          </div>
          <div className="space-y-4">
            {[
              { label: 'Ollama API', icon: Cpu, value: 'localhost:11434', color: 'text-green-400', bar: null },
              { label: 'Vektör DB Boyutu', icon: Database, value: 'vector_store.json', color: 'text-blue-400', bar: null },
              { label: 'Hafıza Oturumu', icon: Activity, value: `${memoryLogs.length} aktif`, color: 'text-purple-400', bar: memoryLogs.length > 0 ? Math.min(memoryLogs.length * 10, 100) : 5 },
            ].map((item, i) => (
              <div key={i}>
                <div className="flex justify-between items-center text-sm mb-1">
                  <span className="text-slate-400 flex items-center space-x-2"><item.icon size={14}/><span>{item.label}</span></span>
                  <span className={`${item.color} font-mono font-bold text-xs`}>{item.value}</span>
                </div>
                {item.bar !== null && (
                  <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-purple-500 h-full transition-all" style={{ width: `${item.bar}%` }}/>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* System Prompt Editor */}
      <div className="glass-panel p-6 rounded-2xl border border-white/5">
        <div className="flex items-center space-x-2 text-green-400 mb-4">
          <Terminal size={18}/>
          <h3 className="font-bold">Sistem Promptu</h3>
        </div>
        <textarea value={prompt} onChange={e => setPrompt(e.target.value)} rows={8}
          className="w-full bg-slate-900/50 border border-slate-700/50 rounded-xl p-4 text-sm font-mono text-slate-300 focus:ring-2 focus:ring-blue-500 outline-none resize-none"
          placeholder="Asistanın kişiliğini ve talimatlarını buraya yazın..."/>
      </div>

      {/* Failed Queries */}
      {failedQueries.length > 0 && (
        <div className="glass-panel p-6 rounded-2xl border border-white/5">
          <h3 className="font-bold text-white mb-4 flex items-center space-x-2">
            <AlertCircle size={16} className="text-red-400"/>
            <span>Çözülemeyen Sorgular ({failedQueries.length})</span>
          </h3>
          <div className="space-y-2">
            {failedQueries.slice(0, 10).map((q, i) => (
              <div key={i} className="flex items-start justify-between p-3 rounded-xl bg-slate-900/50 border border-red-500/10 gap-4">
                <div>
                  <p className="text-sm text-slate-300">{q.query || q.message}</p>
                  <p className="text-[10px] text-slate-500 mt-1 font-mono">{q.timestamp ? new Date(q.timestamp).toLocaleString('tr-TR') : ''}</p>
                </div>
                {!q.resolved && (
                  <button onClick={() => handleResolveQuery(q.timestamp)}
                    className="shrink-0 text-xs px-3 py-1.5 rounded-lg bg-green-500/10 text-green-400 hover:bg-green-500/20 font-bold border border-green-500/20">
                    Çözüldü
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Memory Logs */}
      <div className="glass-panel p-6 rounded-2xl border border-white/5">
        <h3 className="font-bold text-white mb-4">Hafıza & Bağlam Logları</h3>
        <div className="bg-slate-900/50 rounded-xl p-4 font-mono text-[11px] text-slate-400 h-48 overflow-y-auto space-y-1.5">
          {memoryLogs.length === 0 ? (
            <p className="text-slate-600">Henüz aktif oturum verisi yok.</p>
          ) : memoryLogs.slice(0, 20).map((log, i) => (
            <p key={i}>
              <span className="text-blue-400">[{log.userId || 'sys'}]</span>
              {' '}<span className="text-slate-500">{log.role}:</span>
              {' '}{typeof log === 'string' ? log : (log.content || JSON.stringify(log)).substring(0, 120)}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}
