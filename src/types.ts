export interface Question {
  id: string;
  type: "multiple_choice" | "fill_blank" | "true_false" | "word_order";
  prompt: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
}

export interface Lesson {
  id: string;
  title: string;
  description: string;
  questions: Question[];
}

export interface Topic {
  id: string;
  title: string;
  description: string;
  icon: string;
  lessons: Lesson[];
}

export interface UserStats {
  xp: number;
  hearts: number;
  streak: number;
  lastActive: string | null; // ISO Date String
  level: number;
  streakShields: number; // For keeping streaks alive
  league: string; // "Bronce" | "Plata" | "Oro" | "Rubí"
  unlockedAccessories: string[]; // shop item IDs bought
  equippedAccessory: string | null; // e.g. "glasses", "tie", "hat"
}

export interface LeaderboardUser {
  id: string;
  name: string;
  xp: number;
  avatarSeed: string;
  accessory: string | null;
  isCurrentUser?: boolean;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  xpRequired?: number;
  lessonsRequired?: number;
  uploadsRequired?: number;
  completed: boolean;
  xpReward?: number;
  claimed?: boolean;
}
