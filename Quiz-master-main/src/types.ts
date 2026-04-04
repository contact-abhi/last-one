export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role?: 'user' | 'admin';
  badges?: string[];
}

export interface Quiz {
  id: string;
  title: string;
  category: string;
  duration: number; // in minutes
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  attempts_count?: number;
}

export interface Question {
  id: string;
  quiz_id: string;
  question: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_answer: string; // 'a', 'b', 'c', or 'd'
}

export interface Attempt {
  id: string;
  user_id: string;
  quiz_id: string;
  score: number;
  total_questions: number;
  correct_answers: number;
  wrong_answers: number;
  time_taken: number; // in seconds
  completed_at: string;
}

export interface Answer {
  id: string;
  attempt_id: string;
  question_id: string;
  selected_option: string;
}
