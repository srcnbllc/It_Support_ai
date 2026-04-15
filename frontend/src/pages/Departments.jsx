import React, { useState, useEffect } from "react";
import { 
    Plus, Trash2, Network, User, Edit3, 
    Check, X, Shield, Users, Briefcase, Landmark, Loader2, ChevronDown
} from "lucide-react";

/**
 * Boğaziçi-AI Enterprise - Professional Org Chart (TOP-DOWN VERSION)
 * High-fidelity hierarchical tree visualization with horizontal distribution.
 * Senior Architect Level Implementation.
 */

const API = '/admin';

export default function Departments() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [showModal, setShowModal] = useState(false);
  
  // Form State
  const [form, setForm] = useState({ 
    id: null,
    name: "", 
    manager: "", 
    title: "", 
    parentId: null, 
    type: "UNIT" 
  });

  const UNIT_TYPES = [
    { id: "MAIN", label: "Genel Müdürlük", icon: Landmark, color: "text-rose-400", bg: "bg-rose-400/10", border: 'border-rose-500/30' },
    { id: "DIRECTORATE", label: "Direktörlük / Müdürlük", icon: Shield, color: "text-blue-400", bg: "bg-blue-400/10", border: 'border-blue-500/30' },
    { id: "CHIEFDOM", label: "Şeflik", icon: Briefcase, color: "text-amber-400", bg: "bg-amber-400/10", border: 'border-amber-500/30' },
    { id: "UNIT", label: "Birim / Ekip", icon: Users, color: "text-emerald-400", bg: "bg-emerald-400/10", border: 'border-emerald-500/30' }
  ];

  useEffect(() => {
    fetchDepartments();
  }, []);

  const fetchDepartments = async () => {
    try {
      const res = await fetch(`${API}/units`);
      if (res.ok) {
        const data = await res.json();
        setDepartments(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const showFeedback = (msg, type = 'success') => {
      setFeedback({ msg, type });
      setTimeout(() => setFeedback(null), 4000);
  };

  const saveDept = async (e) => {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`${API}/units`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });
      if (res.ok) {
        showFeedback("Hiyerarşi başarıyla güncellendi.", "success");
        setShowModal(false);
        await fetchDepartments();
      } else {
          showFeedback("Kayıt sırasında teknik bir hata oluştu.", "error");
      }
    } catch (e) { 
        showFeedback("Sunucu bağlantı hatası.", "error");
    } finally {
        setSaving(false);
    }
  };

  const deleteDept = async (id) => {
    if (!window.confirm("Bu birimi ve tüm alt hiyerarşisini silmek istediğinize emin misiniz?")) return;
    try {
      const res = await fetch(`${API}/units/${id}`, { method: "DELETE" });
      if (res.ok) {
          showFeedback("Hiyerarşi dalı başarıyla silindi.");
          fetchDepartments();
      }
    } catch (e) { console.error(e); }
  };

  const handleEdit = (dept) => {
      setForm({
          id: dept.id,
          name: dept.name || "",
          manager: dept.manager || "",
          type: dept.type || "UNIT",
          parentId: dept.parentId || null
      });
      setShowModal(true);
  };

  // Node Component for TOP-DOWN Tree Visualization
  const OrgNode = ({ dept }) => {
    const children = departments.filter(d => d.parentId === dept.id);
    const IconStyle = UNIT_TYPES.find(t => t.id === (dept.type || "UNIT")) || UNIT_TYPES[3];

    return (
      <div className="flex flex-col items-center relative">
        {/* Node itself */}
        <div className={`glass-panel p-6 rounded-[32px] border-2 ${IconStyle.border} flex flex-col gap-4 min-w-[280px] transition-all hover:scale-[1.05] hover:bg-white/[0.04] shadow-2xl relative z-10 bg-slate-900/40 group mb-12`}>
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-2xl ${IconStyle.bg} flex items-center justify-center ${IconStyle.color} shadow-inner border border-white/5`}>
                        <IconStyle.icon size={24} />
                    </div>
                    <div>
                        <h4 className="font-black text-white text-base tracking-tight leading-none">{dept.name}</h4>
                        <span className={`inline-block mt-2 px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-widest ${IconStyle.bg} ${IconStyle.color}`}>
                             {IconStyle.label}
                        </span>
                    </div>
                </div>
                
                <div className="flex flex-col gap-1 opacity-10 group-hover:opacity-100 transition-all">
                    <button onClick={() => { setForm({ id: null, name: "", manager: "", parentId: dept.id, type: "UNIT" }); setShowModal(true); }} className="w-8 h-8 flex items-center justify-center bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 rounded-lg">
                        <Plus size={16} />
                    </button>
                    <button onClick={() => handleEdit(dept)} className="w-8 h-8 flex items-center justify-center bg-slate-500/10 text-slate-400 hover:bg-slate-500/20 rounded-lg">
                        <Edit3 size={16} />
                    </button>
                    <button onClick={() => deleteDept(dept.id)} className="w-8 h-8 flex items-center justify-center bg-red-500/10 text-red-500 hover:bg-red-500/20 rounded-lg">
                        <Trash2 size={16} />
                    </button>
                </div>
            </div>

            <div className="flex items-center gap-2 pt-3 border-t border-white/5 mt-auto">
                <div className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center">
                    <User size={12} className="text-slate-400" />
                </div>
                <span className="text-[10px] font-bold text-slate-300">{dept.manager || "Atanmamış"}</span>
            </div>
        </div>

        {/* Tree Connection Logic (Top-Down) */}
        {children.length > 0 && (
          <>
            {/* Vertical Line Connector (Downwards from parent) */}
            <div className="absolute top-[calc(100%-48px)] w-[2px] h-[48px] bg-slate-700/50"></div>
            
            <div className="flex flex-row gap-8 relative pt-0">
                {/* Horizontal Connection Bar */}
                {children.length > 1 && (
                    <div 
                        className="absolute top-0 h-[2px] bg-slate-700/50"
                        style={{ 
                            left: `calc(100% / (2 * ${children.length}))`,
                            right: `calc(100% / (2 * ${children.length}))`
                        }}
                    ></div>
                )}
                
                {children.map((child, idx) => (
                    <div key={child.id} className="flex flex-col items-center relative">
                        {/* Vertical line from bar to child node */}
                        <div className="w-[2px] h-[30px] bg-slate-700/50"></div>
                        <OrgNode dept={child} />
                    </div>
                ))}
            </div>
          </>
        )}
      </div>
    );
  };

  return (
    <div className="p-8 space-y-10 animate-fade min-h-screen bg-[#0f172a] text-white">
      {/* Toast Feedback */}
      {feedback && (
          <div className={`fixed top-12 right-12 z-[200] px-8 py-5 rounded-3xl shadow-2xl border-2 flex items-center gap-4 animate-in slide-in-from-right-10 duration-300 ${
              feedback.type === 'success' ? 'bg-green-600/10 border-green-500/50 text-green-400' : 'bg-red-600/10 border-red-500/50 text-red-400'
          }`}>
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${feedback.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`}>
                  {feedback.type === 'success' ? <Check size={18} className="text-white"/> : <X size={18} className="text-white"/>}
              </div>
              <span className="font-black tracking-wide">{feedback.msg}</span>
          </div>
      )}

      {/* Header */}
      <div className="flex justify-between items-center max-w-7xl mx-auto w-full">
        <div>
          <h1 className="text-5xl font-black font-outfit tracking-tighter bg-gradient-to-r from-white to-slate-500 bg-clip-text text-transparent">Organizasyon Mimarisi</h1>
          <p className="text-slate-400 text-lg mt-2 flex items-center gap-3 font-medium opacity-80">
            <Network size={20} className="text-blue-500" />
            Üst-alt birim hiyerarşisini yukarıdan aşağıya merkezlenmiş ağaç yapısıyla yönetin.
          </p>
        </div>
        <button 
            onClick={() => { setForm({ id: null, name: "", manager: "", parentId: null, type: "MAIN" }); setShowModal(true); }}
            className="bg-blue-600 hover:bg-blue-500 text-white px-10 py-5 rounded-[28px] font-black flex items-center gap-4 shadow-2xl shadow-blue-500/30 transition-all hover:scale-105 active:scale-95 group"
        >
            <Plus size={24} className="group-hover:rotate-90 transition-transform" />
            YENİ ÜST BİRİM
        </button>
      </div>

      {/* Organizational Field - CENTERED TREE */}
      <div className="glass-panel p-20 rounded-[64px] border border-white/5 overflow-x-auto min-h-[85vh] bg-slate-900/40 relative shadow-inner flex justify-center items-start">
        <div className="relative z-10 py-10 inline-block min-w-full text-center">
            {loading ? (
                <div className="flex flex-col items-center justify-center py-60 text-slate-500 gap-6">
                    <Loader2 className="w-16 h-16 text-blue-600 animate-spin" />
                    <span className="font-black text-xs uppercase tracking-[0.5em] text-blue-500">AĞAÇ YAPISI OLUŞTURULUYOR</span>
                </div>
            ) : (
                <div className="flex flex-col items-center">
                    {departments.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-60 text-center space-y-8 animate-pulse">
                            <div className="w-32 h-32 bg-slate-800/20 border-4 border-dashed border-slate-700 rounded-full flex items-center justify-center text-slate-800 text-6xl">🏢</div>
                            <div>
                                <h3 className="text-3xl font-black text-white/20">Hiyerarşi Tanımsız</h3>
                            </div>
                        </div>
                    ) : (
                        departments.filter(d => !d.parentId).map(rootDept => (
                            <OrgNode key={rootDept.id} dept={rootDept} />
                        ))
                    )}
                </div>
            )}
        </div>
      </div>

      {/* Improved Editor Modal */}
      {showModal && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center bg-slate-950/95 backdrop-blur-3xl p-6">
            <div className="glass-panel w-full max-w-2xl p-12 rounded-[50px] border border-white/10 shadow-2xl space-y-10 animate-fade text-white relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent"></div>
                
                <div className="flex justify-between items-center px-2">
                    <div className="flex items-center gap-5">
                        <div className="w-16 h-16 bg-blue-600 text-white rounded-3xl flex items-center justify-center shadow-2xl shadow-blue-500/40">
                            {form.id ? <Edit3 size={32} /> : <Plus size={32} />}
                        </div>
                        <div>
                            <h3 className="text-3xl font-black font-outfit tracking-tight">{form.id ? 'Birimi Düzenle' : 'Yeni Birim Ekle'}</h3>
                            <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.3em] mt-1">Veri & Hiyerarşi Modifikasyonu</p>
                        </div>
                    </div>
                    <button onClick={() => setShowModal(false)} className="w-12 h-12 flex items-center justify-center text-slate-500 hover:text-white hover:bg-white/5 rounded-2xl transition-all">
                        <X size={32} />
                    </button>
                </div>
                
                <form onSubmit={saveDept} className="grid grid-cols-2 gap-8 px-2">
                    <div className="col-span-2">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] block mb-4 ml-1">Birim / Departman Ismi</label>
                        <input className="w-full bg-[#0f172a] border border-white/10 rounded-3xl p-5 text-xl font-bold text-white focus:border-blue-500 outline-none transition-all" 
                               value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="ör: BT Sistem Destek Şefliği" required/>
                    </div>
                    
                    <div className="col-span-2">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] block mb-4 ml-1">Hiyerarşik Üst Bağ (Parent)</label>
                        <div className="relative group">
                            <select className="w-full bg-[#0f172a] border border-white/10 rounded-3xl p-5 text-lg font-bold text-white outline-none appearance-none cursor-pointer focus:border-blue-500"
                                    value={form.parentId || ""} onChange={e => setForm({...form, parentId: e.target.value || null})}>
                                <option value="">--- ÜST BİRİM YOK (KÖK DİZİN) ---</option>
                                {departments.filter(d => d.id !== form.id).map(d => (
                                    <option key={d.id} value={d.id}>{d.name}</option>
                                ))}
                            </select>
                            <ChevronDown className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                        </div>
                    </div>

                    <div>
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] block mb-4 ml-1">Sorumlu Yönetici</label>
                        <input className="w-full bg-[#0f172a] border border-white/10 rounded-3xl p-5 text-lg font-bold text-white outline-none focus:border-blue-500" 
                               value={form.manager} onChange={e => setForm({...form, manager: e.target.value})} placeholder="Ad Soyad"/>
                    </div>

                    <div>
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] block mb-4 ml-1">Birim Tipi</label>
                        <div className="relative">
                            <select className="w-full bg-[#0f172a] border border-white/10 rounded-3xl p-5 text-lg font-bold text-white outline-none appearance-none cursor-pointer focus:border-blue-500"
                                    value={form.type} onChange={e => setForm({...form, type: e.target.value})}>
                                {UNIT_TYPES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                            </select>
                            <ChevronDown className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                        </div>
                    </div>

                    <div className="col-span-2 flex gap-4 pt-6">
                        <button type="submit" disabled={saving} className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-black py-5 rounded-[30px] transition-all shadow-2xl shadow-blue-500/30 active:scale-95 flex items-center justify-center gap-3">
                            {saving ? <Loader2 className="animate-spin" size={24}/> : <><Check size={24}/> {form.id ? 'GÜNCELLEMEYİ KAYDET' : 'ŞEMAYA EKLE'}</>}
                        </button>
                        <button type="button" onClick={() => setShowModal(false)} className="px-12 py-5 bg-slate-800 text-slate-400 font-black rounded-[30px] hover:bg-slate-700 transition-all">
                            İPTAL
                        </button>
                    </div>
                </form>
            </div>
        </div>
      )}
    </div>
  );
}
