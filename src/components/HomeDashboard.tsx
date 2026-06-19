import React, { useState } from "react";
import { BookOpen, Sparkles, Flame, Heart, Trophy, Award, Plus, ArrowLeft, Volume2, VolumeX, CheckCircle, Lock, Play, ChevronRight, GraduationCap } from "lucide-react";
import { Topic, UserStats, Achievement, Lesson } from "../types";
import Mascot from "./Mascot";

interface HomeDashboardProps {
  topics: Topic[];
  userStats: UserStats;
  achievements: Achievement[];
  selectedTopicId: string | null;
  onSelectTopic: (topicId: string | null) => void;
  onPlayLesson: (lesson: Lesson, topicId: string) => void;
  onCreateTopicClick: () => void;
  onClearData: () => void;
  onDeleteTopic: (topicId: string) => void;
  onClaimAchievement: (achId: string) => void;
}

export default function HomeDashboard({
  topics,
  userStats,
  achievements,
  selectedTopicId,
  onSelectTopic,
  onPlayLesson,
  onCreateTopicClick,
  onClearData,
  onDeleteTopic,
  onClaimAchievement
}: HomeDashboardProps) {
  const activeTopic = topics.find((t) => t.id === selectedTopicId) || topics[0];

  // Make sure we have a selected topic id if not present and there are topics
  React.useEffect(() => {
    if (!selectedTopicId && topics.length > 0) {
      onSelectTopic(topics[0].id);
    }
  }, [selectedTopicId, topics, onSelectTopic]);

  // Helper to retrieve the correct visual Lucide element based on static icon name
  const renderIcon = (iconName: string) => {
    switch (iconName) {
      case "SquareTerminal":
        return <BookOpen className="w-6 h-6 text-yellow-500" />;
      case "Rocket":
        return <Award className="w-6 h-6 text-sky-500" />;
      case "Languages":
        return <Sparkles className="w-6 h-6 text-green-500" />;
      default:
        return <GraduationCap className="w-6 h-6 text-purple-500" />;
    }
  };

  // Check if a specific lesson of a topic has been played
  // In our simplified persistence, we'll store completed lesson IDs as arrays in localStorage
  const getCompletedLessons = (): string[] => {
    try {
      return JSON.parse(localStorage.getItem("fed_completed_lessons") || "[]");
    } catch {
      return [];
    }
  };

  const completedLessonIds = getCompletedLessons();

  // Dialog bubble sentences from mascot based on performance
  const getCoachSpeech = () => {
    if (userStats.hearts <= 1) {
      return "¡Ten cuidado estudiante! Solo te queda 1 vida ❤️... ¡Ve a la tienda a comprar galletas y vidas con tu XP antes de jugar! 🐶🛒";
    }
    if (userStats.streak > 3) {
      return `¡Guau! ¡Racha de ${userStats.streak} días encendida! Eres imparable. ¡Fedstudy te felicita moviendo la colita! 🔥🐕`;
    }
    if (userStats.xp > 400) {
      return `¡Guau! Estás arrasando en la Liga ${userStats.league}. ¡Equipa tu corona en la Tienda y sé el rey! 👑✨`;
    }
    return "¡Hola! Sube un PDF escolar, fotos de libros o texto y crearé un curso Duolingo de inmediato. ¡Aprender es divertido! 🐾🎓";
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Left panel: Mascot & general stats info card (Bento grid style) */}
      <div className="lg:col-span-4 space-y-6">
        
        {/* Mascot & dialog Bubble */}
        <div className="bg-white rounded-3xl border-2 border-gray-100 p-6 shadow-sm flex flex-col items-center">
          <Mascot mood="happy" accessory={userStats.equippedAccessory} />
          
          <div className="relative mt-5 bg-green-50 border-2 border-green-150 text-green-900 rounded-2xl p-4 text-center max-w-sm text-sm">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-full w-0 h-0 border-x-8 border-x-transparent border-b-8 border-b-green-200"></div>
            <p className="font-semibold leading-relaxed">{getCoachSpeech()}</p>
          </div>

          <div className="w-full mt-6 grid grid-cols-2 gap-3 text-center">
            <div className="bg-orange-50 border border-orange-100 rounded-2xl p-3">
              <span className="text-xl block">🔥</span>
              <span className="text-sm font-black text-orange-700">{userStats.streak} días</span>
              <span className="text-[10px] text-gray-400 block font-bold uppercase mt-0.5">Racha</span>
            </div>
            <div className="bg-rose-50 border border-rose-100 rounded-2xl p-3">
              <span className="text-xl block">❤️</span>
              <span className="text-sm font-black text-rose-700">{userStats.hearts} / 5</span>
              <span className="text-[10px] text-gray-400 block font-bold uppercase mt-0.5">Vidas</span>
            </div>
          </div>
        </div>

        {/* Level summary Circular Card */}
        <div className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-3xl p-6 text-white shadow-md relative overflow-hidden">
          <div className="absolute -right-8 -bottom-8 text-white/10 text-9xl font-black select-none pointer-events-none">
            Lv{userStats.level}
          </div>
          <div className="relative z-10 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs uppercase font-extrabold tracking-widest text-emerald-100">Progreso Vital</span>
                <h4 className="text-2xl font-black tracking-tight mt-0.5">Nivel {userStats.level}</h4>
              </div>
              <span className="text-3xl">🎓</span>
            </div>
            
            {/* XP progress bar */}
            <div>
              <div className="flex justify-between text-xs font-bold text-emerald-100 mb-1">
                <span>Total: {userStats.xp} XP</span>
                <span>Siguiente: {userStats.level * 300} XP</span>
              </div>
              <div className="h-2 bg-emerald-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-white rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(100, (userStats.xp / (userStats.level * 300)) * 100)}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* Achievements checklist */}
        <div className="bg-white rounded-3xl border-2 border-gray-100 p-6 shadow-sm space-y-4">
          <h4 className="font-black text-gray-800 text-base flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-500 fill-amber-50" />
            Tus Logros de Estudio
          </h4>

          <div className="space-y-3">
            {achievements.map((ach) => (
              <div key={ach.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl border border-gray-100 bg-gray-50/40">
                <div className="flex items-center gap-3">
                  <div className="text-2xl shrink-0 select-none">{ach.completed ? "🏆" : "🔒"}</div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className={`text-xs font-black leading-tight ${ach.completed ? "text-gray-800" : "text-gray-400"}`}>{ach.title}</p>
                      <span className="text-[10px] font-extrabold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded-lg shrink-0">
                        +{ach.xpReward} XP
                      </span>
                    </div>
                    <p className="text-[10px] text-gray-400 mt-1 leading-relaxed">{ach.description}</p>
                  </div>
                </div>

                <div className="flex items-center justify-end shrink-0">
                  {ach.claimed ? (
                    <span className="bg-gray-100 text-gray-500 text-[9px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-xl">
                      Reclamado ✓
                    </span>
                  ) : ach.completed ? (
                    <button
                      onClick={() => onClaimAchievement(ach.id)}
                      className="px-3 py-1 bg-amber-500 hover:bg-amber-600 active:scale-95 text-white font-extrabold text-[10px] uppercase tracking-wider rounded-xl transition border-b-2 border-amber-700 shadow-xs cursor-pointer animate-pulse"
                    >
                      Reclamar XP
                    </button>
                  ) : (
                    <span className="bg-gray-50 border border-gray-100 text-gray-400 text-[9px] font-extrabold uppercase tracking-wider px-2 py-1 rounded-xl">
                      Pendiente
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Wipe data developer trigger */}
        <div className="pt-2 text-center">
          <button
            onClick={onClearData}
            className="text-xs text-gray-300 hover:text-red-400 hover:underline transition font-bold"
          >
            Reiniciar todo el progreso educativo
          </button>
        </div>
      </div>

      {/* Right panel: Active Course curriculum tree path */}
      <div className="lg:col-span-8 space-y-6">
        
        {/* Mode Select Tabs bar */}
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-black text-gray-800 flex items-center gap-1.5">
            <BookOpen className="w-6 h-6 text-green-500" />
            Tus Cursos de Estudio
          </h3>
          
          <button
            onClick={onCreateTopicClick}
            className="px-4 py-2.5 bg-green-500 hover:bg-green-600 border-b-2 border-green-700 text-white font-black text-xs rounded-2xl transition flex items-center gap-1.5 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Subir Material
          </button>
        </div>

        {/* Filter / Toggle row of currently available Topics */}
        <div className="flex flex-wrap gap-2 pb-2">
          {topics.map((top) => {
            const isSelected = top.id === selectedTopicId;
            const PRESET_IDS = ["topic_js", "topic_space", "topic_english"];
            const isPreset = PRESET_IDS.includes(top.id);
            return (
              <button
                key={top.id}
                onClick={() => onSelectTopic(top.id)}
                className={`px-4 py-2.5 rounded-2xl font-extrabold text-xs transition-all duration-150 relative ${
                  isSelected
                    ? "bg-green-500 text-white shadow-sm border-b-2 border-green-700"
                    : "bg-white hover:bg-gray-50 border-2 border-gray-150 text-gray-700"
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span>{top.title}</span>
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      // If current is selected, fall back to another existing course or null
                      if (isSelected) {
                        const remaining = topics.filter((t) => t.id !== top.id);
                        onSelectTopic(remaining[0]?.id || null);
                      }
                      onDeleteTopic(top.id);
                    }}
                    className="ml-1 bg-red-500 text-white hover:bg-red-600 rounded-full w-4 h-4 flex items-center justify-center text-[10px] font-black leading-none transition"
                    title="Eliminar curso"
                  >
                    ×
                  </span>
                </div>
              </button>
            );
          })}

          <button
            onClick={onCreateTopicClick}
            className="px-4 py-2.5 border-2 border-dashed border-gray-300 rounded-2xl text-gray-400 hover:text-green-500 hover:border-green-400 font-extrabold text-xs flex items-center gap-1 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Añadir más...
          </button>
        </div>

        {/* Deep detail of selected topic's lessons layout */}
        {activeTopic && (
          <div className="bg-white rounded-3xl border-2 border-gray-100 p-6 md:p-8 shadow-sm space-y-6">
            <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-white border border-gray-150 flex items-center justify-center text-2xl select-none shadow-xs">
                📚
              </div>
              <div>
                <h4 className="text-lg font-black text-gray-900 leading-tight">{activeTopic.title}</h4>
                <p className="text-gray-500 text-xs mt-0.5">{activeTopic.description}</p>
              </div>
            </div>

            {/* Path visualization vertically like Duolingo */}
            <div className="space-y-6 relative before:absolute before:left-8 before:top-4 before:bottom-4 before:w-1 before:bg-gray-100">
              {activeTopic.lessons.map((lesson, idx) => {
                const isCompleted = completedLessonIds.includes(lesson.id);
                
                // Active lesson is the first uncompleted one
                const previousLessonsCompleted = activeTopic.lessons
                  .slice(0, idx)
                  .every((prevLesson) => completedLessonIds.includes(prevLesson.id));
                const isActive = !isCompleted && previousLessonsCompleted;
                const isLocked = !isCompleted && !previousLessonsCompleted;

                let iconBgClass = "w-16 h-16 rounded-full flex items-center justify-center text-white border-4 border-white shadow-md relative z-10 ";
                let buttonContainer = "";

                if (isCompleted) {
                  iconBgClass += "bg-green-500";
                } else if (isActive) {
                  iconBgClass += "bg-green-400 animate-pulse ring-4 ring-green-100";
                } else {
                  iconBgClass += "bg-gray-300";
                }

                return (
                  <div key={lesson.id || `lesson_key_${idx}`} className="flex gap-6 items-center p-3 hover:bg-gray-50/55 rounded-2xl transition">
                    
                    {/* Circle icon marker */}
                    <div className={iconBgClass}>
                      {isCompleted ? (
                        <CheckCircle className="w-8 h-8 text-white" />
                      ) : isLocked ? (
                        <Lock className="w-6 h-6 text-white" />
                      ) : (
                        <GraduationCap className="w-8 h-8 text-white animate-bounce" />
                      )}
                      
                      {/* Badge indicator count */}
                      <span className="absolute -bottom-1 -right-1 bg-yellow-500 text-white font-black text-[10px] w-5 h-5 rounded-full flex items-center justify-center border border-white">
                        {idx + 1}
                      </span>
                    </div>

                    {/* Lesson description text info node */}
                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] font-black uppercase tracking-wider text-green-600 block">
                        Unidad {idx + 1}
                      </span>
                      <h5 className={`text-base font-black truncate ${isLocked ? "text-gray-400" : "text-gray-800"}`}>
                        {lesson.title}
                      </h5>
                      <p className="text-gray-500 text-xs truncate mt-0.5">{lesson.description}</p>
                    </div>

                    {/* Action button trigger */}
                    <div>
                      {isCompleted ? (
                        <button
                          onClick={() => onPlayLesson(lesson, activeTopic.id)}
                          className="px-4 py-2 border-2 border-gray-200 hover:border-green-400 hover:bg-green-50 rounded-xl text-xs font-bold text-gray-500 hover:text-green-600 transition flex items-center gap-1 cursor-pointer"
                        >
                          Repasar
                        </button>
                      ) : isLocked ? (
                        <button
                          disabled
                          className="px-4 py-2 bg-gray-50 border border-gray-200 text-gray-400 rounded-xl text-xs font-bold cursor-not-allowed flex items-center gap-1"
                        >
                          Bloqueado
                        </button>
                      ) : (
                        <button
                          onClick={() => onPlayLesson(lesson, activeTopic.id)}
                          className="px-5 py-3 bg-green-500 hover:bg-green-600 text-white font-extrabold text-xs rounded-2xl tracking-wide shadow-md border-b-2 border-green-700 active:translate-y-0.5 transition flex items-center gap-1.5 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-white" />
                          ¡Empezar!
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {!activeTopic && (
          <div className="bg-white rounded-3xl border-2 border-dashed border-gray-250 p-8 text-center space-y-4 shadow-xs">
            <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto">
              <GraduationCap className="w-8 h-8 text-green-500" />
            </div>
            <h4 className="text-lg font-black text-gray-900 leading-tight">No tienes cursos de estudio aún</h4>
            <p className="text-gray-500 text-xs max-w-sm mx-auto">
              Sube apuntes, imágenes, audios o documentos en la pestaña de "Subir Material" y Fedstudy creará un plan de estudio personalizado con lecciones y preguntas inteligentes para ti.
            </p>
            <button
              onClick={onCreateTopicClick}
              className="px-5 py-2.5 bg-green-500 hover:bg-green-600 border-b-2 border-green-700 text-white font-extrabold text-xs inline-flex items-center gap-1.5 rounded-2xl transition shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Crear tu primer curso
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
