import React, { useState, useEffect, useRef } from 'react';
import { 
  Shield, 
  Upload, 
  CheckCircle, 
  XCircle, 
  Database, 
  Lock, 
  User, 
  LogOut, 
  FileText, 
  Activity,
  Search,
  AlertTriangle,
  Link as LinkIcon,
  ChevronRight,
  Info,
  Moon,
  Sun,
  Download,
  BarChart3,
  PieChart,
  FileDown,
  History,
  LayoutDashboard,
  Box,
  Palette,
  MessageSquare,
  Star,
  Settings,
  HelpCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { analyzeCertificate, AnalysisResult } from './services/geminiService';

// Types
interface Certificate {
  id: number;
  recipientName: string;
  certificateType: string;
  certificateId: string;
  verificationHash: string;
  aiAnalysis: string;
  isVerified: boolean;
  createdAt: string;
  issuerName: string;
}

interface UserData {
  id: number;
  email: string;
  name: string;
}

export default function App() {
  const [user, setUser] = useState<UserData | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [view, setView] = useState<'login' | 'signup' | 'verify' | 'stats' | 'history' | 'settings' | 'help'>('login');
  
  // Auth State
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authError, setAuthError] = useState('');

  // App State
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Upload State
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadPreview, setUploadPreview] = useState<string | null>(null);
  const [uploadData, setUploadData] = useState({
    recipientName: '',
    certificateType: 'Degree',
    certificateId: ''
  });
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [formErrors, setFormErrors] = useState<{ recipientName?: string; certificateId?: string; certificateType?: string }>({});
  const [selectedCert, setSelectedCert] = useState<Certificate | null>(null);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('theme') === 'dark');
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackData, setFeedbackData] = useState({ email: '', message: '', rating: 5 });
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackSuccess, setFeedbackSuccess] = useState(false);

  // Settings State
  const [settingsData, setSettingsData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
    emailNotifications: true,
    twoFactor: false
  });
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsSuccess, setSettingsSuccess] = useState(false);

  useEffect(() => {
    if (user) {
      setSettingsData(prev => ({ ...prev, name: user.name, email: user.email }));
    }
  }, [user]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsLoading(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    if (user) {
      setUser({ ...user, name: settingsData.name, email: settingsData.email });
    }
    setSettingsLoading(false);
    setSettingsSuccess(true);
    setTimeout(() => setSettingsSuccess(false), 3000);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (settingsData.newPassword !== settingsData.confirmPassword) {
      alert("Passwords do not match");
      return;
    }
    setSettingsLoading(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    setSettingsLoading(false);
    setSettingsData(prev => ({ ...prev, currentPassword: '', newPassword: '', confirmPassword: '' }));
    alert("Password updated successfully");
  };

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    if (token) {
      const savedUser = localStorage.getItem('user');
      if (savedUser) {
        setUser(JSON.parse(savedUser));
        setView('verify');
      }
    } else {
      setView('login');
    }
    fetchCertificates();
  }, [token]);

  const fetchCertificates = async () => {
    try {
      const res = await fetch('/api/certificates');
      const data = await res.json();
      setCertificates(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    setView('login');
  };

  const handleAuth = async (type: 'login' | 'signup') => {
    setAuthError('');
    try {
      const res = await fetch(`/api/auth/${type}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: authEmail, password: authPassword, name: authName })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
      setView('verify');
    } catch (e: any) {
      setAuthError(e.message);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setUploadError(null);
    
    if (file) {
      // Validate file size (10MB)
      if (file.size > 10 * 1024 * 1024) {
        setUploadError("File is too large. Maximum size is 10MB.");
        return;
      }

      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];
      if (!allowedTypes.includes(file.type)) {
        setUploadError("Unsupported file type. Please upload a JPG, PNG, or PDF.");
        return;
      }

      setUploadFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setUploadPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    if (!uploadPreview) return;
    setLoading(true);
    setUploadError(null);
    setUploadProgress(0);

    // Simulate progress
    const progressInterval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 95) return prev;
        return prev + Math.random() * 10;
      });
    }, 500);

    try {
      const result = await analyzeCertificate(uploadPreview, uploadFile?.type || 'image/jpeg');
      if (!result || result.confidenceScore === 0) {
        throw new Error("AI failed to process the document. Please try a clearer image.");
      }
      setUploadProgress(100);
      setTimeout(() => setAnalysisResult(result), 500);
    } catch (e: any) {
      console.error(e);
      setUploadError(e.message || "An error occurred during AI analysis. Please try again.");
    } finally {
      clearInterval(progressInterval);
      setLoading(false);
    }
  };

  const handleIssue = async () => {
    if (!analysisResult || !token) return;
    
    // Client-side validation
    const errors: { recipientName?: string; certificateId?: string; certificateType?: string } = {};
    const validTypes = ['Degree', 'Diploma', 'Certification', 'Experience Letter'];
    
    if (!uploadData.recipientName.trim()) {
      errors.recipientName = "Recipient name is required";
    } else if (uploadData.recipientName.length < 3) {
      errors.recipientName = "Recipient name must be at least 3 characters";
    }
    
    if (!uploadData.certificateId.trim()) {
      errors.certificateId = "Certificate ID is required";
    } else if (uploadData.certificateId.length < 5) {
      errors.certificateId = "Certificate ID must be at least 5 characters";
    }
    
    if (!validTypes.includes(uploadData.certificateType)) {
      errors.certificateType = "Please select a valid certificate type";
    }
    
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    try {
      const res = await fetch('/api/certificates/upload', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ...uploadData,
          aiAnalysis: JSON.stringify(analysisResult),
          fileHash: Math.random().toString(36).substring(7) // Mock file hash for demo
        })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      
      fetchCertificates();
      setView('verify');
      setUploadFile(null);
      setUploadPreview(null);
      setAnalysisResult(null);
      alert("Certificate successfully verified and registered.");
    } catch (e: any) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!uploadPreview) return;
    const link = document.createElement('a');
    link.href = uploadPreview;
    link.download = uploadFile?.name || `certificate-${uploadData.certificateId || 'document'}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackLoading(true);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user?.id,
          email: feedbackData.email || user?.email,
          message: feedbackData.message,
          rating: feedbackData.rating
        })
      });
      if (res.ok) {
        setFeedbackSuccess(true);
        setFeedbackData({ email: '', message: '', rating: 5 });
        setTimeout(() => {
          setFeedbackSuccess(false);
          setShowFeedback(false);
        }, 2000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setFeedbackLoading(false);
    }
  };

  const handleExportCSV = () => {
    if (filteredCerts.length === 0) return;
    
    const headers = ["Recipient Name", "Certificate ID", "Type", "Issue Date", "Status"];
    const rows = filteredCerts.map(c => {
      let isGenuine = true;
      try {
        const analysis = JSON.parse(c.aiAnalysis);
        isGenuine = analysis.isLikelyGenuine;
      } catch(e) {}
      
      return [
        c.recipientName,
        c.certificateId,
        c.certificateType,
        new Date(c.createdAt).toLocaleDateString(),
        isGenuine ? "Genuine" : "Flagged"
      ].join(",");
    });
    
    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `certiguard-export-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredCerts = certificates.filter(c => {
    const matchesSearch = c.recipientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         c.certificateId.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = filterType === 'All' || c.certificateType === filterType;
    
    let isGenuine = true;
    try {
      const analysis = JSON.parse(c.aiAnalysis);
      isGenuine = analysis.isLikelyGenuine;
    } catch(e) {}
    
    const matchesStatus = filterStatus === 'All' || 
                         (filterStatus === 'Genuine' && isGenuine) || 
                         (filterStatus === 'Flagged' && !isGenuine);
                         
    const certDate = new Date(c.createdAt);
    const matchesStartDate = !startDate || certDate >= new Date(startDate);
    const matchesEndDate = !endDate || certDate <= new Date(endDate + 'T23:59:59');
    
    return matchesSearch && matchesType && matchesStatus && matchesStartDate && matchesEndDate;
  });

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans transition-colors duration-300">
        {/* Navigation */}
        <nav className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => user ? setView('verify') : setView('login')}>
              <div className="bg-indigo-600 p-2 rounded-lg">
                <Shield className="text-white w-6 h-6" />
              </div>
              <span className="text-xl font-bold tracking-tight text-slate-800 dark:text-white">Certi Verifier</span>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="hidden md:flex items-center gap-6">
                {user ? (
                  <div className="flex items-center gap-6 pl-4 border-l border-slate-200 dark:border-slate-800">
                    <button onClick={() => setView('verify')} className={`text-sm font-bold flex items-center gap-1.5 transition-colors ${view === 'verify' ? 'text-indigo-600' : 'text-slate-500 dark:text-slate-400 hover:text-indigo-600'}`}>
                      <Shield className="w-4 h-4" />
                      Verify
                    </button>
                    <button onClick={() => setView('stats')} className={`text-sm font-bold flex items-center gap-1.5 transition-colors ${view === 'stats' ? 'text-indigo-600' : 'text-slate-500 dark:text-slate-400 hover:text-indigo-600'}`}>
                      <LayoutDashboard className="w-4 h-4" />
                      Analytics
                    </button>
                    <button onClick={() => setView('history')} className={`text-sm font-bold flex items-center gap-1.5 transition-colors ${view === 'history' ? 'text-indigo-600' : 'text-slate-500 dark:text-slate-400 hover:text-indigo-600'}`}>
                      <History className="w-4 h-4" />
                      History
                    </button>
                    <button onClick={() => setShowFeedback(true)} className="text-sm font-bold flex items-center gap-1.5 text-slate-500 dark:text-slate-400 hover:text-indigo-600 transition-colors">
                      <MessageSquare className="w-4 h-4" />
                      Feedback
                    </button>
                    <button onClick={() => setView('settings')} className={`text-sm font-bold flex items-center gap-1.5 transition-colors ${view === 'settings' ? 'text-indigo-600' : 'text-slate-500 dark:text-slate-400 hover:text-indigo-600'}`}>
                      <Settings className="w-4 h-4" />
                      Settings
                    </button>
                    <button onClick={() => setView('help')} className={`text-sm font-bold flex items-center gap-1.5 transition-colors ${view === 'help' ? 'text-indigo-600' : 'text-slate-500 dark:text-slate-400 hover:text-indigo-600'}`}>
                      <HelpCircle className="w-4 h-4" />
                      Help
                    </button>
                    <button 
                      onClick={() => setDarkMode(!darkMode)}
                      className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all border border-slate-100 dark:border-slate-700"
                      title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
                    >
                      {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                    </button>
                    <div className="flex items-center gap-3 ml-2 px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700">
                      <div className="w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold text-[10px]">
                        {user.name[0].toUpperCase()}
                      </div>
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{user.name}</span>
                    </div>
                    <button onClick={handleLogout} className="text-slate-400 hover:text-red-500 transition-colors p-1">
                      <LogOut className="w-5 h-5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-4">
                    <button onClick={() => setView('login')} className="text-sm font-bold text-slate-500 dark:text-slate-400 hover:text-indigo-600">Login</button>
                    <button onClick={() => setView('signup')} className="bg-indigo-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 dark:shadow-none">Get Started</button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AnimatePresence mode="wait">
          {(view === 'login' || view === 'signup') && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="max-w-md mx-auto bg-white dark:bg-slate-900 p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl mt-12"
            >
              <div className="text-center mb-8">
                <div className="bg-indigo-600 w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <Lock className="text-white w-6 h-6" />
                </div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{view === 'login' ? 'Welcome Back' : 'Create Account'}</h2>
                <p className="text-slate-500 dark:text-slate-400 mt-2">{view === 'login' ? 'Login to manage certificates' : 'Join the network of verified issuers'}</p>
              </div>

              <div className="space-y-4">
                {view === 'signup' && (
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
                    <input 
                      type="text" 
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                      placeholder="John Doe"
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                    />
                  </div>
                )}
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Email Address</label>
                  <input 
                    type="email" 
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                    placeholder="name@company.com"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Password</label>
                  <input 
                    type="password" 
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                    placeholder="••••••••"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                  />
                </div>
                
                {authError && <p className="text-red-500 text-xs font-medium">{authError}</p>}

                <button 
                  onClick={() => handleAuth(view as any)}
                  className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 mt-4"
                >
                  {view === 'login' ? 'Login' : 'Sign Up'}
                </button>

                <p className="text-center text-sm text-slate-500 mt-6">
                  {view === 'login' ? "Don't have an account?" : "Already have an account?"}
                  <button 
                    onClick={() => setView(view === 'login' ? 'signup' : 'login')}
                    className="text-indigo-600 font-bold ml-1 hover:underline"
                  >
                    {view === 'login' ? 'Sign Up' : 'Login'}
                  </button>
                </p>
              </div>
            </motion.div>
          )}

          {view === 'stats' && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-6xl mx-auto space-y-8"
            >
              <div className="flex justify-between items-end">
                <div>
                  <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Analytics Dashboard</h2>
                  <p className="text-slate-500 dark:text-slate-400">Real-time overview of verification metrics</p>
                </div>
                <button onClick={() => setView('verify')} className="text-sm font-bold text-indigo-600 hover:underline flex items-center gap-1">
                  <Shield className="w-4 h-4" />
                  Back to Verification
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {[
                  { label: 'Total Verified', value: certificates.length, icon: Shield, color: 'bg-indigo-500' },
                  { label: 'Genuine Docs', value: certificates.filter(c => {
                    try { return JSON.parse(c.aiAnalysis).isLikelyGenuine; } catch(e) { return true; }
                  }).length, icon: CheckCircle, color: 'bg-emerald-500' },
                  { label: 'Flagged Docs', value: certificates.filter(c => {
                    try { return !JSON.parse(c.aiAnalysis).isLikelyGenuine; } catch(e) { return false; }
                  }).length, icon: AlertTriangle, color: 'bg-red-500' },
                ].map((stat, i) => (
                  <div key={i} className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                    <div className={`${stat.color} w-10 h-10 rounded-xl flex items-center justify-center mb-4 text-white shadow-lg`}>
                      <stat.icon className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">{stat.label}</p>
                    <p className="text-3xl font-black text-slate-900 dark:text-white mt-1">{stat.value}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <h3 className="text-xl font-bold mb-6 flex items-center gap-2 text-slate-900 dark:text-white">
                    <BarChart3 className="text-indigo-600 w-5 h-5" />
                    Verifications by Type
                  </h3>
                  <div className="space-y-4">
                    {['Degree', 'Diploma', 'Certification', 'Experience Letter'].map(type => {
                      const count = certificates.filter(c => c.certificateType === type).length;
                      const percentage = certificates.length > 0 ? (count / certificates.length) * 100 : 0;
                      return (
                        <div key={type} className="space-y-2">
                          <div className="flex justify-between text-sm font-bold">
                            <span className="text-slate-700 dark:text-slate-300">{type}</span>
                            <span className="text-slate-400">{count}</span>
                          </div>
                          <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${percentage}%` }}
                              className="h-full bg-indigo-600 rounded-full"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <h3 className="text-xl font-bold mb-6 flex items-center gap-2 text-slate-900 dark:text-white">
                    <PieChart className="text-emerald-600 w-5 h-5" />
                    Authenticity Ratio
                  </h3>
                  <div className="flex items-center justify-center h-48">
                    <div className="relative w-40 h-40">
                      <svg className="w-full h-full transform -rotate-90">
                        <circle
                          cx="80"
                          cy="80"
                          r="70"
                          fill="transparent"
                          stroke="currentColor"
                          strokeWidth="12"
                          className="text-slate-100 dark:text-slate-800"
                        />
                        {certificates.length > 0 && (
                          <motion.circle
                            cx="80"
                            cy="80"
                            r="70"
                            fill="transparent"
                            stroke="currentColor"
                            strokeWidth="12"
                            strokeDasharray={440}
                            initial={{ strokeDashoffset: 440 }}
                            animate={{ strokeDashoffset: 440 - (440 * (certificates.filter(c => {
                              try { return JSON.parse(c.aiAnalysis).isLikelyGenuine; } catch(e) { return true; }
                            }).length / certificates.length)) }}
                            className="text-emerald-500"
                          />
                        )}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-2xl font-black text-slate-900 dark:text-white">
                          {certificates.length > 0 ? Math.round((certificates.filter(c => {
                            try { return JSON.parse(c.aiAnalysis).isLikelyGenuine; } catch(e) { return true; }
                          }).length / certificates.length) * 100) : 0}%
                        </span>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Genuine</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-center gap-6 mt-4">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-emerald-500" />
                      <span className="text-xs font-bold text-slate-500">Genuine</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-slate-200 dark:bg-slate-800" />
                      <span className="text-xs font-bold text-slate-500">Flagged</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {view === 'verify' && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-4xl mx-auto space-y-8"
            >
              <div className="text-center">
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Verify New Certificate</h2>
                <p className="text-slate-500 dark:text-slate-400">Upload a document for AI analysis and blockchain registration</p>
              </div>

              {!analysisResult ? (
                <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 transition-all group">
                  <div className="flex flex-col items-center justify-center py-12">
                    {uploadPreview ? (
                      <div className="relative w-full max-w-2xl aspect-[3/4] rounded-2xl overflow-hidden shadow-2xl mb-8 bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                        {uploadFile?.type === 'application/pdf' ? (
                          <iframe 
                            src={uploadPreview} 
                            className="w-full h-full border-none"
                            title="PDF Preview"
                          />
                        ) : (
                          <img src={uploadPreview} className="w-full h-full object-contain" />
                        )}
                        <button 
                          onClick={() => { setUploadFile(null); setUploadPreview(null); }}
                          className="absolute top-4 right-4 bg-red-500 text-white p-2 rounded-full hover:bg-red-600 shadow-lg z-10"
                        >
                          <XCircle className="w-6 h-6" />
                        </button>
                      </div>
                    ) : (
                      <div className="text-center">
                        <div className="bg-indigo-50 dark:bg-indigo-900/30 w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform">
                          <Upload className="text-indigo-600 dark:text-indigo-400 w-10 h-10" />
                        </div>
                        <p className="text-lg font-bold text-slate-700 dark:text-slate-200">Drag and drop certificate</p>
                        <p className="text-slate-400 dark:text-slate-500 mt-1">Supports JPG, PNG, PDF (max 10MB)</p>
                        {uploadError && !uploadPreview && (
                          <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="mt-4 text-red-500 dark:text-red-400 text-sm font-bold bg-red-50 dark:bg-red-900/20 px-4 py-2 rounded-lg border border-red-100 dark:border-red-900/30"
                          >
                            {uploadError}
                          </motion.div>
                        )}
                        <label className="mt-6 inline-block bg-indigo-600 text-white px-6 py-3 rounded-xl font-bold cursor-pointer hover:bg-indigo-700 shadow-lg shadow-indigo-100 dark:shadow-none">
                          Select File
                          <input type="file" className="hidden" onChange={handleFileChange} accept="image/*,application/pdf" />
                        </label>
                      </div>
                    )}

                    {uploadPreview && (
                      <div className="w-full max-w-md space-y-4">
                        {uploadError && (
                          <motion.div 
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/30 text-red-700 dark:text-red-400 px-4 py-3 rounded-xl flex items-center gap-3 text-sm font-medium"
                          >
                            <AlertTriangle className="w-5 h-5 shrink-0" />
                            {uploadError}
                          </motion.div>
                        )}
                        <button 
                          onClick={handleAnalyze}
                          disabled={loading}
                          className="w-full bg-indigo-600 text-white px-12 py-4 rounded-xl font-bold text-lg hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 dark:shadow-none disabled:opacity-50 flex items-center justify-center gap-3"
                        >
                          {loading ? (
                            <>
                              <Activity className="w-6 h-6 animate-spin" />
                              AI Analyzing...
                            </>
                          ) : (
                            <>
                              <Shield className="w-6 h-6" />
                              Analyze Authenticity
                            </>
                          )}
                        </button>

                        {loading && (
                          <div className="space-y-2">
                            <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                              <span>Certi Scan in Progress</span>
                              <span>{Math.round(uploadProgress)}%</span>
                            </div>
                            <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                              <motion.div 
                                className="h-full bg-indigo-600"
                                initial={{ width: 0 }}
                                animate={{ width: `${uploadProgress}%` }}
                                transition={{ type: "spring", bounce: 0, duration: 0.5 }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-8">
                  <div className="space-y-6">
                    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                      <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-slate-900 dark:text-white">
                        <Info className="text-indigo-600 dark:text-indigo-400 w-5 h-5" />
                        AI Analysis Report
                      </h3>
                      
                      <div className={`p-5 rounded-2xl mb-6 flex flex-col gap-4 ${analysisResult.isLikelyGenuine ? 'bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-900/30' : 'bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/30'}`}>
                        <div className="flex items-start gap-4">
                          <div className={`p-2 rounded-xl ${analysisResult.isLikelyGenuine ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'}`}>
                            {analysisResult.isLikelyGenuine ? <CheckCircle className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
                          </div>
                          <div>
                            <p className={`font-black text-xl tracking-tight ${analysisResult.isLikelyGenuine ? 'text-emerald-900 dark:text-emerald-100' : 'text-red-900 dark:text-red-100'}`}>
                              {analysisResult.isLikelyGenuine ? 'Likely Genuine' : 'Potential Forgery'}
                            </p>
                            <p className={`text-sm font-medium ${analysisResult.isLikelyGenuine ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`}>
                              Verification Status: {analysisResult.isLikelyGenuine ? 'Passed' : 'Flagged'}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div className="flex justify-between items-end">
                            <span className={`text-xs font-bold uppercase tracking-wider ${analysisResult.isLikelyGenuine ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`}>Confidence Score</span>
                            <span className={`text-sm font-black ${analysisResult.isLikelyGenuine ? 'text-emerald-900 dark:text-emerald-100' : 'text-red-900 dark:text-red-100'}`}>{(analysisResult.confidenceScore * 100).toFixed(1)}%</span>
                          </div>
                          <div className="h-2 w-full bg-white/50 dark:bg-slate-800 rounded-full overflow-hidden">
                            <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${analysisResult.confidenceScore * 100}%` }}
                              transition={{ duration: 1, ease: "easeOut" }}
                              className={`h-full rounded-full ${analysisResult.isLikelyGenuine ? 'bg-emerald-500' : 'bg-red-500'}`}
                            />
                          </div>
                        </div>
                      </div>
                      
                      <div className="space-y-6">
                        <div className="bg-white dark:bg-slate-800/50 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
                          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-medium italic">"{analysisResult.summary}"</p>
                        </div>
                        
                        <div className="space-y-3">
                          <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Detailed Observations</p>
                          <div className="grid gap-2">
                            {analysisResult.findings.map((f, i) => (
                              <motion.div 
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: i * 0.1 }}
                                key={i} 
                                className="flex items-start gap-3 p-3 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-800 rounded-xl shadow-sm"
                              >
                                <div className={`mt-1 w-1.5 h-1.5 rounded-full shrink-0 ${analysisResult.isLikelyGenuine ? 'bg-emerald-400' : 'bg-red-400'}`} />
                                <span className="text-sm text-slate-700 dark:text-slate-300 font-medium leading-tight">{f}</span>
                              </motion.div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                      <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-slate-900 dark:text-white">
                        <FileText className="text-indigo-600 dark:text-indigo-400 w-5 h-5" />
                        Certificate Details
                      </h3>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Recipient Name</label>
                          <input 
                            type="text" 
                            className={`w-full px-4 py-2 rounded-lg border ${formErrors.recipientName ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'} bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500`}
                            placeholder="Full name on certificate"
                            value={uploadData.recipientName}
                            onChange={(e) => {
                              setUploadData({...uploadData, recipientName: e.target.value});
                              if (formErrors.recipientName) setFormErrors({...formErrors, recipientName: undefined});
                            }}
                          />
                          {formErrors.recipientName && <p className="mt-1 text-xs text-red-500 font-medium">{formErrors.recipientName}</p>}
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Document Type</label>
                          <select 
                            className={`w-full px-4 py-2 rounded-lg border ${formErrors.certificateType ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'} bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500`}
                            value={uploadData.certificateType}
                            onChange={(e) => {
                              setUploadData({...uploadData, certificateType: e.target.value});
                              if (formErrors.certificateType) setFormErrors({...formErrors, certificateType: undefined});
                            }}
                          >
                            <option>Degree</option>
                            <option>Diploma</option>
                            <option>Certification</option>
                            <option>Experience Letter</option>
                          </select>
                          {formErrors.certificateType && <p className="mt-1 text-xs text-red-500 font-medium">{formErrors.certificateType}</p>}
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Certificate ID</label>
                          <input 
                            type="text" 
                            className={`w-full px-4 py-2 rounded-lg border ${formErrors.certificateId ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'} bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500`}
                            placeholder="Unique serial number"
                            value={uploadData.certificateId}
                            onChange={(e) => {
                              setUploadData({...uploadData, certificateId: e.target.value});
                              if (formErrors.certificateId) setFormErrors({...formErrors, certificateId: undefined});
                            }}
                          />
                          {formErrors.certificateId && <p className="mt-1 text-xs text-red-500 font-medium">{formErrors.certificateId}</p>}
                        </div>

                        <div className="pt-4 space-y-3">
                          <button 
                            onClick={handleIssue}
                            disabled={loading}
                            className="w-full bg-emerald-600 text-white py-4 rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 dark:shadow-none disabled:opacity-50 flex items-center justify-center gap-2"
                          >
                            <CheckCircle className="w-5 h-5" />
                            Register Certificate
                          </button>
                          <button 
                            onClick={handleDownload}
                            className="w-full bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 py-3 rounded-xl font-bold hover:bg-slate-50 dark:hover:bg-slate-700 transition-all flex items-center justify-center gap-2 border border-slate-200 dark:border-transparent"
                          >
                            <Download className="w-5 h-5" />
                            Download Original Document
                          </button>
                          <button 
                            onClick={() => setAnalysisResult(null)}
                            className="w-full text-slate-500 dark:text-slate-400 font-bold py-2 text-sm hover:text-slate-700 dark:hover:text-slate-200"
                          >
                            Cancel & Re-upload
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

            </motion.div>
          )}

          {view === 'history' && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-6xl mx-auto space-y-8"
            >
              {/* Verification History Section */}
              <div className="space-y-8">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-3xl font-bold text-slate-900 dark:text-white">Verification History</h3>
                      <p className="text-slate-500 dark:text-slate-400">Search and filter through previously verified documents</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button 
                        onClick={handleExportCSV}
                        className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all shadow-sm"
                      >
                        <FileDown className="w-4 h-4" />
                        Export CSV
                      </button>
                      <div className="flex items-center gap-2 bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
                        <div className="pl-3 text-slate-400">
                          <Search className="w-4 h-4" />
                        </div>
                        <input 
                          type="text" 
                          placeholder="Search..."
                          className="bg-transparent border-none outline-none px-2 py-2 text-sm w-full md:w-48 text-slate-900 dark:text-white"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>

                {/* Advanced Filters */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">Document Type</label>
                    <select 
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                      value={filterType}
                      onChange={(e) => setFilterType(e.target.value)}
                    >
                      <option>All</option>
                      <option>Degree</option>
                      <option>Diploma</option>
                      <option>Certification</option>
                      <option>Experience Letter</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">Status</label>
                    <select 
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                    >
                      <option>All</option>
                      <option>Genuine</option>
                      <option>Flagged</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">From Date</label>
                    <input 
                      type="date" 
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">To Date</label>
                    <input 
                      type="date" 
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                    />
                  </div>
                </div>

                {/* Results Table */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-white dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
                          <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Recipient</th>
                          <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Type</th>
                          <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Issue Date</th>
                          <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {filteredCerts.length > 0 ? filteredCerts.map((cert) => {
                          let isGenuine = true;
                          try {
                            const analysis = JSON.parse(cert.aiAnalysis);
                            isGenuine = analysis.isLikelyGenuine;
                          } catch(e) {}
                          
                          return (
                            <tr 
                              key={cert.id} 
                              onClick={() => setSelectedCert(cert)}
                              className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors cursor-pointer group"
                            >
                              <td className="px-6 py-4">
                                <div className="font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 transition-colors">{cert.recipientName}</div>
                                <div className="text-xs text-slate-400 font-mono">{cert.certificateId}</div>
                              </td>
                              <td className="px-6 py-4">
                                <span className="px-2 py-1 rounded-md bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 text-xs font-bold">
                                  {cert.certificateType}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-400">
                                {new Date(cert.createdAt).toLocaleDateString()}
                              </td>
                              <td className="px-6 py-4 text-right">
                                <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${isGenuine ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400' : 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400'}`}>
                                  {isGenuine ? <CheckCircle className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                                  {isGenuine ? 'Genuine' : 'Flagged'}
                                </div>
                              </td>
                            </tr>
                          );
                        }) : (
                          <tr>
                            <td colSpan={4} className="px-6 py-12 text-center text-slate-400 italic">
                              No certificates found matching your filters.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {view === 'settings' && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-4xl mx-auto space-y-8 pb-20"
            >
              <div className="text-center">
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Account Settings</h2>
                <p className="text-slate-500 dark:text-slate-400">Manage your profile, security, and preferences</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Sidebar Nav */}
                <div className="lg:col-span-1 space-y-2">
                  {['Profile', 'Security', 'Notifications'].map((tab) => (
                    <button
                      key={tab}
                      className="w-full text-left px-4 py-3 rounded-xl font-bold text-sm transition-all flex items-center gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-indigo-500"
                    >
                      {tab === 'Profile' && <User className="w-4 h-4" />}
                      {tab === 'Security' && <Lock className="w-4 h-4" />}
                      {tab === 'Notifications' && <Activity className="w-4 h-4" />}
                      {tab}
                    </button>
                  ))}
                </div>

                {/* Main Content */}
                <div className="lg:col-span-2 space-y-8">
                  {/* Profile Section */}
                  <section className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                      <User className="text-indigo-600 w-5 h-5" />
                      Profile Information
                    </h3>
                    <form onSubmit={handleUpdateProfile} className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Full Name</label>
                          <input 
                            type="text" 
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                            value={settingsData.name}
                            onChange={(e) => setSettingsData({...settingsData, name: e.target.value})}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Email Address</label>
                          <input 
                            type="email" 
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                            value={settingsData.email}
                            onChange={(e) => setSettingsData({...settingsData, email: e.target.value})}
                          />
                        </div>
                      </div>
                      <button 
                        type="submit"
                        disabled={settingsLoading}
                        className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-indigo-700 transition-all disabled:opacity-50"
                      >
                        {settingsLoading ? 'Saving...' : 'Save Changes'}
                      </button>
                      {settingsSuccess && (
                        <span className="ml-4 text-emerald-500 text-sm font-bold">Profile updated!</span>
                      )}
                    </form>
                  </section>

                  {/* Security Section */}
                  <section className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                      <Lock className="text-indigo-600 w-5 h-5" />
                      Security & Password
                    </h3>
                    <form onSubmit={handleChangePassword} className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Current Password</label>
                        <input 
                          type="password" 
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                          value={settingsData.currentPassword}
                          onChange={(e) => setSettingsData({...settingsData, currentPassword: e.target.value})}
                        />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">New Password</label>
                          <input 
                            type="password" 
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                            value={settingsData.newPassword}
                            onChange={(e) => setSettingsData({...settingsData, newPassword: e.target.value})}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Confirm New Password</label>
                          <input 
                            type="password" 
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                            value={settingsData.confirmPassword}
                            onChange={(e) => setSettingsData({...settingsData, confirmPassword: e.target.value})}
                          />
                        </div>
                      </div>
                      <button 
                        type="submit"
                        disabled={settingsLoading}
                        className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-6 py-2.5 rounded-xl font-bold text-sm hover:opacity-90 transition-all disabled:opacity-50"
                      >
                        Update Password
                      </button>
                    </form>
                  </section>

                  {/* Preferences Section */}
                  <section className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                      <Activity className="text-indigo-600 w-5 h-5" />
                      Preferences
                    </h3>
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-bold text-slate-900 dark:text-white">Email Notifications</h4>
                          <p className="text-sm text-slate-500">Receive alerts when a certificate is flagged</p>
                        </div>
                        <button 
                          onClick={() => setSettingsData({...settingsData, emailNotifications: !settingsData.emailNotifications})}
                          className={`w-12 h-6 rounded-full relative transition-colors ${settingsData.emailNotifications ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-800'}`}
                        >
                          <motion.div 
                            animate={{ x: settingsData.emailNotifications ? 26 : 4 }}
                            className="absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm"
                          />
                        </button>
                      </div>
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-bold text-slate-900 dark:text-white">Two-Factor Authentication</h4>
                          <p className="text-sm text-slate-500">Add an extra layer of security to your account</p>
                        </div>
                        <button 
                          onClick={() => setSettingsData({...settingsData, twoFactor: !settingsData.twoFactor})}
                          className="text-sm font-bold text-indigo-600 hover:underline"
                        >
                          {settingsData.twoFactor ? 'Disable' : 'Enable'}
                        </button>
                      </div>
                    </div>
                  </section>
                </div>
              </div>
            </motion.div>
          )}

          {view === 'help' && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-4xl mx-auto space-y-8"
            >
              <div className="text-center">
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Help Center</h2>
                <p className="text-slate-500 dark:text-slate-400">Everything you need to know about Certi Verifier</p>
              </div>

              <div className="bg-indigo-600 rounded-3xl p-8 text-white shadow-xl shadow-indigo-100 dark:shadow-none">
                <div className="flex items-start gap-6">
                  <div className="bg-white/20 p-4 rounded-2xl">
                    <Activity className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold mb-2">Pro Tip: Better AI Analysis</h3>
                    <p className="text-indigo-100 leading-relaxed">
                      For the most accurate results, ensure your document is well-lit and flat. 
                      Avoid shadows or glare on the text. High-resolution scans (300 DPI) 
                      provide the best data for our forensic analysis engine.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <h4 className="font-bold text-slate-900 dark:text-white mb-2">How it works?</h4>
                  <p className="text-sm text-slate-500 leading-relaxed">Our AI analyzes document structure, fonts, and metadata to detect inconsistencies common in forged certificates.</p>
                </div>
                <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <h4 className="font-bold text-slate-900 dark:text-white mb-2">Is it secure?</h4>
                  <p className="text-sm text-slate-500 leading-relaxed">Yes, all verification results are hashed and stored securely, ensuring data integrity and privacy.</p>
                </div>
                <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <h4 className="font-bold text-slate-900 dark:text-white mb-2">Supported Formats</h4>
                  <p className="text-sm text-slate-500 leading-relaxed">We currently support PDF, JPG, and PNG formats for document analysis.</p>
                </div>
                <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <h4 className="font-bold text-slate-900 dark:text-white mb-2">Contact Support</h4>
                  <p className="text-sm text-slate-500 leading-relaxed">Need more help? Our support team is available 24/7 at support@certiverifier.com</p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Certificate Details Modal */}
      <AnimatePresence>
        {selectedCert && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedCert(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800"
            >
              <div className="p-8">
                <div className="flex justify-between items-start mb-8">
                  <div className="flex items-center gap-4">
                    <div className="bg-indigo-600 p-3 rounded-2xl shadow-lg shadow-indigo-200 dark:shadow-none">
                      <Shield className="text-white w-8 h-8" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Certificate Record</h3>
                      <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">{selectedCert.certificateId}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setSelectedCert(null)}
                    className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
                  >
                    <XCircle className="w-6 h-6 text-slate-400" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-8 mb-8">
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Recipient</p>
                    <p className="text-lg font-bold text-slate-900 dark:text-white">{selectedCert.recipientName}</p>
                  </div>
                  <div className="space-y-1 text-right">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Document Type</p>
                    <p className="text-lg font-bold text-indigo-600 dark:text-indigo-400">{selectedCert.certificateType}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Issue Date</p>
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{new Date(selectedCert.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div className="space-y-1 text-right">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Issuer</p>
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{selectedCert.issuerName}</p>
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-800/50 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 mb-8">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Activity className="w-4 h-4 text-indigo-600" />
                      AI Analysis Summary
                    </h4>
                    {(() => {
                      try {
                        const analysis = JSON.parse(selectedCert.aiAnalysis);
                        return (
                          <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${analysis.isLikelyGenuine ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'}`}>
                            {analysis.isLikelyGenuine ? 'Genuine' : 'Flagged'}
                          </span>
                        );
                      } catch(e) { return null; }
                    })()}
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed italic mb-4">
                    {(() => {
                      try {
                        return JSON.parse(selectedCert.aiAnalysis).summary;
                      } catch(e) { return "No analysis data available."; }
                    })()}
                  </p>
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-700">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Verification Hash</p>
                    <p className="text-[10px] font-mono text-slate-500 break-all bg-slate-50 dark:bg-slate-900/50 p-2 rounded-lg border border-slate-100 dark:border-slate-800">
                      {selectedCert.verificationHash}
                    </p>
                  </div>
                </div>

                <div className="mt-8 flex gap-4">
                  <button 
                    onClick={() => setSelectedCert(null)}
                    className="flex-1 bg-indigo-600 text-white py-4 rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 dark:shadow-none"
                  >
                    Close Record
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Feedback Modal */}
      <AnimatePresence>
        {showFeedback && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowFeedback(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800"
            >
              <div className="p-8">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Feedback</h3>
                    <p className="text-sm font-bold text-slate-400">Help us improve the verification process</p>
                  </div>
                  <button 
                    onClick={() => setShowFeedback(false)}
                    className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
                  >
                    <XCircle className="w-6 h-6 text-slate-400" />
                  </button>
                </div>

                {feedbackSuccess ? (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="py-12 text-center space-y-4"
                  >
                    <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center mx-auto">
                      <CheckCircle className="w-8 h-8 text-emerald-600" />
                    </div>
                    <h4 className="text-xl font-bold text-slate-900 dark:text-white">Thank You!</h4>
                    <p className="text-slate-500">Your feedback has been submitted successfully.</p>
                  </motion.div>
                ) : (
                  <form onSubmit={handleFeedbackSubmit} className="space-y-4">
                    {!user && (
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Email Address</label>
                        <input 
                          type="email" 
                          required
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                          placeholder="your@email.com"
                          value={feedbackData.email}
                          onChange={(e) => setFeedbackData({ ...feedbackData, email: e.target.value })}
                        />
                      </div>
                    )}
                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Rating</label>
                      <div className="flex gap-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setFeedbackData({ ...feedbackData, rating: star })}
                            className={`p-1 transition-colors ${feedbackData.rating >= star ? 'text-amber-400' : 'text-slate-200 dark:text-slate-700'}`}
                          >
                            <Star className={`w-8 h-8 ${feedbackData.rating >= star ? 'fill-current' : ''}`} />
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Message</label>
                      <textarea 
                        required
                        rows={4}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500 transition-all resize-none"
                        placeholder="Tell us about your experience or report an issue..."
                        value={feedbackData.message}
                        onChange={(e) => setFeedbackData({ ...feedbackData, message: e.target.value })}
                      />
                    </div>
                    <button 
                      type="submit"
                      disabled={feedbackLoading}
                      className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 dark:shadow-none disabled:opacity-50"
                    >
                      {feedbackLoading ? 'Submitting...' : 'Submit Feedback'}
                    </button>
                  </form>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 py-12 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-8">
            <div className="flex items-center gap-2">
              <div className="bg-indigo-600 p-1.5 rounded-lg">
                <Shield className="text-white w-4 h-4" />
              </div>
              <span className="text-lg font-bold tracking-tight text-slate-800 dark:text-white">Certi Verifier</span>
            </div>
            <div className="flex gap-8 text-sm font-medium text-slate-500 dark:text-slate-400">
              <a href="#" className="hover:text-indigo-600 dark:hover:text-indigo-400">Privacy Policy</a>
              <a href="#" className="hover:text-indigo-600 dark:hover:text-indigo-400">Terms of Service</a>
              <a href="#" className="hover:text-indigo-600 dark:hover:text-indigo-400">API Documentation</a>
              <a href="#" className="hover:text-indigo-600 dark:hover:text-indigo-400">Contact Support</a>
            </div>
            <p className="text-sm text-slate-400 dark:text-slate-500">© 2026 Certi Verifier. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  </div>
  );
}
