
import React, { useState, useEffect } from 'react';
import { 
  BookOpen, 
  FileText, 
  Layers, 
  HelpCircle, 
  BarChart3, 
  Plus, 
  Upload, 
  Download, 
  BrainCircuit,
  Loader2,
  Trash2,
  CheckCircle2,
  Trophy,
  AlertTriangle
} from 'lucide-react';
import { 
  Flashcard, 
  StudyNote, 
  QuestionPaper, 
  AppMode, 
  UploadedFile,
  ProgressData 
} from './types';
import { generateStudyMaterial, getHomeworkHelp } from './services/geminiService';
import { exportToPDF } from './utils/pdfExport';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>('generate');
  const [loading, setLoading] = useState(false);
  const [topic, setTopic] = useState('');
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [error, setError] = useState<string | null>(null);
  
  // Generated Content States
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [notes, setNotes] = useState<StudyNote | null>(null);
  const [paper, setPaper] = useState<QuestionPaper | null>(null);
  const [homeworkResponse, setHomeworkResponse] = useState<string>('');
  
  // UI States
  const [currentCardIdx, setCurrentCardIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  
  // Progress Data reset to zero for fresh start
  const [progress, setProgress] = useState<ProgressData[]>([
    { date: 'Mon', flashcardsLearned: 0, questionsSolved: 0, studyTimeMinutes: 0 },
    { date: 'Tue', flashcardsLearned: 0, questionsSolved: 0, studyTimeMinutes: 0 },
    { date: 'Wed', flashcardsLearned: 0, questionsSolved: 0, studyTimeMinutes: 0 },
    { date: 'Thu', flashcardsLearned: 0, questionsSolved: 0, studyTimeMinutes: 0 },
    { date: 'Fri', flashcardsLearned: 0, questionsSolved: 0, studyTimeMinutes: 0 },
    { date: 'Sat', flashcardsLearned: 0, questionsSolved: 0, studyTimeMinutes: 0 },
  ]);

  // Netlify/Production Environment Check
  const isApiKeyConfigured = !!process.env.API_KEY;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList) return;
    setError(null);

    Array.from(fileList).forEach((file: File) => {
      // Basic size check for production stability (10MB)
      if (file.size > 10 * 1024 * 1024) {
        setError(`File ${file.name} is too large. Max 10MB.`);
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const base64 = (reader.result as string).split(',')[1];
        setFiles(prev => [...prev, {
          name: file.name,
          type: file.type,
          data: base64
        }]);
      };
      reader.onerror = () => setError("Failed to read file. Please try again.");
      reader.readAsDataURL(file);
    });
  };

  const handleGenerate = async (type: 'flashcards' | 'notes' | 'paper') => {
    if (!topic && files.length === 0) {
      setError("Please enter a topic or upload a file first.");
      return;
    }
    if (!isApiKeyConfigured) {
      setError("API Key is missing. Please set API_KEY in your Netlify Environment Variables.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const result = await generateStudyMaterial(topic, files, type);
      if (type === 'flashcards') {
        setFlashcards(result);
        setMode('flashcards');
        setCurrentCardIdx(0);
      } else if (type === 'notes') {
        setNotes(result);
        setMode('notes');
      } else if (type === 'paper') {
        setPaper(result);
        setMode('questions');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Generation failed. Check your API key or connection.');
    } finally {
      setLoading(false);
    }
  };

  const askHomeworkHelp = async () => {
    if (!topic && files.length === 0) {
      setError("Provide a context or upload an image of the problem.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await getHomeworkHelp(topic, files);
      setHomeworkResponse(result || '');
      setMode('homework');
    } catch (err: any) {
      setError("Failed to get response. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const SidebarItem = ({ id, icon: Icon, label }: { id: AppMode, icon: any, label: string }) => (
    <button
      onClick={() => { setMode(id); setError(null); }}
      className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl transition-all duration-200 ${
        mode === id 
          ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' 
          : 'text-slate-600 hover:bg-slate-100'
      }`}
    >
      <Icon size={20} />
      <span className="font-medium text-sm">{label}</span>
    </button>
  );

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-slate-50">
      {/* Sidebar */}
      <aside className="w-full lg:w-72 bg-white border-r border-slate-200 p-6 flex flex-col gap-8 z-20">
        <div className="flex items-center gap-3 px-2">
          <div className="bg-blue-600 p-2 rounded-lg text-white">
            <BrainCircuit size={28} />
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">OmniTutor</h1>
        </div>

        <nav className="flex flex-col gap-2 flex-grow">
          <SidebarItem id="generate" icon={Plus} label="New Study Session" />
          <div className="h-px bg-slate-100 my-4" />
          <SidebarItem id="notes" icon={FileText} label="AI Notes" />
          <SidebarItem id="flashcards" icon={Layers} label="Flashcards" />
          <SidebarItem id="questions" icon={BookOpen} label="Exam Papers" />
          <SidebarItem id="homework" icon={HelpCircle} label="Homework Help" />
          <SidebarItem id="progress" icon={BarChart3} label="My Progress" />
        </nav>

        <div className="p-4 bg-blue-50 rounded-2xl">
          <div className="flex items-center gap-2 mb-2 text-blue-700 font-semibold text-sm">
            <Trophy size={16} />
            <span>Rank: Newbie</span>
          </div>
          <div className="w-full bg-blue-200 h-2 rounded-full overflow-hidden">
            <div className="bg-blue-600 h-full w-[0%]" />
          </div>
          <p className="text-[10px] text-blue-600 mt-2 font-medium">0 XP earned this week</p>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-grow p-4 lg:p-8 overflow-y-auto">
        <div className="max-w-4xl mx-auto">
          
          {/* Error Banner */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-3 text-red-700 animate-in fade-in slide-in-from-top-2">
              <AlertTriangle className="shrink-0" size={20} />
              <p className="text-sm font-medium">{error}</p>
              <button onClick={() => setError(null)} className="ml-auto text-red-400 hover:text-red-600">×</button>
            </div>
          )}

          {/* Configuration Alert for Netlify Users */}
          {!isApiKeyConfigured && (
            <div className="mb-6 p-4 bg-orange-50 border border-orange-200 rounded-2xl text-orange-800 text-sm flex gap-3">
              <AlertTriangle size={20} className="shrink-0" />
              <div>
                <p className="font-bold">Missing API Key</p>
                <p>Ensure you have added <code>API_KEY</code> in your Netlify dashboard under Site Settings > Build & deploy > Environment variables.</p>
              </div>
            </div>
          )}

          {/* Generation Dashboard */}
          {mode === 'generate' && (
            <div className="space-y-8 animate-in fade-in duration-500">
              <header>
                <h2 className="text-3xl font-bold text-slate-900">Study Hub</h2>
                <p className="text-slate-500 mt-2">Generate tailored learning materials in seconds.</p>
              </header>

              <div className="bg-white rounded-3xl p-6 lg:p-8 shadow-sm border border-slate-200 space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Topic or Chapter</label>
                  <input 
                    type="text" 
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g., Photosynthesis, Calculus 101..."
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Add Materials</label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-slate-200 rounded-2xl cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-all group">
                      <Upload className="text-slate-400 group-hover:text-blue-500 mb-2" />
                      <span className="text-sm font-medium text-slate-500">Click to upload files</span>
                      <span className="text-xs text-slate-400 mt-1">Images or PDFs</span>
                      <input type="file" multiple onChange={handleFileUpload} className="hidden" accept="image/*,.pdf" />
                    </label>

                    {files.length > 0 && (
                      <div className="flex flex-col gap-2 max-h-[160px] overflow-y-auto p-2 bg-slate-50 rounded-2xl border border-slate-100">
                        {files.map((f, i) => (
                          <div key={i} className="flex items-center justify-between p-3 bg-white rounded-xl border border-slate-100">
                            <span className="text-xs font-medium truncate max-w-[150px]">{f.name}</span>
                            <button onClick={() => setFiles(files.filter((_, idx) => idx !== i))} className="text-slate-400 hover:text-red-500">
                              <Trash2 size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4">
                  {[
                    { label: 'AI Notes', type: 'notes', icon: FileText, color: 'blue' },
                    { label: 'Cards', type: 'flashcards', icon: Layers, color: 'indigo' },
                    { label: 'Exam', type: 'paper', icon: BookOpen, color: 'emerald' },
                  ].map((btn) => (
                    <button 
                      key={btn.type}
                      disabled={loading}
                      onClick={() => handleGenerate(btn.type as any)}
                      className={`flex flex-col items-center gap-3 p-4 bg-${btn.color}-50 text-${btn.color}-700 rounded-2xl hover:bg-${btn.color}-100 transition-all border border-${btn.color}-100 group disabled:opacity-50`}
                    >
                      <div className="bg-white p-2 rounded-lg shadow-sm group-hover:scale-110 transition-transform">
                        {loading ? <Loader2 className="animate-spin" size={20} /> : <btn.icon size={20} />}
                      </div>
                      <span className="text-sm font-semibold">{btn.label}</span>
                    </button>
                  ))}
                  
                  <button 
                    disabled={loading}
                    onClick={askHomeworkHelp}
                    className="flex flex-col items-center gap-3 p-4 bg-orange-50 text-orange-700 rounded-2xl hover:bg-orange-100 transition-all border border-orange-100 group disabled:opacity-50"
                  >
                    <div className="bg-white p-2 rounded-lg shadow-sm group-hover:scale-110 transition-transform">
                      {loading ? <Loader2 className="animate-spin" size={20} /> : <HelpCircle size={20} />}
                    </div>
                    <span className="text-sm font-semibold">Help Me</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Content Views (Notes, Flashcards, etc.) */}
          {mode === 'notes' && notes && (
             <div className="space-y-6 animate-in fade-in duration-700">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 sticky top-0 bg-slate-50/80 backdrop-blur py-4 z-10">
                  <h3 className="text-2xl font-bold text-slate-800">Study Notes</h3>
                  <button 
                    onClick={() => exportToPDF(notes, 'note')}
                    className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-xl hover:bg-black transition-all text-sm"
                  >
                    <Download size={16} />
                    <span>Download PDF</span>
                  </button>
                </div>
                <div className="bg-white p-6 lg:p-12 rounded-3xl shadow-sm border border-slate-100 space-y-8">
                  <h1 className="text-3xl font-extrabold text-slate-900">{notes.title}</h1>
                  {notes.sections.map((s, idx) => (
                    <div key={idx} className="space-y-3">
                      <h2 className="text-lg font-bold text-blue-600 border-l-4 border-blue-600 pl-4">{s.heading}</h2>
                      <p className="text-slate-700 leading-relaxed text-[11pt] whitespace-pre-wrap">{s.content}</p>
                    </div>
                  ))}
                </div>
             </div>
          )}

          {/* Flashcards View */}
          {mode === 'flashcards' && (
            <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
              <div className="flex justify-between items-center">
                <h3 className="text-2xl font-bold text-slate-800">Flashcards</h3>
                {flashcards.length > 0 && (
                  <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm font-bold">
                    {currentCardIdx + 1} / {flashcards.length}
                  </span>
                )}
              </div>

              {flashcards.length > 0 ? (
                <div className="flex flex-col items-center gap-8">
                  <div 
                    onClick={() => setIsFlipped(!isFlipped)}
                    className="relative w-full max-w-xl h-80 cursor-pointer perspective"
                  >
                    <div className={`relative w-full h-full transition-transform duration-700 transform-style-3d ${isFlipped ? 'rotate-y-180' : ''}`}>
                      <div className="absolute inset-0 bg-white border-2 border-slate-100 rounded-3xl shadow-xl flex items-center justify-center p-8 backface-hidden">
                        <p className="text-xl lg:text-2xl font-semibold text-center text-slate-800">{flashcards[currentCardIdx].front}</p>
                      </div>
                      <div className="absolute inset-0 bg-blue-600 text-white rounded-3xl shadow-xl flex items-center justify-center p-8 rotate-y-180 backface-hidden">
                        <p className="text-lg lg:text-xl font-medium text-center">{flashcards[currentCardIdx].back}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <button 
                      onClick={() => { setCurrentCardIdx(p => Math.max(0, p - 1)); setIsFlipped(false); }}
                      className="px-6 py-2 bg-white border border-slate-200 rounded-xl hover:bg-slate-50"
                    >
                      Back
                    </button>
                    <button 
                      onClick={() => {
                        if (currentCardIdx < flashcards.length - 1) {
                          setCurrentCardIdx(p => p + 1);
                          setIsFlipped(false);
                        } else {
                          setMode('progress');
                        }
                      }}
                      className="px-8 py-2 bg-blue-600 text-white rounded-xl shadow-lg shadow-blue-200"
                    >
                      Next
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-200">
                  <p className="text-slate-400">No cards generated yet.</p>
                </div>
              )}
            </div>
          )}

          {/* Progress Tracker */}
          {mode === 'progress' && (
            <div className="space-y-8 animate-in fade-in">
              <h3 className="text-2xl font-bold text-slate-800">Learning Insights</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  { label: 'Study Hours', value: '0', sub: 'New learner' },
                  { label: 'Cards Mastered', value: '0', sub: 'Starting journey' },
                  { label: 'Questions Done', value: '0', sub: 'Stay curious' },
                ].map((stat, i) => (
                  <div key={i} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{stat.label}</p>
                    <p className="text-3xl font-black text-slate-900 my-2">{stat.value}</p>
                    <p className="text-xs text-blue-500 font-medium">{stat.sub}</p>
                  </div>
                ))}
              </div>
              <div className="bg-white p-6 rounded-3xl border border-slate-100 h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={progress}>
                    <defs>
                      <linearGradient id="colorStudy" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 11}} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 11}} />
                    <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }} />
                    <Area type="monotone" dataKey="flashcardsLearned" stroke="#3b82f6" fill="url(#colorStudy)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Question Paper View Placeholder */}
          {mode === 'questions' && paper && (
            <div className="space-y-6 animate-in fade-in duration-700">
               <div className="flex justify-between items-center sticky top-0 bg-slate-50/80 backdrop-blur py-4 z-10">
                <h3 className="text-2xl font-bold text-slate-800">Mock Exam</h3>
                <button 
                  onClick={() => exportToPDF(paper, 'paper')}
                  className="bg-slate-900 text-white px-4 py-2 rounded-xl text-sm"
                >
                  Download PDF
                </button>
              </div>
              <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
                <h1 className="text-2xl font-bold text-center border-b pb-4 mb-8">{paper.title}</h1>
                {paper.sections.map((sec, sIdx) => (
                  <div key={sIdx} className="mb-10">
                    <h2 className="text-lg font-bold text-slate-700 bg-slate-50 p-3 rounded-lg mb-4">{sec.name}</h2>
                    {sec.questions.map((q, qIdx) => (
                      <div key={q.id} className="mb-6">
                        <p className="font-medium text-slate-800"><span className="font-bold">{qIdx+1}.</span> {q.question} <span className="text-slate-400 text-xs">[{q.marks}m]</span></p>
                        {q.options && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2 ml-4">
                            {q.options.map((opt, oIdx) => (
                              <div key={oIdx} className="p-2 border rounded-lg text-sm bg-slate-50">{opt}</div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Homework Help View */}
          {mode === 'homework' && (
            <div className="space-y-6 animate-in slide-in-from-right-4">
              <h3 className="text-2xl font-bold text-slate-800">Homework Helper</h3>
              <div className="bg-white p-6 rounded-3xl border border-slate-100 min-h-[400px]">
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-slate-700 leading-relaxed text-sm whitespace-pre-wrap">
                  {homeworkResponse || "Ask me anything about your homework. I can help with math, history, science, and more!"}
                </div>
              </div>
            </div>
          )}

        </div>
      </main>

      {/* Global CSS for Animations & 3D */}
      <style>{`
        .perspective { perspective: 1000px; }
        .transform-style-3d { transform-style: preserve-3d; }
        .backface-hidden { backface-visibility: hidden; }
        .rotate-y-180 { transform: rotateY(180deg); }
      `}</style>
    </div>
  );
};

export default App;
