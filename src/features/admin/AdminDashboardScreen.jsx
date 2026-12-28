import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Shield, Download, RefreshCw, ArrowLeft, Lock } from 'lucide-react';
import { useAuth } from '../auth/useAuth';
import { AppSplash } from '../navigation/AppSplash';
import { isAdminUser } from './adminAuth';
import { fetchAdminDashboardData } from './adminRepo';
import { downloadAthletesCsv } from './adminCsv';
import { AdminKpiGrid } from './AdminKpiGrid';
import { AdminUsersTable } from './AdminUsersTable';
import { AdminUserDrawer } from './AdminUserDrawer';

export function AdminDashboardScreen() {
  const { user, profile, session, isLocalMode } = useAuth();
  const allowed = isAdminUser(user, profile, session);

  const [data, setData] = useState({ kpis: null, athletes: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState('all');
  const [selectedAthlete, setSelectedAthlete] = useState(null);

  const loadDashboard = useCallback(async () => {
    if (!allowed) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError('');
      const res = await fetchAdminDashboardData();
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to load admin records.');
    } finally {
      setLoading(false);
    }
  }, [allowed]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const filteredAthletes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (data.athletes || []).filter((a) => {
      if (filterMode === 'alerts' && !a.hasWristAlert) return false;
      if (filterMode === 'active' && !a.isActiveToday) return false;
      if (!q) return true;
      return (
        a.fullName.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q)
      );
    });
  }, [data.athletes, searchQuery, filterMode]);

  if (!allowed) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center space-y-4 px-4">
        <div className="w-14 h-14 rounded-2xl bg-rose-950/60 border border-rose-500/40 flex items-center justify-center text-rose-400">
          <Lock size={24} />
        </div>
        <div className="space-y-1">
          <h1 className="text-lg font-bold text-zinc-100">Admin Access Restricted</h1>
          <p className="text-xs text-zinc-400 max-w-xs">
            This dashboard requires an authorized admin email or role.
          </p>
        </div>
        <Link
          to="/"
          className="min-h-[44px] px-4 py-2 rounded-xl bg-zinc-800 text-zinc-200 text-xs font-semibold flex items-center gap-1.5"
        >
          <ArrowLeft size={14} /> Return to App
        </Link>
      </div>
    );
  }

  if (loading) {
    return <AppSplash message="Loading athlete analytics..." />;
  }

  return (
    <div className="space-y-5 pb-8">
      <div className="pro-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-400">
            <Shield size={15} />
            <span>Admin Control Center</span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-zinc-900 border border-white/10 text-zinc-300">
              {isLocalMode ? 'Local Snapshot' : 'Supabase Live'}
            </span>
          </div>
          <h1 className="text-xl font-bold text-zinc-100 mt-1">Athlete Progression &amp; Wrist Telemetry</h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadDashboard}
            className="min-h-[40px] px-3 rounded-xl bg-zinc-900 border border-white/10 text-zinc-200 text-xs font-semibold flex items-center gap-1.5 hover:bg-zinc-800"
          >
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => downloadAthletesCsv(filteredAthletes)}
            disabled={filteredAthletes.length === 0}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#22C55E] text-zinc-950 text-xs font-bold flex items-center gap-1.5 hover:bg-[#22C55E]/90 disabled:opacity-50"
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-rose-950/50 border border-rose-500/40 rounded-xl p-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      <AdminKpiGrid kpis={data.kpis} />

      <AdminUsersTable
        athletes={filteredAthletes}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        filterMode={filterMode}
        onFilterChange={setFilterMode}
        onSelectAthlete={setSelectedAthlete}
      />

      <AdminUserDrawer
        athlete={selectedAthlete}
        onClose={() => setSelectedAthlete(null)}
      />
    </div>
  );
}


export default AdminDashboardScreen;
