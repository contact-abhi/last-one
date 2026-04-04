import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Trophy, Clock, Target, ArrowRight, Medal, Star, Zap, Award } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabase';
import { Link } from 'react-router-dom';
import { cn } from '../lib/utils';

export function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalQuizzes: 0,
    avgScore: 0,
    bestScore: 0,
    totalTime: 0,
  });
  const [recentAttempts, setRecentAttempts] = useState<any[]>([]);
  const [badges, setBadges] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    setLoading(true);
    const [statsRes, attemptsRes, userRes] = await Promise.all([
      supabase.from('attempts').select('score, time_taken').eq('user_id', user?.id),
      supabase.from('attempts').select('*, quizzes(title)').eq('user_id', user?.id).order('completed_at', { ascending: false }).limit(5),
      supabase.from('users').select('badges').eq('id', user?.id).single()
    ]);

    if (statsRes.data && statsRes.data.length > 0) {
      const total = statsRes.data.length;
      const avg = Math.round(statsRes.data.reduce((acc, curr) => acc + curr.score, 0) / total);
      const best = Math.max(...statsRes.data.map(d => d.score));
      const time = statsRes.data.reduce((acc, curr) => acc + curr.time_taken, 0);
      setStats({ totalQuizzes: total, avgScore: avg, bestScore: best, totalTime: time });
    }

    if (attemptsRes.data) setRecentAttempts(attemptsRes.data);
    if (userRes.data) setBadges(userRes.data.badges || []);
    setLoading(false);
  };

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-card border border-border p-10 rounded-3xl shadow-xl max-w-md"
        >
          <div className="w-20 h-20 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto mb-6">
            <Target size={40} />
          </div>
          <h2 className="text-2xl font-bold mb-4">Your Journey Awaits</h2>
          <p className="text-muted-foreground mb-8">Sign in to track your progress, earn badges, and compete on the leaderboard.</p>
          <Link to="/auth" className="block w-full bg-primary text-primary-foreground py-3 rounded-2xl font-bold shadow-lg shadow-primary/20 hover:opacity-90 transition-all">
            Sign In Now
          </Link>
        </motion.div>
      </div>
    );
  }

  const badgeIcons: Record<string, any> = {
    'Beginner': { icon: Star, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    'Expert': { icon: Trophy, color: 'text-yellow-500', bg: 'bg-yellow-500/10' },
    'Speedster': { icon: Zap, color: 'text-purple-500', bg: 'bg-purple-500/10' },
    'Perfect': { icon: Award, color: 'text-green-500', bg: 'bg-green-500/10' },
  };

  return (
    <div className="pb-24 pt-4 md:pt-20 px-4 max-w-7xl mx-auto">
      <header className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold tracking-tight mb-2">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back, <span className="text-foreground font-bold">{user.email?.split('@')[0]}</span>! Ready for a challenge?</p>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground bg-accent px-4 py-2 rounded-full border border-border">
          <Clock size={14} className="text-primary" />
          <span>Last active: {new Date().toLocaleDateString()}</span>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        <StatCard icon={Target} label="Total Quizzes" value={stats.totalQuizzes} color="text-blue-500" delay={0} />
        <StatCard icon={Medal} label="Average Score" value={`${stats.avgScore}%`} color="text-yellow-500" delay={0.1} />
        <StatCard icon={Trophy} label="Best Score" value={`${stats.bestScore}%`} color="text-green-500" delay={0.2} />
        <StatCard icon={Clock} label="Time Spent" value={`${Math.round(stats.totalTime / 60)}m`} color="text-purple-500" delay={0.3} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <section>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <Clock className="text-primary" /> Recent Activity
              </h2>
              <Link to="/quizzes" className="text-primary text-sm font-bold flex items-center gap-1 hover:underline">
                Explore all <ArrowRight size={16} />
              </Link>
            </div>

            <div className="space-y-4">
              {recentAttempts.length > 0 ? (
                recentAttempts.map((attempt, index) => (
                  <motion.div
                    key={attempt.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="group bg-card border border-border p-5 rounded-2xl flex items-center justify-between hover:border-primary/50 transition-all hover:shadow-md"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-accent rounded-xl flex items-center justify-center text-primary font-bold group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                        {attempt.quizzes?.title.slice(0, 1)}
                      </div>
                      <div>
                        <h3 className="font-bold group-hover:text-primary transition-colors">{attempt.quizzes?.title}</h3>
                        <p className="text-xs text-muted-foreground">
                          {new Date(attempt.completed_at).toLocaleDateString()} • {Math.round(attempt.time_taken / 60)}m taken
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-primary">
                        {attempt.score}%
                      </div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        {attempt.correct_answers}/{attempt.total_questions} Correct
                      </div>
                    </div>
                  </motion.div>
                ))
              ) : (
                <div className="text-center py-16 bg-accent/30 rounded-3xl border-2 border-dashed border-border">
                  <p className="text-muted-foreground font-medium">No quizzes taken yet. Start your first challenge!</p>
                  <Link to="/quizzes" className="mt-4 inline-flex items-center gap-2 text-primary font-bold">
                    Browse Quizzes <ArrowRight size={16} />
                  </Link>
                </div>
              )}
            </div>
          </section>
        </div>

        <div className="lg:col-span-1">
          <section className="sticky top-24">
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
              <Award className="text-primary" /> My Badges
            </h2>
            <div className="bg-card border border-border rounded-3xl p-6 shadow-sm">
              {badges.length > 0 ? (
                <div className="grid grid-cols-2 gap-4">
                  {badges.map((badge) => {
                    const config = badgeIcons[badge] || { icon: Award, color: 'text-primary', bg: 'bg-primary/10' };
                    const Icon = config.icon;
                    return (
                      <motion.div
                        key={badge}
                        whileHover={{ scale: 1.05 }}
                        className={cn("p-4 rounded-2xl flex flex-col items-center text-center gap-2 border border-transparent hover:border-border transition-all", config.bg)}
                      >
                        <Icon size={32} className={config.color} />
                        <span className="text-xs font-bold uppercase tracking-wider">{badge}</span>
                      </motion.div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="w-16 h-16 bg-accent rounded-full flex items-center justify-center mx-auto mb-4 opacity-50">
                    <Award size={32} className="text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground">Complete quizzes to earn your first badges!</p>
                </div>
              )}
              
              <div className="mt-8 pt-6 border-t border-border">
                <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4">Next Milestone</h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>Quiz Master</span>
                    <span className="text-primary">{Math.min(stats.totalQuizzes, 10)}/10</span>
                  </div>
                  <div className="h-2 bg-accent rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min((stats.totalQuizzes / 10) * 100, 100)}%` }}
                      className="h-full bg-primary"
                    />
                  </div>
                  <p className="text-[10px] text-muted-foreground">Take 10 quizzes to earn the Expert badge.</p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color, delay }: any) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="bg-card border border-border p-6 rounded-3xl shadow-sm hover:shadow-md transition-shadow"
    >
      <div className={cn("p-3 rounded-2xl bg-accent w-fit mb-4", color)}>
        <Icon size={24} />
      </div>
      <div className="text-3xl font-bold mb-1 tracking-tight">{value}</div>
      <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</div>
    </motion.div>
  );
}
