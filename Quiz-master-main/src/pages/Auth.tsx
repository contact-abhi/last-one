import React, { useState } from 'react';
import { motion } from 'motion/react';
import { supabase } from '../lib/supabase';
import { Mail, Lock, User, ArrowRight } from 'lucide-react';

export function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signupSuccess, setSignupSuccess] = useState(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return; // prevent spam
    
    // Client-side validation
    if (!isLogin && password.length < 6) {
      const msg = "Password should be at least 6 characters.";
      setError(msg);
      alert(msg);
      return;
    }

    setLoading(true);
    setError(null);

    if (isLogin) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        console.error("Login error:", error.message);
        setLoading(false);
        
        // Robust check for email confirmation error
        if (error.message.toLowerCase().includes("email not confirmed")) {
          setSignupSuccess(true);
          setError(null);
          return;
        }

        if (error.message.toLowerCase().includes("email logins are disabled")) {
          const msg = "Email logins are currently disabled in Supabase. Please enable the Email provider in your Supabase Dashboard (Authentication -> Providers).";
          setError(msg);
          alert(msg);
          return;
        }
        
        let displayError = error.message;
        if (error.message === "Invalid login credentials") {
          displayError = "Invalid email or password. Please try again.";
        }
        setError(displayError);
        alert(displayError);
      } else {
        console.log("Logged in:", data);
      }
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin,
        },
      });

      if (error) {
        alert(error.message);
      } else {
        alert("Account created successfully!");
        if (data.session) {
          // If confirmation is disabled, Supabase returns a session immediately
          console.log("Logged in automatically after signup");
        } else {
          // If confirmation is still enabled, show the success view
          setSignupSuccess(true);
        }
      }
    }

    setLoading(false);
  };

  const resendEmail = async () => {
    if (loading) return;
    if (!email) {
      alert("Please enter your email address first.");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: email,
    });

    if (error) {
      alert(error.message);
    } else {
      alert("Confirmation email sent again!");
    }
    setLoading(false);
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-card border border-border p-8 rounded-3xl shadow-xl"
      >
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">
            {signupSuccess ? 'Check Your Email' : isLogin ? 'Welcome Back' : 'Create Account'}
          </h1>
          <p className="text-muted-foreground">
            {signupSuccess 
              ? 'We sent a confirmation link to your inbox' 
              : isLogin ? 'Sign in to track your progress' : 'Join us and start learning'}
          </p>
        </div>

        {signupSuccess ? (
          <div className="space-y-6">
            <div className="bg-primary/5 border border-primary/10 p-6 rounded-2xl text-center">
              <p className="text-foreground font-medium mb-2">
                {isLogin ? 'Email Not Confirmed' : 'Signup successful!'}
              </p>
              <p className="text-sm text-muted-foreground">
                {isLogin 
                  ? 'Please check your email and click the confirmation link to sign in.' 
                  : 'After signup, check your email and click the confirmation link.'}
              </p>
            </div>
            <div className="space-y-4">
              <button
                onClick={resendEmail}
                disabled={loading}
                className="w-full py-3 bg-accent text-accent-foreground rounded-xl font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {loading ? 'Please wait...' : 'Resend Confirmation Email'}
              </button>
              <button
                onClick={() => {
                  setSignupSuccess(false);
                  setIsLogin(true);
                }}
                className="w-full text-sm text-primary font-medium hover:underline"
              >
                Back to Sign In
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleAuth} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-accent/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50"
                placeholder="you@example.com"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-accent/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50"
                placeholder="••••••••"
              />
            </div>
          </div>

          {error && <p className="text-red-500 text-sm">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-primary text-primary-foreground rounded-xl font-bold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {loading ? 'Please wait...' : (isLogin ? 'Sign In' : 'Sign Up')}
            {!loading && <ArrowRight size={18} />}
          </button>

          {isLogin && (
            <button
              type="button"
              onClick={resendEmail}
              disabled={loading}
              className="w-full py-2 text-sm text-muted-foreground hover:text-primary transition-colors disabled:opacity-50"
            >
              Resend Confirmation Email
            </button>
          )}
        </form>
        )}

        {!signupSuccess && (
          <div className="mt-6 text-center">
            <button
              onClick={() => setIsLogin(!isLogin)}
              className="text-sm text-primary font-medium hover:underline"
            >
              {isLogin ? "Don't have an account? Sign Up" : "Already have an account? Sign In"}
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}
