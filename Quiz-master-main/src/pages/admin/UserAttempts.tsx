import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Search, Filter, Trophy, Clock, Target, Users, ChevronRight } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useNavigate, Link } from 'react-router-dom';
import { cn } from '../../lib/utils';

export function UserAttempts() {
  const navigate = useNavigate();
  const [attempts, setAttempts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchAttempts();
  }, []);

  const fetchAttempts = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('attempts')
      .select('*, quizzes(title), users(name, email)')
      .order('completed_at', { ascending: false });

    if (data) setAttempts(data);
    setLoading(false);
  };

  const filteredAttempts = attempts.filter(a => 
    a.users?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    a.users?.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    a.quizzes?.title?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="pb-24 pt-4 md:pt-20 px-4 max-w-7xl mx-auto">
      <header className="mb-10 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/admin')}
            className="p-2 rounded-xl bg-accent hover:bg-accent/80 transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">User Attempts</h1>
            <p className="text-muted-foreground">View detailed performance of all users.</p>
          </div>
        </div>
      </header>

      <div className="mb-8 relative max-w-md">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
        <input
          type="text"
          placeholder="Search by user or quiz..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-12 pr-4 py-3 bg-card border border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/50 shadow-sm transition-all"
        />
      </div>

      <div className="bg-card border border-border rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-accent/50 border-b border-border">
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-muted-foreground">User</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-muted-foreground">Quiz</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-muted-foreground">Score</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-muted-foreground">Time Taken</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-muted-foreground">Completed At</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-muted-foreground text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                [1, 2, 3, 4, 5].map(i => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={6} className="px-6 py-8 h-16 bg-accent/20"></td>
                  </tr>
                ))
              ) : filteredAttempts.length > 0 ? (
                filteredAttempts.map((attempt) => (
                  <tr key={attempt.id} className="hover:bg-accent/30 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="font-bold">{attempt.users?.name}</div>
                      <div className="text-xs text-muted-foreground">{attempt.users?.email}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium">{attempt.quizzes?.title}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className={cn(
                        "font-bold",
                        attempt.score >= 80 ? "text-green-500" :
                        attempt.score >= 50 ? "text-yellow-500" :
                        "text-red-500"
                      )}>
                        {attempt.score}%
                      </div>
                      <div className="text-[10px] uppercase font-bold text-muted-foreground">
                        {attempt.correct_answers}/{attempt.total_questions} Correct
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm font-medium">
                      {Math.floor(attempt.time_taken / 60)}m {attempt.time_taken % 60}s
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">
                      {new Date(attempt.completed_at).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        to={`/result/${attempt.id}`}
                        className="p-2 rounded-lg hover:bg-primary/10 text-primary transition-colors inline-flex items-center gap-1 text-xs font-bold uppercase tracking-widest"
                      >
                        Details <ChevronRight size={14} />
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">
                    No attempts found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
