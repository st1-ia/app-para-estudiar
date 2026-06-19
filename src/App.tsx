import React, { useState, useEffect } from "react";
import { BookOpen, Sparkles, Flame, Heart, Trophy, Award, ShoppingBag, Plus, ArrowLeft, Volume2, VolumeX, RefreshCw, Star, GraduationCap } from "lucide-react";
import { Topic, UserStats, Achievement, Lesson } from "./types";
import { PRESET_TOPICS } from "./utils/presets";
import { playSound, toggleAudio } from "./utils/audio";
import mascotLogo from "./assets/images/fed_normal_dog_1781564935034.jpg";

// Sub-components import
import HomeDashboard from "./components/HomeDashboard";
import LessonPlay from "./components/LessonPlay";
import Shop from "./components/Shop";
import CreateTopic from "./components/CreateTopic";

const INITIAL_STATS: UserStats = {
  xp: 0,
  hearts: 5,
  streak: 1, // Start with 1 day of streak today
  lastActive: new Date().toISOString(),
  level: 1,
  streakShields: 0,
  league: "Bronce",
  unlockedAccessories: [],
  equippedAccessory: null
};

export default function App() {
  const [userStats, setUserStats] = useState<UserStats>(INITIAL_STATS);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [activeLesson, setActiveLesson] = useState<{ lesson: Lesson; topicId: string } | null>(null);
  const [activeView, setActiveView] = useState<"dashboard" | "shop" | "create">("dashboard");
  const [muted, setMuted] = useState(false);
  const [levelUpMessage, setLevelUpMessage] = useState<string | null>(null);

  // Load state from localStorage on mount
  useEffect(() => {
    // 1. Load User Stats
    const savedStats = localStorage.getItem("fed_user_stats");
    let stats = INITIAL_STATS;
    if (savedStats) {
      try {
        stats = JSON.parse(savedStats);
      } catch (e) {
        console.error("Error reading statistics:", e);
      }
    }

    // Daily streak logic calculations
    if (stats.lastActive) {
      const lastActiveDate = new Date(stats.lastActive);
      const todayDate = new Date();
      
      // Calculate differences in days
      lastActiveDate.setHours(0, 0, 0, 0);
      todayDate.setHours(0, 0, 0, 0);
      const diffTime = Math.abs(todayDate.getTime() - lastActiveDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        // Active yesterday, streak kept!
        stats.lastActive = new Date().toISOString();
      } else if (diffDays > 1) {
        // Streak lost unless they have a Shield!
        if (stats.streakShields > 0) {
          stats.streakShields -= 1;
          alert("¡Tu Escudo de Racha te salvó de perder tu racha de estudio! 🛡️🐾");
        } else {
          stats.streak = 1; // resets back to 1
        }
        stats.lastActive = new Date().toISOString();
      }
    } else {
      stats.lastActive = new Date().toISOString();
    }
    
    setUserStats(stats);

    // One-time clean-up of previously created test topics from earlier session
    if (!localStorage.getItem("fed_clean_v1")) {
      localStorage.removeItem("fed_user_topics");
      localStorage.setItem("fed_clean_v1", "true");
    }

    // 2. Load custom topics combined with presets
    const savedTopicsStr = localStorage.getItem("fed_user_topics");
    let userTopics: Topic[] = [];
    if (savedTopicsStr) {
      try {
        const parsed = JSON.parse(savedTopicsStr);
        if (Array.isArray(parsed)) {
          userTopics = parsed.map((topic: Topic, tIdx: number) => {
            const topicId = topic.id || `topic_stored_${tIdx}`;
            return {
              ...topic,
              id: topicId,
              lessons: (topic.lessons || []).map((lesson: Lesson, lIdx: number) => {
                const lessonId = lesson.id || `lesson_${topicId}_${lIdx}`;
                return {
                  ...lesson,
                  id: lessonId,
                  questions: (lesson.questions || []).map((q, qIdx) => ({
                    ...q,
                    id: q.id || `q_${lessonId}_${qIdx}`
                  }))
                };
              })
            };
          });
        }
      } catch (e) {
        console.error("Error reading topics:", e);
      }
    }
    // Combine presets with user uploaded ones
    const deletedList: string[] = JSON.parse(localStorage.getItem("fed_deleted_topics") || "[]");
    const mergedTopics = [...PRESET_TOPICS, ...userTopics].filter(t => !deletedList.includes(t.id));
    setTopics(mergedTopics);
  }, []);

  // Update specific stats and persist
  const updateStats = (newStats: UserStats) => {
    setUserStats(newStats);
    localStorage.setItem("fed_user_stats", JSON.stringify(newStats));
  };

  // Sound muter controller
  const handleToggleMute = () => {
    const isMuted = !muted;
    setMuted(isMuted);
    toggleAudio(!isMuted);
    playSound("click");
  };

  // Clean wipe data helper
  const handleClearData = () => {
    if (window.confirm("¿Seguro que deseas reiniciar todo tu progreso escolar, racha, accesorios comprados y temas creados? Esta acción no se puede deshacer.")) {
      localStorage.removeItem("fed_user_stats");
      localStorage.removeItem("fed_user_topics");
      localStorage.removeItem("fed_completed_lessons");
      localStorage.removeItem("fed_deleted_topics");
      setUserStats(INITIAL_STATS);
      setTopics(PRESET_TOPICS);
      setSelectedTopicId(null);
      setActiveView("dashboard");
      playSound("incorrect");
    }
  };

  // Lesson finished successfully
  const handleLessonSuccess = (gainedXp: number, livesRemaining: number) => {
    if (!activeLesson) return;

    const completedLessonId = activeLesson.lesson.id;

    // Save completed lesson ID to tracking list in storage
    const completedList: string[] = JSON.parse(localStorage.getItem("fed_completed_lessons") || "[]");
    if (!completedList.includes(completedLessonId)) {
      completedList.push(completedLessonId);
      localStorage.setItem("fed_completed_lessons", JSON.stringify(completedList));
    }

    // Calculate XP, Level and leagues
    const updated = { ...userStats };
    updated.xp += gainedXp;
    updated.hearts = livesRemaining;
    updated.lastActive = new Date().toISOString();

    // Increment active streak if they didn't study today yet
    // simple tracker: compare dates
    const today = new Date().toDateString();
    const lastActiveString = userStats.lastActive ? new Date(userStats.lastActive).toDateString() : "";
    if (today !== lastActiveString) {
      updated.streak += 1;
    }

    // Level calculation (increases every 200 XP)
    const newLevel = Math.floor(updated.xp / 200) + 1;
    if (newLevel > updated.level) {
      updated.level = newLevel;
      setLevelUpMessage(`¡Guau! ¡Subiste de Nivel a: LV ${newLevel}! 🐾🎓 Fedstudy está saltando de alegría.`);
      playSound("victory");
    }

    // Division sorting based on XP
    if (updated.xp > 600) {
      updated.league = "Rubí";
    } else if (updated.xp > 350) {
      updated.league = "Oro";
    } else if (updated.xp > 150) {
      updated.league = "Plata";
    }

    updateStats(updated);
    setSelectedTopicId(activeLesson.topicId);
    setActiveLesson(null);
    setActiveView("dashboard");
  };

  // Custom Topic creation handler
  const handleCustomTopicCreated = (newTopic: Topic) => {
    // Sanitize first to be extra safe
    const sanitizedTopic: Topic = { ...newTopic };
    if (!sanitizedTopic.id) {
      sanitizedTopic.id = `topic_${Date.now()}`;
    }
    if (sanitizedTopic.lessons) {
      sanitizedTopic.lessons = sanitizedTopic.lessons.map((lesson, lIdx) => {
        const lessonId = lesson.id || `lesson_${sanitizedTopic.id}_${lIdx}`;
        return {
          ...lesson,
          id: lessonId,
          questions: lesson.questions ? lesson.questions.map((q, qIdx) => ({
            ...q,
            id: q.id || `q_${lessonId}_${qIdx}`
          })) : []
        };
      });
    }

    // Save to custom topics array in localStorage
    const savedTopicsStr = localStorage.getItem("fed_user_topics");
    let userTopics: Topic[] = [];
    if (savedTopicsStr) {
      try {
        const parsed = JSON.parse(savedTopicsStr);
        if (Array.isArray(parsed)) {
          userTopics = parsed;
        }
      } catch {}
    }

    userTopics.push(sanitizedTopic);
    localStorage.setItem("fed_user_topics", JSON.stringify(userTopics));
    
    // Update active topics pool
    const deletedList: string[] = JSON.parse(localStorage.getItem("fed_deleted_topics") || "[]");
    const mergedTopics = [...PRESET_TOPICS, ...userTopics].filter(t => !deletedList.includes(t.id));
    setTopics(mergedTopics);
    setSelectedTopicId(sanitizedTopic.id);
    setActiveView("dashboard");
    playSound("correct");
  };

  // Delete Custom Topic
  const handleDeleteTopic = (topicId: string) => {
    // Record deleted topic globally in localStorage
    const deletedList: string[] = JSON.parse(localStorage.getItem("fed_deleted_topics") || "[]");
    if (!deletedList.includes(topicId)) {
      deletedList.push(topicId);
      localStorage.setItem("fed_deleted_topics", JSON.stringify(deletedList));
    }

    // Still clean up from user topics if it was there
    const savedTopicsStr = localStorage.getItem("fed_user_topics");
    let userTopics: Topic[] = [];
    if (savedTopicsStr) {
      try {
        const parsed = JSON.parse(savedTopicsStr);
        if (Array.isArray(parsed)) {
          userTopics = parsed;
        }
      } catch {}
    }

    const filteredUserTopics = userTopics.filter((t) => t.id !== topicId);
    localStorage.setItem("fed_user_topics", JSON.stringify(filteredUserTopics));
    
    // Update active UI state
    setTopics(prev => prev.filter(t => t.id !== topicId));
    playSound("incorrect");
  };

  // Track achievements badges dynamically
  const getDynamicAchievements = (): Achievement[] => {
    const completedList: string[] = JSON.parse(localStorage.getItem("fed_completed_lessons") || "[]");
    const claimedList: string[] = JSON.parse(localStorage.getItem("fed_claimed_achievements") || "[]");

    return [
      {
        id: "ach_first",
        title: "¡Guau, Iniciado!",
        description: "Completa tu primera lección interactiva con Fedstudy.",
        icon: "🏆",
        completed: completedList.length >= 1,
        xpReward: 50,
        claimed: claimedList.includes("ach_first")
      },
      {
        id: "ach_accessory",
        title: "Perro Fashion 👔",
        description: "Compra y equipa tu primer accesorio festivo para tu mascota en la tienda.",
        icon: "👒",
        completed: userStats.unlockedAccessories.length >= 1,
        xpReward: 75,
        claimed: claimedList.includes("ach_accessory")
      },
      {
        id: "ach_streak",
        title: "Estudiante Imparable",
        description: "Mantén una racha de estudio activa por 2 días seguidos.",
        icon: "🔥",
        completed: userStats.streak >= 2,
        xpReward: 100,
        claimed: claimedList.includes("ach_streak")
      },
      {
        id: "ach_creator",
        title: "Erudito del PDF 📄",
        description: "Sube un PDF o escribe notas para que Fedstudy cree una unidad de estudio.",
        icon: "✨",
        completed: topics.some((t) => !["topic_js", "topic_space", "topic_english"].includes(t.id)),
        xpReward: 150,
        claimed: claimedList.includes("ach_creator")
      }
    ];
  };

  // Claim achievement reward
  const handleClaimAchievement = (achId: string) => {
    const claimedList: string[] = JSON.parse(localStorage.getItem("fed_claimed_achievements") || "[]");
    if (claimedList.includes(achId)) return;

    const achs = getDynamicAchievements();
    const targetAch = achs.find((a) => a.id === achId);
    if (targetAch && targetAch.completed && targetAch.xpReward) {
      claimedList.push(achId);
      localStorage.setItem("fed_claimed_achievements", JSON.stringify(claimedList));

      const updated = { ...userStats };
      updated.xp += targetAch.xpReward;
      
      // Level calculation
      const newLevel = Math.floor(updated.xp / 200) + 1;
      if (newLevel > updated.level) {
        updated.level = newLevel;
        setLevelUpMessage(`¡Guau! ¡Subiste de Nivel a: LV ${newLevel}! 🐾🎓 Fedstudy está saltando de alegría.`);
        playSound("victory");
      }

      updateStats(updated);
      playSound("correct");
    }
  };

  const achievements = getDynamicAchievements();

  return (
    <div className="min-h-screen bg-gray-50/50 text-gray-800 font-sans flex flex-col">
      {/* Primary Top Header Layout */}
      <header className="bg-white border-b border-gray-150- py-4 px-6 md:px-12 flex justify-between items-center sticky top-0 z-40 shadow-xs">
        <div className="flex items-center gap-2.5">
          <img src={mascotLogo} className="w-10 h-10 rounded-full object-cover border-2 border-green-500 select-none shadow-md" alt="Fedstudy" referrerPolicy="no-referrer" />
          <div>
            <h1 className="text-xl font-black text-gray-900 tracking-tight leading-none">Fedstudy</h1>
            <span className="text-[10px] text-green-600 font-black tracking-widest uppercase">Mascota Tutor</span>
          </div>
        </div>

        {/* Global Stats counters */}
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-4 text-sm font-bold text-gray-600 select-none">
            <div className="flex items-center gap-1.5" title="Racha activa">
              <span className="text-base text-orange-500">🔥</span>
              <span>{userStats.streak}</span>
            </div>
            <div className="flex items-center gap-1.5" title="XP acumulada">
              <span className="text-base text-yellow-500">⭐</span>
              <span>{userStats.xp} XP</span>
            </div>
          </div>

          <button
            onClick={handleToggleMute}
            className="p-2 border border-gray-150 rounded-xl hover:bg-gray-50 text-gray-500 transition"
            title={muted ? "Activar audio" : "Silenciar audio"}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Primary Navigation Tabs aligned horizontally - Duolingo style */}
      {activeLesson === null && (
        <nav className="bg-white border-b border-gray-100 flex justify-center py-1">
          <div className="flex max-w-sm w-full justify-around px-4">
            <button
               onClick={() => { playSound("click"); setActiveView("dashboard"); }}
              className={`flex-1 py-3 text-xs font-black text-center border-b-2 transition ${
                activeView === "dashboard" || activeView === "create"
                  ? "border-green-500 text-green-600 font-black"
                  : "border-transparent text-gray-400 hover:text-gray-600"
              }`}
            >
              <div className="flex flex-col items-center gap-0.5">
                <BookOpen className="w-4 h-4" />
                <span>APRENDER</span>
              </div>
            </button>
            <button
              onClick={() => { playSound("click"); setActiveView("shop"); }}
              className={`flex-1 py-3 text-xs font-black text-center border-b-2 transition ${
                activeView === "shop"
                  ? "border-green-500 text-green-600 font-black"
                  : "border-transparent text-gray-400 hover:text-gray-600"
              }`}
            >
              <div className="flex flex-col items-center gap-0.5">
                <ShoppingBag className="w-4 h-4" />
                <span>TIENDA</span>
              </div>
            </button>
          </div>
        </nav>
      )}

      {/* Main central content body router */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-8 relative">
        {activeLesson ? (
          <LessonPlay
            lesson={activeLesson.lesson}
            userStats={userStats}
            onComplete={handleLessonSuccess}
            onClose={() => setActiveLesson(null)}
          />
        ) : activeView === "create" ? (
          <CreateTopic
            onTopicCreated={handleCustomTopicCreated}
            onCancel={() => setActiveView("dashboard")}
          />
        ) : activeView === "shop" ? (
          <Shop userStats={userStats} onUpdateStats={updateStats} />
        ) : (
          <HomeDashboard
            topics={topics}
            userStats={userStats}
            achievements={achievements}
            selectedTopicId={selectedTopicId}
            onSelectTopic={setSelectedTopicId}
            onPlayLesson={(lesson, topicId) => { playSound("click"); setActiveLesson({ lesson, topicId }); }}
            onCreateTopicClick={() => { playSound("click"); setActiveView("create"); }}
            onClearData={handleClearData}
            onDeleteTopic={handleDeleteTopic}
            onClaimAchievement={handleClaimAchievement}
          />
        )}
      </main>

      {/* Level-Up Modal Overlay celebration popup */}
      {levelUpMessage && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl p-8 max-w-sm w-full text-center space-y-6 shadow-2xl relative overflow-hidden border border-gray-100">
            <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 to-indigo-500/10 opacity-50"></div>
            
            <div className="relative space-y-4">
              <span className="text-7xl block animate-bounce" role="img" aria-label="celebrate">🎉👑</span>
              <h4 className="text-3xl font-black text-gray-900 tracking-tight leading-none">¡LEVEL UP!</h4>
              <p className="text-gray-600 text-sm font-semibold leading-relaxed px-2">
                {levelUpMessage}
              </p>
              
              <button
                onClick={() => setLevelUpMessage(null)}
                className="w-full py-4 bg-green-500 hover:bg-green-600 text-white font-extrabold text-base rounded-2xl transition shadow-md border-b-4 border-green-700 active:translate-y-0.5"
              >
                ¡Ladrido de felicidad!
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
