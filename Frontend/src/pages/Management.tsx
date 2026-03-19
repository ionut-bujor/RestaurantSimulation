import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import ManagementHeader from '../components/ManagementHeader';

const Management: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <main>
      <ManagementHeader />
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col gap-y-5 bg-white p-5 rounded-2xl border border-slate-100 shadow-2xl">
          <div className="text-center">
            <h2 className="serif-text text-3xl font-black tracking-widest uppercase text-primary">
              <a href="/">Oaxaca</a>
            </h2>
            <p className="text-slate-400 text-xs uppercase tracking-widest mt-1">Management Portal</p>
          </div>

          <div className="relative my-1">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-3">
                <span className="px-4 py-1.5 bg-primary/10 text-primary rounded-full text-xs font-black uppercase tracking-widest">
                  Welcome,&nbsp;{user?.firstName}
                </span>
              </span>
            </div>
          </div>

          <button
            className="w-full flex flex-col items-center justify-center gap-1 bg-primary text-white px-8 py-4 rounded-xl font-bold uppercase tracking-widest hover:bg-accent transition-all shadow-xl shadow-primary/20 active:scale-95"
            onClick={() => navigate('/management/restaurant')}
          >
            Restaurant Management
            <span className="material-symbols-outlined text-xl leading-none">restaurant</span>
          </button>

          <button
            className="w-full flex flex-col items-center justify-center gap-1 bg-primary text-white px-8 py-4 rounded-xl font-bold uppercase tracking-widest hover:bg-accent transition-all shadow-xl shadow-primary/20 active:scale-95"
            onClick={() => navigate('/management/users')}
          >
            User Management
            <span className="material-symbols-outlined text-xl leading-none">person</span>
          </button>

          <a
            href="/"
            className="text-center text-xs text-slate-400 uppercase tracking-widest hover:text-primary transition-colors"
          >
            ← Back to Menu
          </a>
        </div>
      </div>
    </main>
  );
};

export default Management;