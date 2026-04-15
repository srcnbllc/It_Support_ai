import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit2, CheckCircle, AlertCircle, X, Save } from 'lucide-react';

const API = '/admin';

export default function FAQ() {
  const [faqs, setFaqs] = useState([]);
  const [toast, setToast] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editIndex, setEditIndex] = useState(null);
  const [form, setForm] = useState({ category: '', question: '', solution: '' });

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchFAQs = async () => {
    try {
      const res = await fetch(`${API}/faq`);
      if (res.ok) setFaqs(await res.json());
    } catch (e) { console.error(e); }
  };

  useEffect(() => { fetchFAQs(); }, []);

  const openAdd = () => { setForm({ category: '', question: '', solution: '' }); setEditIndex(null); setShowModal(true); };
  const openEdit = (i) => {
    const f = faqs[i];
    setForm({ category: f.category || '', question: f.question || '', solution: Array.isArray(f.solution) ? f.solution.join('\n') : (f.solution || '') });
    setEditIndex(i);
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.question.trim()) return showToast('Soru boş olamaz.', 'error');
    const body = { ...form, solution: form.solution.split('\n').filter(s => s.trim()) };
    try {
      let res;
      if (editIndex !== null) {
        res = await fetch(`${API}/faq/${editIndex}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      } else {
        res = await fetch(`${API}/faq`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      }
      if (res.ok) { showToast(editIndex !== null ? 'SSS güncellendi.' : 'SSS eklendi.'); fetchFAQs(); setShowModal(false); }
      else { const d = await res.json(); showToast(d.error || 'Hata.', 'error'); }
    } catch (e) { showToast('Sunucu hatası.', 'error'); }
  };

  const handleDelete = async (index) => {
    if (!window.confirm('Bu soruyu silmek istiyor musunuz?')) return;
    try {
      const res = await fetch(`${API}/faq/${index}`, { method: 'DELETE' });
      if (res.ok) { showToast('SSS silindi.'); fetchFAQs(); }
      else showToast('Silme başarısız.', 'error');
    } catch (e) { showToast('Hata.', 'error'); }
  };

  const catColor = (cat) => {
    const map = { 'BT': 'text-blue-400 bg-blue-500/10', 'Genel': 'text-slate-400 bg-slate-700', 'VPN': 'text-purple-400 bg-purple-500/10', 'Donanım': 'text-orange-400 bg-orange-500/10' };
    return map[cat] || 'text-slate-400 bg-slate-700';
  };

  return (
    <div className="p-8 space-y-6 animate-fade">
      {toast && (
        <div className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-xl text-sm font-bold shadow-2xl border flex items-center space-x-2
          ${toast.type === 'error' ? 'bg-red-500/10 border-red-500/30 text-red-300' : 'bg-green-500/10 border-green-500/30 text-green-300'}`}>
          {toast.type === 'error' ? <AlertCircle size={16}/> : <CheckCircle size={16}/>}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-lg rounded-2xl border border-white/10 p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold font-outfit">{editIndex !== null ? 'SSS Düzenle' : 'Yeni Soru Ekle'}</h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-white/10"><X size={18}/></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-[10px] uppercase tracking-widest text-slate-500 font-bold block mb-1">Kategori</label>
                <input value={form.category} onChange={e => setForm({...form, category: e.target.value})} placeholder="BT, Genel, VPN..." className="w-full bg-slate-800 rounded-xl p-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"/>
              </div>
              <div>
                <label className="text-[10px] uppercase tracking-widest text-slate-500 font-bold block mb-1">Soru</label>
                <input value={form.question} onChange={e => setForm({...form, question: e.target.value})} placeholder="Kullanıcı ne soruyor?" className="w-full bg-slate-800 rounded-xl p-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"/>
              </div>
              <div>
                <label className="text-[10px] uppercase tracking-widest text-slate-500 font-bold block mb-1">Çözüm (Her satır ayrı adım)</label>
                <textarea value={form.solution} onChange={e => setForm({...form, solution: e.target.value})} rows={4} placeholder="Adım 1&#10;Adım 2&#10;Adım 3" className="w-full bg-slate-800 rounded-xl p-3 text-sm outline-none focus:ring-2 focus:ring-blue-500 resize-none"/>
              </div>
            </div>
            <button onClick={handleSave} className="w-full bg-blue-600 hover:bg-blue-500 text-white py-3 rounded-xl font-bold flex items-center justify-center space-x-2 transition-all">
              <Save size={16}/><span>Kaydet</span>
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold font-outfit">SSS Bankası</h1>
          <p className="text-slate-400 text-sm mt-1">Sıkça sorulan soruların yönetimi — AI yanıt havuzuna entegre</p>
        </div>
        <button onClick={openAdd} className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center space-x-2 transition-all">
          <Plus size={16}/><span>Yeni Soru Ekle</span>
        </button>
      </div>

      {/* Table */}
      <div className="glass-panel rounded-2xl overflow-hidden border border-white/5">
        <div className="px-6 py-3 bg-slate-800/30 text-xs text-slate-500 font-mono">
          {faqs.length} kayıt bulundu
        </div>
        <table className="w-full text-left">
          <thead className="bg-slate-800/50 text-slate-400 text-xs uppercase tracking-widest font-bold">
            <tr>
              <th className="px-6 py-4">Soru</th>
              <th className="px-6 py-4">Kategori</th>
              <th className="px-6 py-4">Çözüm Adımları</th>
              <th className="px-6 py-4 text-right">İşlem</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {faqs.length === 0 ? (
              <tr><td colSpan={4} className="px-6 py-12 text-center text-slate-500">SSS bulunamadı.</td></tr>
            ) : faqs.map((faq, i) => (
              <tr key={i} className="hover:bg-white/5 transition-colors">
                <td className="px-6 py-4 text-sm font-medium text-white max-w-xs">{faq.question}</td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded-md text-[10px] uppercase font-bold ${catColor(faq.category)}`}>{faq.category || 'Genel'}</span>
                </td>
                <td className="px-6 py-4 text-xs text-slate-400">
                  {Array.isArray(faq.solution) ? `${faq.solution.length} adım` : (faq.solution ? '1 adım' : '—')}
                </td>
                <td className="px-6 py-4 text-right space-x-2">
                  <button onClick={() => openEdit(i)} className="text-slate-400 hover:text-blue-400 p-1.5 rounded-lg hover:bg-blue-400/10 transition-colors"><Edit2 size={15}/></button>
                  <button onClick={() => handleDelete(i)} className="text-slate-400 hover:text-red-400 p-1.5 rounded-lg hover:bg-red-400/10 transition-colors"><Trash2 size={15}/></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
