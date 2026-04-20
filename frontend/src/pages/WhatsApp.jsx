import React, { useState, useEffect } from "react";
import { 
    MessageSquare, Settings, Save, Shield, CheckCircle, 
    RefreshCw, Smartphone, Key, Globe, Activity, X, AlertCircle, Info
} from "lucide-react";

const API = '/admin';

export default function WhatsApp() {
  const [config, setConfig] = useState({
    enabled: false,
    apiKey: "",
    phoneNumberId: "",
    businessAccountId: "",
    webhookUrl: `${window.location.origin}/api/whatsapp/webhook`,
    verifyToken: "BOGAZICI_AI_SECURE_TOKEN"
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const res = await fetch(`${API}/config`);
      if (res.ok) {
        const fullConfig = await res.json();
        if (fullConfig.whatsapp) setConfig({ ...config, ...fullConfig.whatsapp });
      }
    } catch (e) {
      showFeedback("Yapılandırma yüklenemedi.", "error");
    } finally {
      setLoading(false);
    }
  };

  const showFeedback = (msg, type = 'success') => {
      setFeedback({ msg, type });
      setTimeout(() => setFeedback(null), 5000);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${API}/config`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ whatsapp: config })
      });
      if (res.ok) {
        showFeedback("WhatsApp yapılandırması başarıyla güncellendi.");
      } else {
        showFeedback("Kayıt sırasında hata oluştu.", "error");
      }
    } catch (e) {
      showFeedback("Sunucu bağlantı hatası.", "error");
    } finally {
      setSaving(false);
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
          <h1 className="text-5xl font-black text-white font-outfit tracking-tighter">WhatsApp Gateway</h1>
          <p className="text-slate-400 text-lg mt-3 flex items-center gap-3 font-medium">
            <Smartphone size={20} className="text-green-500" />
            Meta Cloud API üzerinden kurumsal WhatsApp bota erişim ve webhook yönetimi.
          </p>
        </div>
        <div className={`px-6 py-3 rounded-2xl text-xs font-black flex items-center gap-3 border-2 transition-all ${
            config.enabled 
            ? 'bg-green-500/10 text-green-500 border-green-500/30' 
            : 'bg-red-500/10 text-red-500 border-red-500/30 opacity-50'
        }`}>
            <Activity size={18} className={config.enabled ? 'animate-pulse' : ''} />
            {config.enabled ? 'GATEWAY AKTİF' : 'SERVİS DURDURULDU'}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-12">
        {/* Core Settings */}
        <div className="glass-panel p-10 rounded-[40px] border border-white/5 space-y-10 shadow-2xl relative overflow-hidden bg-slate-900/10">
            <div className="absolute top-0 right-0 p-8 opacity-5">
                <Smartphone size={120} className="text-white" />
            </div>
            
            <h3 className="text-2xl font-black text-white flex items-center gap-4 relative">
                <Shield size={28} className="text-green-500" />
                Meta API Kimlik Doğrulama
            </h3>
            
            <div className="space-y-8 relative">
                <div className="flex items-center justify-between p-6 bg-slate-900/60 rounded-[28px] border border-white/5 hover:border-green-500/30 transition-all">
                    <div>
                        <h4 className="text-lg font-black text-white">Servis Durumu</h4>
                        <p className="text-[10px] text-slate-500 font-black uppercase tracking-[0.2em] mt-1">Kanal trafiğini bot üzerinden yönet</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer scale-125 mr-2">
                        <input type="checkbox" className="sr-only peer" checked={config.enabled} onChange={e => setConfig({...config, enabled: e.target.checked})}/>
                        <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600"></div>
                    </label>
                </div>

                <div className="space-y-4">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] block ml-1">System User Access Token</label>
                    <div className="relative group">
                        <Key className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-500 transition-colors" size={20} />
                        <input type="password" placeholder="EAAB..." className="w-full bg-[#0f172a] border-2 border-white/5 rounded-3xl p-5 pl-14 text-lg font-bold text-white focus:border-blue-500 outline-none transition-all shadow-inner"
                               value={config.apiKey} onChange={e => setConfig({...config, apiKey: e.target.value})} />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                    <div>
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] block mb-4 ml-1">Phone Number ID</label>
                        <input type="text" placeholder="102938..." className="w-full bg-[#0f172a] border-2 border-white/5 rounded-3xl p-5 text-lg font-bold text-white outline-none focus:border-blue-500 transition-all"
                               value={config.phoneNumberId} onChange={e => setConfig({...config, phoneNumberId: e.target.value})} />
                    </div>
                    <div>
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] block mb-4 ml-1">Business Account ID</label>
                        <input type="text" placeholder="592837..." className="w-full bg-[#0f172a] border-2 border-white/5 rounded-3xl p-5 text-lg font-bold text-white outline-none focus:border-blue-500 transition-all"
                               value={config.businessAccountId} onChange={e => setConfig({...config, businessAccountId: e.target.value})} />
                    </div>
                </div>
            </div>
        </div>

        {/* Webhook Settings */}
        <div className="glass-panel p-10 rounded-[40px] border border-white/5 space-y-10 shadow-2xl bg-slate-900/10">
            <h3 className="text-2xl font-black text-white flex items-center gap-4">
                <Globe size={28} className="text-blue-400" />
                Webhook Yapılandırması
            </h3>
            
            <div className="p-6 bg-blue-500/5 rounded-3xl border border-blue-500/10 flex items-start gap-5">
                <Info size={24} className="text-blue-400 shrink-0 mt-1" />
                <p className="text-sm font-medium text-slate-400 leading-relaxed">
                    Meta Business Dashboard üzerinden gelen mesajları aşağıdaki URL'e yönlendirerek akıllı asistan ile kurumsal verileriniz arasında köprü kurun.
                </p>
            </div>

            <div className="space-y-8">
                <div>
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] block mb-4 ml-1">Callback URL (Dinamik)</label>
                    <div className="bg-[#0f172a] p-6 rounded-3xl border-2 border-white/5 font-mono text-xs text-blue-400 break-all shadow-inner flex justify-between items-center group">
                        <span>{config.webhookUrl}</span>
                        <div className="px-3 py-1 bg-blue-500/10 rounded-lg text-[10px] font-black opacity-0 group-hover:opacity-100 transition-all cursor-pointer">KOPYALA</div>
                    </div>
                </div>
                <div>
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] block mb-4 ml-1">Verify Token (Güvenlik İşareti)</label>
                    <input type="text" placeholder="Örn: BogaziciAI2026" className="w-full bg-[#0f172a] border-2 border-white/5 rounded-3xl p-5 text-lg font-bold text-white focus:border-blue-500 outline-none transition-all shadow-inner"
                           value={config.verifyToken} onChange={e => setConfig({...config, verifyToken: e.target.value})} />
                </div>
                
                <div className="flex items-center gap-4 p-5 bg-amber-500/5 rounded-2xl border border-amber-500/10">
                    <AlertCircle size={20} className="text-amber-500 shrink-0" />
                    <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">
                        Dikkat: Sadece HTTPS protokolü desteklenmektedir.
                    </p>
                </div>
            </div>
        </div>
      </div>

      <div className="flex justify-end pt-8">
        <button onClick={handleSave} disabled={saving}
                className="bg-blue-600 hover:bg-blue-500 text-white px-12 py-5 rounded-[28px] font-black flex items-center gap-4 shadow-2xl shadow-blue-500/40 transition-all hover:scale-105 active:scale-95 disabled:opacity-50">
            {saving ? <RefreshCw size={24} className="animate-spin" /> : <Save size={24} />}
            YAPILANDIRMAYI KURUMSAL OLARAK KAYDET
        </button>
      </div>
    </div>
  );
}
