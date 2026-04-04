import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Code2, Database, Globe, Brain, ChevronRight, BookOpen, Star, TrendingUp, Users, Award, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { cn } from '../lib/utils';

const iconMap: Record<string, any> = {
  'DSA': Code2,
  'Databases': Database,
  'Web Dev': Globe,
  'Logic': Brain,
};

export function Home() {
  const [categories, setCategories] = useState<string[]>([]);
  const [featuredQuizzes, setFeaturedQuizzes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const [catRes, quizRes] = await Promise.all([
      supabase.from('quizzes').select('category'),
      supabase.from('quizzes').select('*, questions(count)').order('attempts_count', { ascending: false }).order('title', { ascending: true }).limit(3)
    ]);
    
    if (catRes.error) console.error("Error fetching:", catRes.error);
    if (quizRes.error) console.error("Error fetching:", quizRes.error);

    if (catRes.data) {
      console.log("DATA:", catRes.data);
      const uniqueCategories = Array.from(new Set(catRes.data.map(q => q.category)));
      setCategories(uniqueCategories);
    }

    if (quizRes.data) {
      console.log("DATA:", quizRes.data);
      setFeaturedQuizzes(quizRes.data.map(q => ({
        ...q,
        total_questions: q.questions?.[0]?.count || 0
      })));
    }
    setLoading(false);
  };

  return (
    <div className="pb-24 pt-4 md:pt-20 px-4 max-w-7xl mx-auto">
      {/* Hero Section */}
      <section className="relative py-20 overflow-hidden rounded-[3rem] bg-primary/5 border border-primary/10 mb-16">
        <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        
        <div className="relative z-10 text-center px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-widest mb-6"
          >
            <Star size={14} fill="currentColor" />
            <span>The Ultimate Quiz Platform</span>
          </motion.div>
          
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-5xl md:text-7xl font-bold mb-6 tracking-tight"
          >
            Master Your <span className="text-primary">Skills</span> <br />
            Through Challenges
          </motion.h1>
          
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-muted-foreground text-lg md:text-xl max-w-2xl mx-auto mb-10"
          >
            Join a community of learners and challenge yourself with curated quizzes across various tech domains. 
            Track your progress and earn exclusive badges.
          </motion.p>
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="flex flex-wrap justify-center gap-4"
          >
            <Link
              to="/quizzes"
              className="px-8 py-4 rounded-2xl bg-primary text-primary-foreground font-bold shadow-lg shadow-primary/20 hover:opacity-90 transition-all hover:scale-105"
            >
              Start Learning
            </Link>
            <Link
              to="/dashboard"
              className="px-8 py-4 rounded-2xl bg-card border border-border font-bold hover:bg-accent transition-all hover:scale-105"
            >
              View Dashboard
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Stats Section */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-20 px-6">
        <div className="text-center">
          <div className="text-3xl font-bold mb-1">10k+</div>
          <div className="text-xs text-muted-foreground uppercase font-bold tracking-widest">Active Users</div>
        </div>
        <div className="text-center">
          <div className="text-3xl font-bold mb-1">500+</div>
          <div className="text-xs text-muted-foreground uppercase font-bold tracking-widest">Quizzes</div>
        </div>
        <div className="text-center">
          <div className="text-3xl font-bold mb-1">50+</div>
          <div className="text-xs text-muted-foreground uppercase font-bold tracking-widest">Categories</div>
        </div>
        <div className="text-center">
          <div className="text-3xl font-bold mb-1">1M+</div>
          <div className="text-xs text-muted-foreground uppercase font-bold tracking-widest">Attempts</div>
        </div>
      </div>

      {/* Categories Section */}
      <section className="mb-20">
        <div className="flex items-center justify-between mb-10">
          <div>
            <h2 className="text-3xl font-bold tracking-tight mb-2">Browse Categories</h2>
            <p className="text-muted-foreground">Find the perfect topic to test your expertise.</p>
          </div>
          <Link to="/quizzes" className="hidden md:flex items-center gap-2 text-primary font-bold hover:underline">
            View All <ChevronRight size={20} />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {loading ? (
            [1, 2, 3, 4].map(i => (
              <div key={i} className="h-32 bg-accent animate-pulse rounded-3xl" />
            ))
          ) : (
            categories.map((cat, index) => {
              const Icon = iconMap[cat] || BookOpen;
              return (
                <motion.div
                  key={cat}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Link
                    to={`/quizzes?category=${cat}`}
                    className="group block p-6 rounded-3xl bg-card border border-border hover:border-primary transition-all hover:shadow-xl hover:-translate-y-1"
                  >
                    <div className="flex flex-col gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-all">
                        <Icon size={24} />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold group-hover:text-primary transition-colors">
                          {cat}
                        </h3>
                        <p className="text-muted-foreground text-sm">
                          Explore challenges
                        </p>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })
          )}
        </div>
      </section>

      {/* Featured Quizzes */}
      <section className="mb-20">
        <div className="flex items-center justify-between mb-10">
          <div>
            <h2 className="text-3xl font-bold tracking-tight mb-2">Popular Quizzes</h2>
            <p className="text-muted-foreground">The most attempted challenges this week.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {featuredQuizzes.map((quiz, index) => (
            <motion.div
              key={quiz.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.4 + index * 0.1 }}
              className="group bg-card border border-border rounded-[2.5rem] p-8 hover:shadow-2xl transition-all hover:-translate-y-2"
            >
              <div className="flex items-center justify-between mb-6">
                <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
                  {quiz.category}
                </span>
                <div className="flex items-center gap-1 text-xs font-bold text-green-500">
                  <TrendingUp size={14} />
                  <span>Popular</span>
                </div>
              </div>
              <h3 className="text-2xl font-bold mb-4 group-hover:text-primary transition-colors">{quiz.title}</h3>
              <div className="flex items-center gap-4 text-sm text-muted-foreground mb-8">
                <div className="flex items-center gap-1">
                  <BookOpen size={16} />
                  <span>{quiz.total_questions} Qs</span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock size={16} />
                  <span>{quiz.duration}m</span>
                </div>
              </div>
              <Link
                to={`/quiz/${quiz.id}`}
                className="flex items-center justify-center w-full py-4 bg-primary text-primary-foreground rounded-2xl font-bold shadow-lg shadow-primary/20 hover:opacity-90 transition-all"
              >
                Start Challenge
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <motion.div
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        className="p-12 rounded-[3rem] bg-foreground text-background text-center relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.2),transparent)]" />
        <div className="relative z-10">
          <Award size={64} className="mx-auto mb-6 text-primary" />
          <h2 className="text-4xl font-bold mb-4">Ready to Prove Your Expertise?</h2>
          <p className="text-muted-foreground text-lg mb-10 max-w-xl mx-auto">Join thousands of others and start climbing the leaderboard today.</p>
          <Link
            to="/quizzes"
            className="inline-flex items-center justify-center px-10 py-4 rounded-2xl bg-primary text-primary-foreground font-bold hover:opacity-90 transition-all hover:scale-105 shadow-xl shadow-primary/20"
          >
            Get Started Now
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
