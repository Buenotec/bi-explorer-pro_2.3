
import React, { useState, useMemo, useEffect } from 'react';
import { CATEGORIES, MOCK_USER } from '../constants';
import { ReportCard } from '../components/ReportCard';
import { Filter, Search, Sparkles, TrendingUp, Loader2, X, Lightbulb, ChevronRight, Users } from 'lucide-react';
import { useApp } from '../App';
import { getAIOptimizationSuggestions } from '../services/geminiService';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList } from 'recharts';
import { useNavigate } from 'react-router-dom';

export const Dashboard: React.FC = () => {
  const { reports, setReports, config, currentUser, users, logs } = useApp();
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [aiInsight, setAiInsight] = useState<{ suggestions: string[], costInsight: string } | null>(null);
  const [loadingAI, setLoadingAI] = useState(false);
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  const [collabFilter, setCollabFilter] = useState('Este Mês');

  const collaboratorData = useMemo(() => {
    return users.slice(0, 5).map((user, index) => {
      // Check if we have real logs for this user
      const userLogs = logs.filter(l => l.user === user.name);
      const realAccesses = userLogs.reduce((acc, l) => acc + l.accessCount, 0);

      if (realAccesses > 0) {
        return {
          name: user.name.split(' ')[0] + (user.name.split(' ')[1] ? ` ${user.name.split(' ')[1].charAt(0)}.` : ''),
          accesses: realAccesses,
          color: [config.primaryColor, '#10b981', '#f59e0b', '#6366f1', '#ec4899'][index % 5]
        };
      }

      // Fallback to mock calculation
      const seed = user.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
      let baseAccess = 10 + (seed % 50);
      
      if (collabFilter === 'Esta Semana') baseAccess *= 2;
      if (collabFilter === 'Este Mês') baseAccess *= 5;
      if (collabFilter === 'Este Ano') baseAccess *= 20;
      if (collabFilter === 'Hoje') baseAccess = Math.floor(baseAccess / 10);

      const colors = [config.primaryColor, '#10b981', '#f59e0b', '#6366f1', '#ec4899'];
      
      return {
        name: user.name.split(' ')[0] + (user.name.split(' ')[1] ? ` ${user.name.split(' ')[1].charAt(0)}.` : ''),
        accesses: baseAccess,
        color: colors[index % colors.length]
      };
    });
  }, [users, collabFilter, config.primaryColor, logs]);

  useEffect(() => {
    const fetchAI = async () => {
      if (!reports || reports.length === 0) return;
      setLoadingAI(true);
      try {
        const suggestions = await getAIOptimizationSuggestions(reports);
        setAiInsight(suggestions);
      } catch (error) {
        console.error("AI Insight error:", error);
      } finally {
        setLoadingAI(false);
      }
    };
    fetchAI();
  }, [reports]);

  const filteredReports = useMemo(() => {
    return reports.filter(r => {
      const matchesCategory = selectedCategory === 'Todos' || r.category === selectedCategory;
      const matchesSearch = r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            r.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [reports, selectedCategory, searchQuery]);

  const handleToggleFavorite = (id: string) => {
    setReports(reports.map(r => r.id === id ? { ...r, isFavorite: !r.isFavorite } : r));
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <section className="relative overflow-hidden rounded-3xl p-8 md:p-12 text-white shadow-2xl transition-all duration-500" style={{ backgroundColor: config.primaryColor }}>
        <div className="relative z-10 max-w-2xl">
          <div className="flex items-center gap-2 mb-4">
             <div className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-2">
               {loadingAI ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3 text-amber-300" />} 
               Insights de IA Ativos
             </div>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold mb-4 leading-tight">
            Olá, {currentUser.name.split(' ')[0]}! Seu Hub de BI está pronto.
          </h1>
          <p className="text-indigo-100 text-lg mb-8 opacity-90">
            {loadingAI ? 'Analisando seus dados...' : 
              aiInsight?.suggestions[0] || 'Baseado no seu uso recente, temos novas recomendações para você.'}
          </p>
          <div className="flex gap-4">
            <button 
              onClick={() => setIsAIModalOpen(true)}
              className="px-6 py-3 bg-white text-indigo-600 font-bold rounded-xl hover:shadow-xl transition-all flex items-center gap-2 active:scale-95" 
              style={{ color: config.primaryColor }}
            >
              <Sparkles className="w-4 h-4" /> Ver Insights de IA
            </button>
            <button 
              onClick={() => navigate('/governanca')}
              className="px-6 py-3 bg-white/10 border border-white/20 text-white font-bold rounded-xl hover:bg-white/20 transition-all backdrop-blur-sm active:scale-95"
            >
              Ver Governança
            </button>
          </div>
        </div>
        
        <div className="absolute top-0 right-0 w-1/3 h-full opacity-10 pointer-events-none">
          <TrendingUp className="w-full h-full text-white" strokeWidth={1} />
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-8">
          <div className="flex flex-col md:flex-row gap-6 items-center justify-between">
            <div className="flex items-center gap-2 overflow-x-auto pb-2 w-full md:w-auto custom-scrollbar">
              {CATEGORIES.map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-5 py-2.5 rounded-2xl text-sm font-bold whitespace-nowrap transition-all duration-300 ${
                    selectedCategory === cat 
                      ? 'text-white shadow-xl scale-105' 
                      : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:border-indigo-500'
                  }`}
                  style={selectedCategory === cat ? { backgroundColor: config.primaryColor } : {}}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-80 group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 group-focus-within:text-indigo-500 transition-colors" />
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Busca rápida..."
                className="w-full pl-12 pr-4 py-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[1.25rem] text-sm focus:ring-2 outline-none shadow-sm transition-all dark:text-white"
                style={{ '--tw-ring-color': config.primaryColor } as any}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
            {filteredReports.map(report => (
              <ReportCard 
                key={report.id} 
                report={report} 
                onToggleFavorite={handleToggleFavorite} 
              />
            ))}
          </div>

          {filteredReports.length === 0 && (
            <div className="py-32 text-center bg-slate-50 dark:bg-slate-900/50 rounded-[3rem] border-2 border-dashed border-slate-200 dark:border-slate-800">
              <div className="w-20 h-20 bg-white dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-6 shadow-xl">
                 <Filter className="text-slate-400 w-10 h-10" />
              </div>
              <h3 className="text-2xl font-bold text-slate-800 dark:text-white">Nenhum relatório encontrado</h3>
              <p className="text-slate-500 mt-2 max-w-xs mx-auto">Tente ajustar seus filtros ou termos de busca para encontrar o que precisa.</p>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 space-y-8 lg:sticky lg:top-8">
          <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 border border-slate-200 dark:border-slate-800 shadow-xl shadow-slate-200/50 dark:shadow-none">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-xl font-bold dark:text-white flex items-center gap-3">
                <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-xl">
                  <Users className="w-5 h-5 text-indigo-600" />
                </div>
                Acessos
              </h3>
              <select 
                value={collabFilter}
                onChange={(e) => setCollabFilter(e.target.value)}
                className="text-[11px] font-extrabold text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl uppercase tracking-wider outline-none border-none cursor-pointer hover:bg-slate-200 transition-colors"
              >
                <option value="Hoje">Hoje</option>
                <option value="Esta Semana">Esta Semana</option>
                <option value="Este Mês">Este Mês</option>
                <option value="Este Ano">Este Ano</option>
              </select>
            </div>
            
            <div className="h-64 w-full mb-8">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={collaboratorData} layout="vertical" margin={{ left: 30, right: 40, top: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" opacity={0.5} />
                  <XAxis type="number" hide />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    axisLine={false} 
                    tickLine={false} 
                    width={70}
                    tick={{ fontSize: 11, fontWeight: 700, fill: '#64748b' }}
                  />
                  <Tooltip 
                    cursor={{ fill: 'rgba(99, 102, 241, 0.05)' }}
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', padding: '12px' }}
                    labelStyle={{ fontWeight: 'bold', marginBottom: '4px', color: '#1e293b' }}
                  />
                  <Bar dataKey="accesses" name="Acessos" radius={[0, 8, 8, 0]} barSize={24}>
                    {collaboratorData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                    <LabelList 
                      dataKey="accesses" 
                      position="right" 
                      style={{ fontSize: '10px', fontWeight: 'bold', fill: '#64748b' }} 
                      offset={10}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-4">
              {collaboratorData.map((collab, idx) => (
                <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-all group">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold text-white shadow-lg group-hover:scale-110 transition-transform" style={{ backgroundColor: collab.color }}>
                      {collab.name.charAt(0)}
                    </div>
                    <div>
                      <span className="text-sm font-bold dark:text-white block">{collab.name}</span>
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Colaborador</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-black text-slate-700 dark:text-slate-300 block">{collab.accesses}</span>
                    <span className="text-[9px] text-slate-400 font-bold uppercase">Acessos</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-gradient-to-br from-indigo-600 to-violet-700 rounded-[2.5rem] p-8 text-white shadow-2xl relative overflow-hidden group">
             <div className="relative z-10">
               <div className="flex items-center gap-3 mb-4">
                 <div className="p-2 bg-white/20 backdrop-blur-md rounded-xl">
                   <Sparkles className="w-5 h-5 text-amber-300" />
                 </div>
                 <h3 className="text-xl font-bold">IA Preditiva</h3>
               </div>
               <p className="text-indigo-100 text-sm mb-8 opacity-90 leading-relaxed">
                 Baseado no comportamento dos usuários, o relatório de <b className="text-white">Logística</b> terá pico de acesso amanhã às <b className="text-white">09:00</b>.
               </p>
               <button 
                 onClick={() => setIsAIModalOpen(true)}
                 className="w-full py-4 bg-white text-indigo-600 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-indigo-50 transition-all shadow-xl active:scale-95"
               >
                 Ver Detalhes da Previsão
               </button>
             </div>
             <TrendingUp className="absolute -bottom-6 -right-6 w-40 h-40 text-white opacity-10 group-hover:scale-110 transition-transform duration-1000" />
          </div>
        </div>
      </div>

      {/* AI Insights Modal */}
      {isAIModalOpen && aiInsight && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[200] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-[2.5rem] p-8 shadow-2xl animate-in zoom-in-95 duration-300 border border-white/10">
            <div className="flex justify-between items-center mb-8">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-amber-600" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold dark:text-white">Insights de Otimização</h2>
                  <p className="text-xs text-slate-500 uppercase tracking-widest font-bold">Gerado por Gemini AI</p>
                </div>
              </div>
              <button onClick={() => setIsAIModalOpen(false)} className="p-2 bg-slate-100 dark:bg-slate-800 rounded-full text-slate-500 hover:text-slate-700 transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-6">
              <div className="p-6 bg-indigo-50 dark:bg-indigo-900/20 rounded-3xl border border-indigo-100 dark:border-indigo-800">
                 <h4 className="text-sm font-bold text-indigo-900 dark:text-indigo-300 flex items-center gap-2 mb-3">
                   <TrendingUp className="w-4 h-4" /> Análise de Custos
                 </h4>
                 <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                   {aiInsight.costInsight}
                 </p>
              </div>

              <div className="space-y-4">
                <h4 className="text-sm font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-amber-500" /> Sugestões de Melhoria
                </h4>
                <div className="grid gap-3">
                  {aiInsight.suggestions.map((suggestion, idx) => (
                    <div key={idx} className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl flex gap-4 items-start group hover:border-amber-500 transition-colors">
                       <div className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-[10px] font-bold shrink-0 group-hover:bg-amber-500 group-hover:text-white transition-colors">
                         {idx + 1}
                       </div>
                       <p className="text-sm text-slate-600 dark:text-slate-400 leading-tight">
                         {suggestion}
                       </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-10 flex gap-4">
              <button 
                onClick={() => setIsAIModalOpen(false)}
                className="flex-1 py-4 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold rounded-2xl hover:bg-slate-200 transition-colors"
              >
                Entendido
              </button>
              <button 
                className="flex-1 py-4 text-white font-bold rounded-2xl shadow-xl active:scale-95 transition-transform flex items-center justify-center gap-2"
                style={{ backgroundColor: config.primaryColor }}
              >
                Aplicar Otimizações <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
