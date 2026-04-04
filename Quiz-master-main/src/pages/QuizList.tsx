import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Filter, Play, Clock, Star, TrendingUp, BarChart, ChevronDown } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Link, useSearchParams } from 'react-router-dom';
import { cn } from '../lib/utils';

export function QuizList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryFilter = searchParams.get('category');
  
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<string>('newest');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    fetchQuizzes();
  }, [categoryFilter, sortBy]);

  const fetchQuizzes = async () => {
    setLoading(true);
    let query = supabase.from('quizzes').select('*, questions(count)');
    
    if (categoryFilter) {
      query = query.eq('category', categoryFilter);
    }

    if (sortBy === 'popular') {
      query = query.order('attempts_count', { ascending: false });
    } else if (sortBy === 'duration-asc') {
      query = query.order('duration', { ascending: true });
    } else if (sortBy === 'duration-desc') {
      query = query.order('duration', { ascending: false });
    } else {
      query = query.order('title', { ascending: true });
    }

    const { data, error } = await query;
    if (error) {
      console.error("Error fetching:", error);
    } else if (data) {
      console.log("DATA:", data);
      const mappedData = data.map(q => ({
        ...q,
        total_questions: q.questions?.[0]?.count || 0
      }));
      setQuizzes(mappedData);
    }
    setLoading(false);
  };

  const filteredQuizzes = quizzes.filter(q => {
    const matchesSearch = q.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         q.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDifficulty = difficultyFilter === 'All' || q.difficulty === difficultyFilter;
    return matchesSearch && matchesDifficulty;
  });

  const difficultyColors: Record<string, string> = {
    'Easy': 'bg-green-500/10 text-green-500 border-green-500/20',
    'Medium': 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20',
    'Hard': 'bg-red-500/10 text-red-500 border-red-500/20',
  };

  return (
    <div className="pb-24 pt-4 md:pt-20 px-4 max-w-7xl mx-auto">
      <header className="mb-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold tracking-tight">Explore Quizzes</h1>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-xl border border-border font-medium transition-all",
              showFilters ? "bg-primary text-primary-foreground border-primary" : "bg-card hover:bg-accent"
            )}
          >
            <Filter size={18} />
            <span>Filters</span>
            <ChevronDown size={16} className={cn("transition-transform", showFilters && "rotate-180")} />
          </button>
        </div>

        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
            <input
              type="text"
              placeholder="Search by title or category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-card border border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/50 shadow-sm transition-all"
            />
          </div>
        </div>

        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 block">Difficulty</label>
                  <div className="flex flex-wrap gap-2">
                    {['All', 'Easy', 'Medium', 'Hard'].map((diff) => (
                      <button
                        key={diff}
                        onClick={() => setDifficultyFilter(diff)}
                        className={cn(
                          "px-4 py-2 rounded-xl text-sm font-medium border transition-all",
                          difficultyFilter === diff 
                            ? "bg-primary text-primary-foreground border-primary shadow-md" 
                            : "bg-card border-border hover:border-primary/50"
                        )}
                      >
                        {diff}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 block">Sort By</label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: 'newest', label: 'Newest', icon: Clock },
                      { id: 'popular', label: 'Popular', icon: TrendingUp },
                      { id: 'duration-asc', label: 'Shortest', icon: Clock },
                      { id: 'duration-desc', label: 'Longest', icon: Clock },
                    ].map((sort) => (
                      <button
                        key={sort.id}
                        onClick={() => setSortBy(sort.id)}
                        className={cn(
                          "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition-all",
                          sortBy === sort.id 
                            ? "bg-primary text-primary-foreground border-primary shadow-md" 
                            : "bg-card border-border hover:border-primary/50"
                        )}
                      >
                        <sort.icon size={14} />
                        {sort.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="h-64 bg-accent animate-pulse rounded-3xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredQuizzes.map((quiz, index) => (
            <motion.div
              key={quiz.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.05 }}
              className="group bg-card border border-border rounded-3xl overflow-hidden hover:shadow-2xl transition-all hover:-translate-y-1"
            >
              <div className="p-8">
                <div className="flex items-center justify-between mb-6">
                  <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
                    {quiz.category}
                  </span>
                  <div className={cn(
                    "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border",
                    difficultyColors[quiz.difficulty || 'Medium']
                  )}>
                    {quiz.difficulty || 'Medium'}
                  </div>
                </div>
                
                <h3 className="text-2xl font-bold mb-4 group-hover:text-primary transition-colors">{quiz.title}</h3>
                
                <div className="grid grid-cols-2 gap-4 mb-8">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <div className="p-2 rounded-lg bg-accent">
                      <BarChart size={16} className="text-primary" />
                    </div>
                    <span>{quiz.total_questions} Questions</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <div className="p-2 rounded-lg bg-accent">
                      <Clock size={16} className="text-primary" />
                    </div>
                    <span>{quiz.duration} Mins</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-6 border-t border-border/50">
                  <div className="flex items-center gap-1 text-xs font-bold text-muted-foreground">
                    <TrendingUp size={14} className="text-green-500" />
                    <span>{quiz.attempts_count || 0} attempts</span>
                  </div>
                  <Link
                    to={`/quiz/${quiz.id}`}
                    className="flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-2xl font-bold hover:opacity-90 transition-all shadow-lg shadow-primary/20"
                  >
                    <Play size={18} fill="currentColor" />
                    Start
                  </Link>
                </div>
              </div>
            </motion.div>
          ))}
          {filteredQuizzes.length === 0 && (
            <div className="col-span-full py-20 text-center">
              <div className="w-20 h-20 bg-accent rounded-full flex items-center justify-center mx-auto mb-4">
                <Search size={40} className="text-muted-foreground" />
              </div>
              <h3 className="text-xl font-bold mb-2">No quizzes found</h3>
              <p className="text-muted-foreground">Try adjusting your filters or search query.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
