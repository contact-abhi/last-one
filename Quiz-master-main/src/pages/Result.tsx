import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Trophy, RotateCcw, Home, Medal, CheckCircle2, XCircle, BarChart3, ListChecks } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { supabase } from '../lib/supabase';
import { cn } from '../lib/utils';

export function Result() {
  const { id } = useParams();
  const [attempt, setAttempt] = useState<any>(null);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [questions, setQuestions] = useState<any[]>([]);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchResult();
  }, [id]);

  const fetchResult = async () => {
    const { data: attemptData } = await supabase
      .from('attempts')
      .select('*, quizzes(title, id)')
      .eq('id', id)
      .single();

    if (attemptData) {
      setAttempt(attemptData);
      fetchLeaderboard(attemptData.quiz_id);
      fetchReviewData(attemptData.quiz_id, attemptData.id);
    }
    setLoading(false);
  };

  const fetchReviewData = async (quizId: string, attemptId: string) => {
    const { data: questionsData } = await supabase
      .from('questions')
      .select('*')
      .eq('quiz_id', quizId);
    
    const { data: answersData } = await supabase
      .from('answers')
      .select('*')
      .eq('attempt_id', attemptId);

    if (questionsData) setQuestions(questionsData);
    if (answersData) {
      const answersMap = answersData.reduce((acc: any, curr: any) => {
        acc[curr.question_id] = curr.selected_option;
        return acc;
      }, {});
      setUserAnswers(answersMap);
    }
  };

  const fetchLeaderboard = async (quizId: string) => {
    const { data } = await supabase
      .from('attempts')
      .select(`
        score, 
        user_id, 
        completed_at, 
        total_questions, 
        correct_answers, 
        time_taken,
        users (name)
      `)
      .eq('quiz_id', quizId)
      .order('score', { ascending: false })
      .order('time_taken', { ascending: true })
      .limit(10);
    
    if (data) setLeaderboard(data);
  };

  useEffect(() => {
    if (attempt?.quiz_id) {
      const channel = supabase
        .channel('leaderboard-changes')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'attempts',
            filter: `quiz_id=eq.${attempt.quiz_id}`,
          },
          () => {
            fetchLeaderboard(attempt.quiz_id);
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [attempt?.quiz_id]);

  if (loading) return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  if (!attempt) return <div>Result not found</div>;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  const chartData = [
    { name: 'Correct', value: attempt.correct_answers, color: '#22c55e' },
    { name: 'Wrong', value: attempt.wrong_answers, color: '#ef4444' },
    { name: 'Unattempted', value: attempt.total_questions - (attempt.correct_answers + attempt.wrong_answers), color: '#94a3b8' },
  ];

  return (
    <div className="pb-24 pt-4 md:pt-20 px-4 max-w-4xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-card border border-border rounded-3xl p-8 text-center mb-8 shadow-xl overflow-hidden relative"
      >
        <div className="absolute top-0 left-0 w-full h-2 bg-primary" />
        
        <div className="flex flex-col md:flex-row items-center gap-8">
          <div className="flex-1 text-center md:text-left">
            <div className="w-20 h-20 bg-yellow-100 text-yellow-600 rounded-2xl flex items-center justify-center mb-6 mx-auto md:mx-0 rotate-3">
              <Trophy size={40} />
            </div>
            <h1 className="text-3xl font-bold mb-2">Quiz Completed!</h1>
            <p className="text-muted-foreground mb-6">You've done a great job on {attempt.quizzes?.title}</p>
            
            <div className="flex flex-wrap gap-4 justify-center md:justify-start">
              <Link
                to={`/quiz/${attempt.quizzes?.id}`}
                className="flex items-center gap-2 px-6 py-2.5 bg-primary text-primary-foreground rounded-xl font-bold hover:opacity-90 transition-opacity text-sm"
              >
                <RotateCcw size={18} /> Try Again
              </Link>
              <Link
                to="/"
                className="flex items-center gap-2 px-6 py-2.5 bg-accent text-accent-foreground rounded-xl font-bold hover:opacity-90 transition-opacity text-sm"
              >
                <Home size={18} /> Back Home
              </Link>
            </div>
          </div>

          <div className="w-full md:w-64 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 md:relative md:top-auto md:left-auto md:translate-x-0 md:translate-y-0 md:-mt-36 text-center">
              <div className="text-3xl font-bold text-primary">{attempt.score}%</div>
              <div className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Score</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
          <div className="bg-accent/50 p-4 rounded-2xl border border-border/50">
            <div className="text-xs text-muted-foreground mb-1 uppercase tracking-wider font-bold">Accuracy</div>
            <div className="text-2xl font-bold text-primary">
              {Math.round((attempt.correct_answers / attempt.total_questions) * 100)}%
            </div>
          </div>
          <div className="bg-accent/50 p-4 rounded-2xl border border-border/50">
            <div className="text-xs text-muted-foreground mb-1 uppercase tracking-wider font-bold">Correct</div>
            <div className="text-2xl font-bold text-green-500">{attempt.correct_answers}</div>
          </div>
          <div className="bg-accent/50 p-4 rounded-2xl border border-border/50">
            <div className="text-xs text-muted-foreground mb-1 uppercase tracking-wider font-bold">Wrong</div>
            <div className="text-2xl font-bold text-destructive">{attempt.wrong_answers}</div>
          </div>
          <div className="bg-accent/50 p-4 rounded-2xl border border-border/50">
            <div className="text-xs text-muted-foreground mb-1 uppercase tracking-wider font-bold">Time</div>
            <div className="text-2xl font-bold text-primary">{formatTime(attempt.time_taken)}</div>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <section>
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
              <ListChecks className="text-primary" /> Question Review
            </h2>
            <div className="space-y-4">
              {questions.map((q, idx) => {
                const selected = userAnswers[q.id];
                const isCorrect = selected === q.correct_answer;
                const options = [
                  { key: 'a', text: q.option_a },
                  { key: 'b', text: q.option_b },
                  { key: 'c', text: q.option_c },
                  { key: 'd', text: q.option_d },
                ];

                return (
                  <motion.div
                    key={q.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="bg-card border border-border rounded-2xl p-6 shadow-sm"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center font-bold text-sm">
                          {idx + 1}
                        </span>
                        <h3 className="font-bold text-lg">{q.question}</h3>
                      </div>
                      {selected ? (
                        isCorrect ? (
                          <CheckCircle2 className="text-green-500 shrink-0" />
                        ) : (
                          <XCircle className="text-destructive shrink-0" />
                        )
                      ) : (
                        <span className="text-xs font-bold text-muted-foreground uppercase bg-accent px-2 py-1 rounded">Skipped</span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {options.map((opt) => {
                        const isUserChoice = selected === opt.key;
                        const isCorrectAnswer = q.correct_answer === opt.key;
                        
                        return (
                          <div
                            key={opt.key}
                            className={cn(
                              "p-3 rounded-xl border-2 text-sm transition-all flex items-center justify-between",
                              isCorrectAnswer 
                                ? "border-green-500 bg-green-500/5 text-green-700 dark:text-green-400 font-bold" 
                                : isUserChoice && !isCorrect
                                  ? "border-destructive bg-destructive/5 text-destructive font-bold"
                                  : "border-border bg-accent/30 text-muted-foreground"
                            )}
                          >
                            <div className="flex items-center gap-3">
                              <span className="uppercase font-bold opacity-50">{opt.key}.</span>
                              <span>{opt.text}</span>
                            </div>
                            {isCorrectAnswer && <CheckCircle2 size={14} className="text-green-500" />}
                            {isUserChoice && !isCorrect && <XCircle size={14} className="text-destructive" />}
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </section>
        </div>

        <div className="lg:col-span-1">
          <section className="sticky top-24">
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
              <Medal className="text-primary" /> Leaderboard
            </h2>
            <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
              <div className="grid grid-cols-12 gap-2 p-3 bg-accent/50 text-[10px] font-bold uppercase tracking-wider text-muted-foreground border-b border-border">
                <div className="col-span-2">Rank</div>
                <div className="col-span-6">User</div>
                <div className="col-span-4 text-right">Score</div>
              </div>
              {leaderboard.map((entry, index) => (
                <div
                  key={index}
                  className={cn(
                    "grid grid-cols-12 gap-2 items-center p-3 border-b border-border last:border-0 transition-colors",
                    entry.user_id === attempt.user_id ? "bg-primary/10" : "hover:bg-accent/30"
                  )}
                >
                  <div className="col-span-2">
                    <span className={cn(
                      "w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px]",
                      index === 0 ? "bg-yellow-500 text-white" : 
                      index === 1 ? "bg-gray-400 text-white" : 
                      index === 2 ? "bg-orange-500 text-white" : 
                      "text-muted-foreground"
                    )}>
                      {index + 1}
                    </span>
                  </div>
                  <div className="col-span-6 flex items-center gap-2">
                    <div className="w-6 h-6 bg-primary/10 text-primary rounded-full flex items-center justify-center text-[10px] font-bold shrink-0">
                      {(entry.users?.name || 'User').slice(0, 2).toUpperCase()}
                    </div>
                    <span className="font-bold text-xs truncate">
                      {entry.users?.name || `User ${entry.user_id.slice(0, 5)}`}
                    </span>
                  </div>
                  <div className="col-span-4 text-right font-bold text-xs">
                    {entry.correct_answers}/{entry.total_questions}
                  </div>
                </div>
              ))}
              {leaderboard.length === 0 && (
                <div className="p-8 text-center text-muted-foreground text-sm">
                  No attempts yet.
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
