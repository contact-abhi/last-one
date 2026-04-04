import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Plus, Edit2, Trash2, BookOpen, Users, ChevronRight, BarChart, Settings } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/utils';
import { Quiz } from '../../types';

export function AdminDashboard() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalQuizzes: 0,
    totalAttempts: 0,
    totalUsers: 0,
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const [quizzesRes, attemptsRes, usersRes] = await Promise.all([
      supabase.from('quizzes').select('*, questions(count)').order('title', { ascending: true }),
      supabase.from('attempts').select('id', { count: 'exact' }),
      supabase.from('users').select('id', { count: 'exact' }),
    ]);

    if (quizzesRes.error) console.error("Error fetching:", quizzesRes.error);
    if (attemptsRes.error) console.error("Error fetching:", attemptsRes.error);
    if (usersRes.error) console.error("Error fetching:", usersRes.error);

    if (quizzesRes.data) {
      console.log("DATA:", quizzesRes.data);
      const mappedQuizzes = quizzesRes.data.map(q => ({
        ...q,
        total_questions: q.questions?.[0]?.count || 0
      }));
      setQuizzes(mappedQuizzes);
    }
    setStats({
      totalQuizzes: quizzesRes.data?.length || 0,
      totalAttempts: attemptsRes.count || 0,
      totalUsers: usersRes.count || 0,
    });
    setLoading(false);
  };

  const deleteQuiz = async (id: string) => {
    if (!confirm('Are you sure you want to delete this quiz? All associated questions and attempts will be lost.')) return;
    
    const { error } = await supabase.from('quizzes').delete().eq('id', id);
    if (!error) {
      setQuizzes(quizzes.filter(q => q.id !== id));
    }
  };

  return (
    <div className="pb-24 pt-4 md:pt-20 px-4 max-w-7xl mx-auto">
      <header className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold tracking-tight mb-2">Admin Panel</h1>
          <p className="text-muted-foreground">Manage quizzes, questions, and view user performance.</p>
        </div>
        <Link
          to="/admin/quiz/new"
          className="flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-2xl font-bold shadow-lg shadow-primary/20 hover:opacity-90 transition-all"
        >
          <Plus size={20} />
          Create New Quiz
        </Link>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        <AdminStatCard icon={BookOpen} label="Total Quizzes" value={stats.totalQuizzes} color="text-blue-500" />
        <AdminStatCard icon={BarChart} label="Total Attempts" value={stats.totalAttempts} color="text-green-500" />
        <AdminStatCard icon={Users} label="Total Users" value={stats.totalUsers} color="text-purple-500" />
      </div>

      <section>
        <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
          <Settings className="text-primary" /> Manage Quizzes
        </h2>
        
        <div className="bg-card border border-border rounded-3xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-accent/50 border-b border-border">
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-muted-foreground">Quiz Title</th>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-muted-foreground">Category</th>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-muted-foreground">Difficulty</th>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-muted-foreground">Attempts</th>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-muted-foreground text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {loading ? (
                  [1, 2, 3].map(i => (
                    <tr key={i} className="animate-pulse">
                      <td colSpan={5} className="px-6 py-8 h-16 bg-accent/20"></td>
                    </tr>
                  ))
                ) : quizzes.length > 0 ? (
                  quizzes.map((quiz) => (
                    <tr key={quiz.id} className="hover:bg-accent/30 transition-colors group">
                      <td className="px-6 py-4">
                        <div className="font-bold">{quiz.title}</div>
                        <div className="text-xs text-muted-foreground">
                          {quiz.duration} mins • {(quiz as any).total_questions || 0} questions
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-2 py-1 rounded-md bg-primary/10 text-primary text-[10px] font-bold uppercase">
                          {quiz.category}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={cn(
                          "px-2 py-1 rounded-md text-[10px] font-bold uppercase border",
                          quiz.difficulty === 'Easy' ? "bg-green-500/10 text-green-500 border-green-500/20" :
                          quiz.difficulty === 'Hard' ? "bg-red-500/10 text-red-500 border-red-500/20" :
                          "bg-yellow-500/10 text-yellow-500 border-yellow-500/20"
                        )}>
                          {quiz.difficulty}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm font-medium">
                        {quiz.attempts_count || 0}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            to={`/admin/quiz/${quiz.id}`}
                            className="p-2 rounded-lg hover:bg-primary/10 text-primary transition-colors"
                            title="Edit Quiz & Questions"
                          >
                            <Edit2 size={18} />
                          </Link>
                          <button
                            onClick={() => deleteQuiz(quiz.id)}
                            className="p-2 rounded-lg hover:bg-red-500/10 text-red-500 transition-colors"
                            title="Delete Quiz"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">
                      No quizzes found. Create your first one!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-8">
        <Link
          to="/admin/attempts"
          className="group p-8 rounded-3xl bg-card border border-border hover:border-primary transition-all shadow-sm hover:shadow-md flex items-center justify-between"
        >
          <div>
            <h3 className="text-xl font-bold mb-1">User Attempts</h3>
            <p className="text-sm text-muted-foreground">View detailed performance of all users.</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-all">
            <ChevronRight size={24} />
          </div>
        </Link>
        
        <div className="p-8 rounded-3xl bg-primary/5 border border-primary/10 flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold mb-1">Need Help?</h3>
            <p className="text-sm text-muted-foreground">Check the documentation for managing quizzes.</p>
          </div>
          <BookOpen size={32} className="text-primary opacity-50" />
        </div>
      </div>
    </div>
  );
}

function AdminStatCard({ icon: Icon, label, value, color }: any) {
  return (
    <div className="bg-card border border-border p-6 rounded-3xl shadow-sm">
      <div className={cn("p-3 rounded-2xl bg-accent w-fit mb-4", color)}>
        <Icon size={24} />
      </div>
      <div className="text-3xl font-bold mb-1 tracking-tight">{value}</div>
      <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</div>
    </div>
  );
}
