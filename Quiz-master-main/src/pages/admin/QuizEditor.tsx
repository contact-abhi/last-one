import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Trash2, Save, ArrowLeft, BookOpen, Clock, BarChart, CheckCircle2, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { cn } from '../../lib/utils';
import { Quiz, Question } from '../../types';

export function QuizEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = !id || id === 'new';

  const [quiz, setQuiz] = useState<Partial<Quiz>>({
    title: '',
    category: '',
    duration: 10,
    difficulty: 'Medium',
  });
  const [questions, setQuestions] = useState<Partial<Question>[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isNew) {
      fetchQuizData();
    } else {
      setLoading(false);
    }
  }, [id]);

  const fetchQuizData = async () => {
    setLoading(true);
    const [quizRes, questionsRes] = await Promise.all([
      supabase.from('quizzes').select('*').eq('id', id).single(),
      supabase.from('questions').select('*').eq('quiz_id', id),
    ]);

    if (quizRes.error) console.error("Error fetching:", quizRes.error);
    if (questionsRes.error) console.error("Error fetching:", questionsRes.error);

    if (quizRes.data) {
      console.log("DATA:", quizRes.data);
      setQuiz(quizRes.data);
    }
    if (questionsRes.data) {
      console.log("DATA:", questionsRes.data);
      setQuestions(questionsRes.data);
    }
    setLoading(false);
  };

  const addQuestion = () => {
    setQuestions([...questions, {
      question: '',
      option_a: '',
      option_b: '',
      option_c: '',
      option_d: '',
      correct_answer: 'a',
    }]);
  };

  const removeQuestion = (index: number) => {
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const updateQuestion = (index: number, field: keyof Question, value: string) => {
    const newQuestions = [...questions];
    newQuestions[index] = { ...newQuestions[index], [field]: value };
    setQuestions(newQuestions);
  };

  const handleSave = async () => {
    if (!quiz.title || !quiz.category) {
      setError('Quiz title and category are required.');
      return;
    }

    if (questions.length === 0) {
      setError('At least one question is required.');
      return;
    }

    for (const q of questions) {
      if (!q.question || !q.option_a || !q.option_b || !q.option_c || !q.option_d) {
        setError('All question fields and options are required.');
        return;
      }
    }

    setSaving(true);
    setError(null);

    try {
      let quizId = id;
      const { id: _, created_at: __, ...quizData } = quiz as any;

      if (isNew) {
        const { data, error: quizError } = await supabase.from('quizzes').insert(quizData).select().single();
        if (quizError) throw quizError;
        quizId = data.id;
      } else {
        const { error: quizError } = await supabase.from('quizzes').update(quizData).eq('id', id);
        if (quizError) throw quizError;
      }

      // Handle questions: delete all and re-insert for simplicity in this version
      // In a real app, we'd want to update existing ones to preserve IDs
      if (!isNew) {
        await supabase.from('questions').delete().eq('quiz_id', quizId);
      }

      const questionsToInsert = questions.map(q => {
        const { id, created_at, ...rest } = q as any;
        return {
          ...rest,
          quiz_id: quizId,
        };
      });

      const { error: questionsError } = await supabase.from('questions').insert(questionsToInsert);
      if (questionsError) throw questionsError;

      navigate('/admin');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center min-h-screen">Loading...</div>;

  return (
    <div className="pb-24 pt-4 md:pt-20 px-4 max-w-5xl mx-auto">
      <header className="mb-10 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/admin')}
            className="p-2 rounded-xl bg-accent hover:bg-accent/80 transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{isNew ? 'Create New Quiz' : 'Edit Quiz'}</h1>
            <p className="text-muted-foreground">{isNew ? 'Define your quiz and add questions.' : 'Update quiz details and questions.'}</p>
          </div>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-8 py-3 bg-primary text-primary-foreground rounded-2xl font-bold shadow-lg shadow-primary/20 hover:opacity-90 transition-all disabled:opacity-50"
        >
          {saving ? 'Saving...' : <><Save size={20} /> Save Quiz</>}
        </button>
      </header>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 flex items-center gap-3"
        >
          <AlertCircle size={20} />
          <span className="font-medium">{error}</span>
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
        <div className="lg:col-span-2 space-y-8">
          <section className="bg-card border border-border p-8 rounded-3xl shadow-sm">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
              <BookOpen className="text-primary" /> Quiz Details
            </h2>
            <div className="space-y-6">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 block">Quiz Title</label>
                <input
                  type="text"
                  value={quiz.title}
                  onChange={(e) => setQuiz({ ...quiz, title: e.target.value })}
                  placeholder="e.g., Advanced React Hooks"
                  className="w-full px-4 py-3 bg-accent/30 border border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 block">Category</label>
                  <input
                    type="text"
                    value={quiz.category}
                    onChange={(e) => setQuiz({ ...quiz, category: e.target.value })}
                    placeholder="e.g., Web Dev"
                    className="w-full px-4 py-3 bg-accent/30 border border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 block">Duration (mins)</label>
                  <input
                    type="number"
                    value={quiz.duration}
                    onChange={(e) => setQuiz({ ...quiz, duration: parseInt(e.target.value) || 0 })}
                    className="w-full px-4 py-3 bg-accent/30 border border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 block">Difficulty</label>
                <div className="flex gap-2">
                  {['Easy', 'Medium', 'Hard'].map((diff) => (
                    <button
                      key={diff}
                      onClick={() => setQuiz({ ...quiz, difficulty: diff as any })}
                      className={cn(
                        "flex-1 py-3 rounded-2xl text-sm font-bold border transition-all",
                        quiz.difficulty === diff 
                          ? "bg-primary text-primary-foreground border-primary shadow-md" 
                          : "bg-accent/30 border-border hover:border-primary/50"
                      )}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <BarChart className="text-primary" /> Questions ({questions.length})
              </h2>
              <button
                onClick={addQuestion}
                className="flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary rounded-xl font-bold hover:bg-primary/20 transition-all"
              >
                <Plus size={18} /> Add Question
              </button>
            </div>

            <div className="space-y-8">
              {questions.map((q, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-card border border-border p-8 rounded-3xl shadow-sm relative group"
                >
                  <button
                    onClick={() => removeQuestion(index)}
                    className="absolute top-6 right-6 p-2 rounded-lg hover:bg-red-500/10 text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 size={18} />
                  </button>
                  
                  <div className="mb-6">
                    <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 block">Question {index + 1}</label>
                    <textarea
                      value={q.question}
                      onChange={(e) => updateQuestion(index, 'question', e.target.value)}
                      placeholder="Enter the question text..."
                      className="w-full px-4 py-3 bg-accent/30 border border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/50 min-h-[100px]"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {(['a', 'b', 'c', 'd'] as const).map((opt) => (
                      <div key={opt}>
                        <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 block flex items-center justify-between">
                          Option {opt.toUpperCase()}
                          <button
                            onClick={() => updateQuestion(index, 'correct_answer', opt)}
                            className={cn(
                              "flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest transition-colors",
                              q.correct_answer === opt ? "text-green-500" : "text-muted-foreground hover:text-primary"
                            )}
                          >
                            {q.correct_answer === opt ? <><CheckCircle2 size={12} /> Correct</> : 'Set as Correct'}
                          </button>
                        </label>
                        <input
                          type="text"
                          value={q[`option_${opt}` as keyof Question] as string}
                          onChange={(e) => updateQuestion(index, `option_${opt}` as keyof Question, e.target.value)}
                          placeholder={`Option ${opt.toUpperCase()} text...`}
                          className={cn(
                            "w-full px-4 py-3 bg-accent/30 border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all",
                            q.correct_answer === opt ? "border-green-500/50 ring-1 ring-green-500/20" : "border-border"
                          )}
                        />
                      </div>
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          </section>
        </div>

        <div className="lg:col-span-1">
          <section className="sticky top-24 space-y-6">
            <div className="bg-card border border-border p-6 rounded-3xl shadow-sm">
              <h3 className="text-lg font-bold mb-4">Quiz Summary</h3>
              <div className="space-y-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Title</span>
                  <span className="font-medium">{quiz.title || 'Untitled'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Questions</span>
                  <span className="font-medium">{questions.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Duration</span>
                  <span className="font-medium">{quiz.duration} mins</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Difficulty</span>
                  <span className="font-medium">{quiz.difficulty}</span>
                </div>
              </div>
              <div className="mt-8 pt-6 border-t border-border">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="w-full py-4 bg-primary text-primary-foreground rounded-2xl font-bold shadow-lg shadow-primary/20 hover:opacity-90 transition-all disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Publish Quiz'}
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
