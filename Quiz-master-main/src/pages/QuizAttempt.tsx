import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Clock, ChevronRight, ChevronLeft, Flag, Target, AlertTriangle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { cn } from '../lib/utils';

export function QuizAttempt() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [quiz, setQuiz] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  
  // Anti-cheating state
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [showWarning, setShowWarning] = useState(false);
  const MAX_TAB_SWITCHES = 2;

  /** Avoid re-firing auto-submit when time is already 0 and a submit attempt finishes (success or fail). */
  const timeUpSubmitOnceRef = useRef(false);
  /** Same for forced submit after max tab switches (each switch can re-trigger visibility). */
  const tabForcedSubmitOnceRef = useRef(false);

  const STORAGE_KEY = `quiz_state_${id}_${user?.id}`;

  const handleSubmit = useCallback(async () => {
    if (isSubmitting) return;
    if (!user?.id) {
      setSubmitError('You must be signed in to submit your quiz.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    let correctAnswers = 0;
    let wrongAnswers = 0;
    const answerRecords: any[] = [];

    questions.forEach((q, idx) => {
      const selected = answers[idx];
      if (selected === q.correct_answer) {
        correctAnswers++;
      } else if (selected) {
        wrongAnswers++;
      }

      answerRecords.push({
        question_id: q.id,
        selected_option: selected || ''
      });
    });

    const score = questions.length > 0 ? Math.round((correctAnswers / questions.length) * 100) : 0;
    const timeTaken = quiz ? quiz.duration * 60 - timeLeft : 0;

    try {
      const { data: attemptData, error: attemptError } = await supabase
        .from('attempts')
        .insert({
          user_id: user.id,
          quiz_id: id,
          score,
          total_questions: questions.length,
          correct_answers: correctAnswers,
          wrong_answers: wrongAnswers,
          time_taken: timeTaken,
          completed_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (attemptError) throw attemptError;
      if (!attemptData) throw new Error('Could not save your attempt. Please try again.');

      const answersToInsert = answerRecords
        .filter((a) => a.selected_option !== '')
        .map((a) => ({
          ...a,
          attempt_id: attemptData.id,
        }));

      if (answersToInsert.length > 0) {
        const { error: answersError } = await supabase.from('answers').insert(answersToInsert);
        if (answersError) throw answersError;
      }

      const { error: rpcError } = await supabase.rpc('increment_quiz_attempts', { quiz_id: id });
      if (rpcError) console.error('increment_quiz_attempts:', rpcError);

      const { data: userStats } = await supabase
        .from('attempts')
        .select('score, time_taken, total_questions')
        .eq('user_id', user.id);

      if (userStats) {
        const totalAttempts = userStats.length;
        const newBadges: string[] = [];

        if (totalAttempts >= 1) newBadges.push('Beginner');
        if (totalAttempts >= 10) newBadges.push('Expert');

        const isSpeedster =
          !!quiz && score >= 80 && timeTaken < quiz.duration * 60 * 0.25;
        if (isSpeedster) newBadges.push('Speedster');

        if (score === 100 && questions.length >= 5) newBadges.push('Perfect');

        if (newBadges.length > 0) {
          const { data: userData } = await supabase.from('users').select('badges').eq('id', user.id).single();
          const currentBadges = userData?.badges || [];
          const updatedBadges = Array.from(new Set([...currentBadges, ...newBadges]));

          if (updatedBadges.length > currentBadges.length) {
            await supabase.from('users').update({ badges: updatedBadges }).eq('id', user.id);
          }
        }
      }

      localStorage.removeItem(STORAGE_KEY);
      navigate(`/result/${attemptData.id}`);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Something went wrong while submitting.';
      setSubmitError(message);
      console.error('Quiz submit failed:', e);
    } finally {
      setIsSubmitting(false);
    }
  }, [isSubmitting, questions, answers, quiz, timeLeft, user?.id, id, navigate, STORAGE_KEY]);

  useEffect(() => {
    timeUpSubmitOnceRef.current = false;
    tabForcedSubmitOnceRef.current = false;
    fetchQuizData();
  }, [id]);

  const [showResumeModal, setShowResumeModal] = useState(false);
  const [pendingState, setPendingState] = useState<any>(null);

  // Persistence: Load state
  useEffect(() => {
    if (!loading && quiz && user) {
      const savedState = localStorage.getItem(STORAGE_KEY);
      if (savedState) {
        try {
          const parsed = JSON.parse(savedState);
          setPendingState(parsed);
          setShowResumeModal(true);
        } catch (e) {
          console.error("Failed to load saved state", e);
        }
      }
    }
  }, [loading, quiz, user, STORAGE_KEY]);

  const handleResume = () => {
    if (pendingState) {
      setAnswers(pendingState.savedAnswers || {});
      setTimeLeft(pendingState.savedTime || quiz.duration * 60);
      setCurrentIdx(pendingState.savedIdx || 0);
      setTabSwitchCount(pendingState.savedSwitches || 0);
    }
    setShowResumeModal(false);
  };

  const handleRestart = () => {
    localStorage.removeItem(STORAGE_KEY);
    setShowResumeModal(false);
  };

  // Persistence: Save state
  useEffect(() => {
    if (!loading && quiz && user && !isSubmitting) {
      const stateToSave = {
        savedAnswers: answers,
        savedTime: timeLeft,
        savedIdx: currentIdx,
        savedSwitches: tabSwitchCount
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
    }
  }, [answers, timeLeft, currentIdx, tabSwitchCount, loading, quiz, user, isSubmitting, STORAGE_KEY]);

  // Timer logic
  useEffect(() => {
    if (timeLeft > 0 && !isSubmitting) {
      const timer = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
      return () => clearInterval(timer);
    }
    if (
      timeLeft === 0 &&
      quiz &&
      !loading &&
      !isSubmitting &&
      !timeUpSubmitOnceRef.current
    ) {
      timeUpSubmitOnceRef.current = true;
      void handleSubmit();
    }
  }, [timeLeft, quiz, loading, isSubmitting, handleSubmit]);

  // Anti-cheating logic
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && !isSubmitting) {
        setTabSwitchCount((prev) => {
          const newCount = prev + 1;
          if (newCount >= MAX_TAB_SWITCHES && !tabForcedSubmitOnceRef.current) {
            tabForcedSubmitOnceRef.current = true;
            void handleSubmit();
          } else if (newCount < MAX_TAB_SWITCHES) {
            setShowWarning(true);
          }
          return newCount;
        });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [isSubmitting, handleSubmit]);

  const fetchQuizData = async () => {
    const [quizRes, questionsRes] = await Promise.all([
      supabase.from('quizzes').select('*').eq('id', id).single(),
      supabase.from('questions').select('*').eq('quiz_id', id)
    ]);

    if (quizRes.error) console.error("Error fetching:", quizRes.error);
    if (questionsRes.error) console.error("Error fetching:", questionsRes.error);

    if (quizRes.data && questionsRes.data) {
      console.log("DATA:", quizRes.data);
      console.log("DATA:", questionsRes.data);
      setQuiz(quizRes.data);
      setQuestions(questionsRes.data);
      setTimeLeft(quizRes.data.duration * 60);
    }
    setLoading(false);
  };

  const handleAnswer = (option: string) => {
    setAnswers(prev => ({ ...prev, [currentIdx]: option }));
  };

  if (loading) return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  if (!quiz) return <div className="flex items-center justify-center min-h-screen">Quiz not found</div>;
  if (questions.length === 0) return <div className="flex items-center justify-center min-h-screen">No questions found for this quiz</div>;

  const currentQuestion = questions[currentIdx];
  const progress = ((currentIdx + 1) / questions.length) * 100;
  const options = [
    { key: 'a', text: currentQuestion.option_a },
    { key: 'b', text: currentQuestion.option_b },
    { key: 'c', text: currentQuestion.option_c },
    { key: 'd', text: currentQuestion.option_d },
  ];

  return (
    <div className="min-h-screen bg-background pb-24 md:pb-0 md:pt-20">
      {/* Resume Modal */}
      <AnimatePresence>
        {showResumeModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-card border border-border p-8 rounded-[2.5rem] max-w-md w-full shadow-2xl"
            >
              <div className="w-16 h-16 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mb-6">
                <Clock size={32} />
              </div>
              <h2 className="text-2xl font-bold mb-2">Resume Quiz?</h2>
              <p className="text-muted-foreground mb-8">
                We found an unfinished attempt. Would you like to continue where you left off?
              </p>
              <div className="flex gap-4">
                <button
                  onClick={handleResume}
                  className="flex-1 py-4 bg-primary text-primary-foreground rounded-2xl font-bold hover:opacity-90 transition-all"
                >
                  Resume
                </button>
                <button
                  onClick={handleRestart}
                  className="flex-1 py-4 bg-accent text-accent-foreground rounded-2xl font-bold hover:bg-accent/80 transition-all"
                >
                  Start Fresh
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      <div className="fixed top-0 left-0 w-full h-1.5 bg-accent z-50">
        <motion.div
          className="h-full bg-primary"
          initial={{ width: 0 }}
          animate={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        />
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        <header className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold">{quiz.title}</h1>
            <p className="text-sm text-muted-foreground">
              {quiz.category} • {questions.length} Questions
            </p>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary rounded-full font-mono font-bold">
            <Clock size={18} />
            {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <div className="lg:col-span-3">
            <div className="w-full h-2 bg-accent rounded-full mb-8 overflow-hidden">
              <motion.div
                className="h-full bg-primary"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
              />
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={currentIdx}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-card border border-border p-6 md:p-10 rounded-3xl shadow-sm min-h-[400px] flex flex-col"
              >
                <div className="mb-8">
                  <span className="text-primary font-bold text-sm uppercase tracking-wider mb-2 block">
                    Question {currentIdx + 1}
                  </span>
                  <h2 className="text-2xl md:text-3xl font-bold leading-tight">
                    {currentQuestion.question}
                  </h2>
                </div>

                <div className="space-y-4 mt-auto">
                  {options.map((opt) => (
                    <button
                      key={opt.key}
                      onClick={() => handleAnswer(opt.key)}
                      className={cn(
                        "w-full p-5 text-left rounded-2xl border-2 transition-all flex items-center justify-between group",
                        answers[currentIdx] === opt.key
                          ? "border-primary bg-primary/5 text-primary shadow-sm"
                          : "border-border hover:border-primary/30 hover:bg-accent/50"
                      )}
                    >
                      <div className="flex items-center gap-4">
                        <span className={cn(
                          "w-8 h-8 rounded-lg border flex items-center justify-center font-bold text-sm uppercase",
                          answers[currentIdx] === opt.key 
                            ? "bg-primary text-primary-foreground border-primary" 
                            : "bg-accent border-border group-hover:border-primary/50"
                        )}>
                          {opt.key}
                        </span>
                        <span className="font-medium text-lg">{opt.text}</span>
                      </div>
                      {answers[currentIdx] === opt.key && (
                        <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                          <div className="w-2 h-2 bg-white rounded-full" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="mt-8 space-y-4">
              {submitError && (
                <p className="text-sm text-destructive font-medium rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3">
                  {submitError}
                </p>
              )}
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setCurrentIdx((prev) => Math.max(0, prev - 1))}
                  disabled={currentIdx === 0}
                  className="flex items-center gap-2 px-6 py-3 rounded-xl border border-border hover:bg-accent transition-colors disabled:opacity-50 font-semibold"
                >
                  <ChevronLeft size={20} /> Previous
                </button>

                {currentIdx === questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => void handleSubmit()}
                    disabled={isSubmitting}
                    className="flex items-center gap-2 px-10 py-3 bg-primary text-primary-foreground rounded-xl font-bold hover:opacity-90 transition-all shadow-lg shadow-primary/20 disabled:opacity-50"
                  >
                    <Flag size={20} /> {isSubmitting ? 'Submitting…' : 'Finish Quiz'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCurrentIdx((prev) => Math.min(questions.length - 1, prev + 1))}
                    className="flex items-center gap-2 px-8 py-3 bg-primary text-primary-foreground rounded-xl font-bold hover:opacity-90 transition-all shadow-lg shadow-primary/20"
                  >
                    Next <ChevronRight size={20} />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-card border border-border p-6 rounded-3xl sticky top-24">
              <h3 className="font-bold mb-4 flex items-center gap-2">
                <Target size={18} className="text-primary" />
                Quiz Progress
              </h3>
              
              <div className="grid grid-cols-5 gap-2">
                {questions.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentIdx(idx)}
                    className={cn(
                      "aspect-square rounded-lg border-2 flex items-center justify-center font-bold text-sm transition-all",
                      currentIdx === idx 
                        ? "border-primary bg-primary text-primary-foreground scale-110 z-10" 
                        : answers[idx] 
                          ? "border-primary/50 bg-primary/10 text-primary" 
                          : "border-border text-muted-foreground hover:border-primary/30"
                    )}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>

              <div className="mt-8 space-y-3">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <div className="w-3 h-3 rounded bg-primary" />
                  <span>Current Question</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <div className="w-3 h-3 rounded bg-primary/20 border border-primary/50" />
                  <span>Attempted</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <div className="w-3 h-3 rounded bg-accent border border-border" />
                  <span>Unattempted</span>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-border">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-muted-foreground">Attempted</span>
                  <span className="font-bold">{Object.keys(answers).length} / {questions.length}</span>
                </div>
                <div className="w-full h-1.5 bg-accent rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-primary transition-all duration-500" 
                    style={{ width: `${(Object.keys(answers).length / questions.length) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Anti-cheating Warning Modal */}
      <AnimatePresence>
        {showWarning && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-card border-2 border-destructive p-8 rounded-3xl shadow-2xl max-w-md w-full text-center"
            >
              <div className="w-16 h-16 bg-destructive/10 text-destructive rounded-full flex items-center justify-center mx-auto mb-6">
                <AlertTriangle size={32} />
              </div>
              <h2 className="text-2xl font-bold mb-2">Warning!</h2>
              <p className="text-muted-foreground mb-6">
                You have switched tabs {tabSwitchCount} time(s). 
                Leaving the quiz page is not allowed. 
                One more switch and your quiz will be <strong>automatically submitted</strong>.
              </p>
              <button
                onClick={() => setShowWarning(false)}
                className="w-full py-3 bg-primary text-primary-foreground rounded-xl font-bold hover:opacity-90 transition-all"
              >
                I Understand
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
