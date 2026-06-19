import React, { useState, useEffect } from "react";
import { X, Heart, Sparkles, Trophy, RefreshCw, Volume2, VolumeX, ArrowRight, CheckCircle2, ChevronRight, Play } from "lucide-react";
import { Lesson, Question, UserStats } from "../types";
import Mascot from "./Mascot";
import { playSound } from "../utils/audio";

interface LessonPlayProps {
  lesson: Lesson;
  userStats: UserStats;
  onComplete: (xpGained: number, livesRemaining: number) => void;
  onClose: () => void;
}

export default function LessonPlay({ lesson, userStats, onComplete, onClose }: LessonPlayProps) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  
  // Word order active selection storage with unique identities
  const [selectedWordCards, setSelectedWordCards] = useState<{ id: string; text: string }[]>([]);
  const [shuffledWordCards, setShuffledWordCards] = useState<{ id: string; text: string }[]>([]);
  const [shuffledWords, setShuffledWords] = useState<string[]>([]);
  
  const [checked, setChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [lives, setLives] = useState(5);
  const [xpGained, setXpGained] = useState(0);
  const [consecutiveCorrect, setConsecutiveCorrect] = useState(0);
  const [perfectBonus, setPerfectBonus] = useState(true);
  const [lessonFinished, setLessonFinished] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [muteSound, setMuteSound] = useState(false);
  const [mascotMood, setMascotMood] = useState<"happy" | "thinking" | "sad" | "proud">("happy");

  const question = lesson.questions[currentIdx];
  const progressPercent = (lessonFinished && lives > 0)
    ? 100
    : (currentIdx / lesson.questions.length) * 100;

  // Initialize word ordering options
  useEffect(() => {
    if (question) {
      setSelectedOption(null);
      setSelectedWordCards([]);
      setShuffledWordCards([]);
      
      if (question.type === "word_order") {
        const rawOptions = Array.isArray(question.options) ? question.options : [];
        let wordsArray = rawOptions.filter((w: any) => typeof w === "string" && w.trim() !== "");
        
        // Robust fallback: if options are missing or empty, split correct answer
        if (wordsArray.length === 0 && question.correctAnswer) {
          wordsArray = question.correctAnswer.split(/\s+/).filter(w => w.trim() !== "");
        }
        
        const cards = wordsArray.map((w, index) => ({
          id: `${w}-${index}-${Math.random()}`,
          text: w
        }));
        
        // Shuffle cards
        setShuffledWordCards([...cards].sort(() => Math.random() - 0.5));
      } else if (question.type === "fill_blank" && question.options) {
        setShuffledWords([...question.options]);
      }
    }
    setChecked(false);
    setIsCorrect(false);
    setMascotMood("happy");
  }, [currentIdx, question]);

  // Handle choosing word card for word order questions
  const handleWordCardClick = (card: { id: string; text: string }, isFromSelection: boolean) => {
    if (checked) return;
    playSound("click");
    if (isFromSelection) {
      // Remove from selection, add back to shelf
      setSelectedWordCards((prev) => prev.filter((c) => c.id !== card.id));
      setShuffledWordCards((prev) => [...prev, card]);
    } else {
      // Add to selection, remove from shelf
      setSelectedWordCards((prev) => [...prev, card]);
      setShuffledWordCards((prev) => prev.filter((c) => c.id !== card.id));
    }
  };

  // Handle choosing word tag for fill in the blank
  const handleWordClick = (word: string) => {
    if (checked) return;
    playSound("click");
    setSelectedOption(word);
  };

  const handleMultipleChoiceClick = (option: string) => {
    if (checked) return;
    playSound("click");
    setSelectedOption(option);
    setMascotMood("thinking");
  };

  const handleCheck = () => {
    if (checked) return;

    let userAns = "";
    if (question.type === "word_order") {
      userAns = selectedWordCards.map((c) => c.text).join(" ").trim();
    } else if (question.type === "fill_blank") {
      userAns = selectedOption || "";
    } else {
      userAns = selectedOption || "";
    }

    const cleanString = (str: string) => {
      return str
        .toLowerCase()
        // Remove common punctuation and inverted Spanish marks (¡, ¿, etc)
        .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()¡¿"']/g, "")
        // Replace multiple spaces or newlines with a single space
        .replace(/\s+/g, " ")
        .trim();
    };

    const isAnsCorrect = cleanString(userAns) === cleanString(question.correctAnswer);

    setIsCorrect(isAnsCorrect);
    setChecked(true);

    if (isAnsCorrect) {
      playSound("correct");
      setXpGained((p) => p + 10);
      setConsecutiveCorrect((p) => p + 1);
      setMascotMood("proud");
    } else {
      playSound("incorrect");
      const newLives = lives - 1;
      setLives(newLives);
      setPerfectBonus(false);
      setConsecutiveCorrect(0);
      setMascotMood("sad");
    }
  };

  const handleNext = () => {
    if (lives <= 0) {
      setLessonFinished(true);
      return;
    }

    if (currentIdx + 1 < lesson.questions.length) {
      setCurrentIdx((prev) => prev + 1);
    } else {
      // Finished all questions successfully!
      playSound("victory");
      setMascotMood("proud");
      setLessonFinished(true);
    }
  };

  const handleFinish = () => {
    let finalXp = xpGained;
    if (perfectBonus && lives === 5) {
      finalXp += 20; // 20 XP level perfect bonus
    }
    onComplete(finalXp, lives);
  };

  const resetLesson = () => {
    setCurrentIdx(0);
    setLives(5);
    setXpGained(0);
    setConsecutiveCorrect(0);
    setPerfectBonus(true);
    setLessonFinished(false);
    setChecked(false);
    setSelectedOption(null);
    setSelectedWordCards([]);
    setMascotMood("happy");
  };

  // Render question interactions depending on question type
  const renderInteractiveArea = () => {
    switch (question.type) {
      case "multiple_choice":
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl mx-auto mt-6">
            {question.options?.map((option, idx) => {
              const isSelected = selectedOption === option;
              let btnClass = "border-2 rounded-2xl p-5 text-left font-bold text-lg transition duration-200 cursor-pointer ";
              
              if (checked) {
                if (option === question.correctAnswer) {
                  btnClass += "border-green-500 bg-green-50 text-green-900";
                } else if (isSelected) {
                  btnClass += "border-red-500 bg-red-50 text-red-900";
                } else {
                  btnClass += "border-gray-200 text-gray-400 cursor-not-allowed";
                }
              } else {
                btnClass += isSelected
                  ? "border-green-500 bg-green-50/50 text-green-600 ring-2 ring-green-100 shadow-md"
                  : "border-gray-200 hover:border-gray-300 text-gray-700 bg-white shadow-sm hover:shadow-md";
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleMultipleChoiceClick(option)}
                  disabled={checked}
                  className={btnClass}
                >
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-gray-100 text-gray-500 mr-4 text-sm font-black">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  {option}
                </button>
              );
            })}
          </div>
        );

      case "true_false":
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl mx-auto mt-8">
            {["True", "False"].map((option, idx) => {
              const label = option === "True" ? "Verdadero" : "Falso";
              const isSelected = selectedOption === option;
              let btnClass = "border-2 rounded-3xl py-8 px-6 font-black text-xl transition-all duration-200 cursor-pointer text-center ";
              
              if (checked) {
                if (option === question.correctAnswer) {
                  btnClass += "border-green-500 bg-green-50 text-green-700";
                } else if (isSelected) {
                  btnClass += "border-red-500 bg-red-50 text-red-700";
                } else {
                  btnClass += "border-gray-200 text-gray-300";
                }
              } else {
                if (isSelected) {
                  btnClass += option === "True"
                    ? "border-green-500 bg-green-50 text-green-600 ring-4 ring-green-100"
                    : "border-red-500 bg-red-50 text-red-600 ring-4 ring-red-100";
                } else {
                  btnClass += "border-gray-200 hover:bg-gray-50 text-gray-700 bg-white shadow-sm";
                }
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleMultipleChoiceClick(option)}
                  disabled={checked}
                  className={btnClass}
                >
                  <span className="text-3xl block mb-2">{option === "True" ? "✅" : "❌"}</span>
                  {label}
                </button>
              );
            })}
          </div>
        );

      case "fill_blank":
        return (
          <div className="max-w-xl mx-auto mt-6 space-y-6">
            {/* Visual template representing the blank space with text input */}
            <div className="bg-gray-50 border-2 border-gray-100 rounded-3xl p-6 text-center text-xl font-bold text-gray-800 flex flex-wrap items-center justify-center gap-2">
              <span>{question.prompt.split("______")[0]}</span>
              <input
                type="text"
                disabled={checked}
                value={selectedOption || ""}
                onChange={(e) => {
                  setSelectedOption(e.target.value);
                  setMascotMood("thinking");
                }}
                placeholder="Escribe aquí..."
                className={`border-b-2 bg-transparent text-center text-green-600 transition-all font-black min-w-[150px] max-w-[240px] px-2 py-1 outline-none text-xl focus:border-green-500 placeholder-gray-350 ${
                  checked 
                    ? isCorrect 
                      ? "border-green-500 text-green-700 bg-green-50" 
                      : "border-red-500 text-red-700 bg-red-50" 
                    : "border-gray-400 focus:border-green-500"
                }`}
                id="blank-input"
              />
              <span>{question.prompt.split("______")[1]}</span>
            </div>

            {/* Prompt helper to either write or click */}
            <p className="text-xs text-gray-400 text-center font-medium">
              Escribe tu respuesta arriba o selecciona una de las opciones de abajo:
            </p>

            {/* Word choices at bottom */}
            <div className="flex flex-wrap justify-center gap-3">
              {shuffledWords.map((word, idx) => {
                const isSelected = selectedOption?.toLowerCase().trim() === word.toLowerCase().trim();
                let chipClass = "px-5 py-3 rounded-2xl border-2 font-bold text-base shadow-sm transition duration-150 cursor-pointer ";

                if (checked) {
                  if (word === question.correctAnswer) {
                    chipClass += "border-green-500 bg-green-100 text-green-800";
                  } else if (isSelected) {
                    chipClass += "border-red-500 bg-red-100 text-red-800";
                  } else {
                    chipClass += "border-gray-100 bg-gray-50 text-gray-400";
                  }
                } else {
                  chipClass += isSelected
                    ? "border-green-500 bg-green-50 text-green-600 scale-95 ring-2 ring-green-200"
                    : "border-gray-200 bg-white hover:border-gray-300 text-gray-700";
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={checked}
                    onClick={() => handleWordClick(word)}
                    className={chipClass}
                  >
                    {word}
                  </button>
                );
              })}
            </div>
          </div>
        );

      case "word_order":
        return (
          <div className="max-w-2xl mx-auto mt-6 space-y-6">
            <p className="text-sm font-bold text-gray-400 uppercase tracking-widest text-center">
              Reconstruye la frase pulsando los bloques:
            </p>

            {/* Target input area where words get structured */}
            <div className="min-h-[70px] border-2 border-dashed border-gray-300 rounded-3xl p-4 bg-gray-50 flex flex-wrap gap-2 items-center justify-center">
              {selectedWordCards.length === 0 ? (
                <span className="text-gray-400 font-semibold text-sm">Haz clic en los bloques de abajo</span>
              ) : (
                selectedWordCards.map((card, idx) => (
                  <button
                    key={card.id}
                    onClick={() => handleWordCardClick(card, true)}
                    disabled={checked}
                    className="px-4 py-2 bg-white hover:bg-gray-100 border-2 border-b-4 border-gray-200 font-bold text-gray-700 rounded-xl shadow-sm transition flex items-center gap-1 cursor-pointer active:translate-y-0.5"
                  >
                    {card.text}
                  </button>
                ))
              )}
            </div>

            {/* Word bank shelf */}
            <div className="flex flex-wrap justify-center gap-2 pt-4">
              {shuffledWordCards.map((card, idx) => (
                <button
                  key={card.id}
                  onClick={() => handleWordCardClick(card, false)}
                  disabled={checked}
                  className="px-4 py-2 bg-white hover:bg-gray-50 border-2 border-b-4 border-gray-200 rounded-xl text-gray-700 font-bold shadow-sm cursor-pointer hover:border-gray-300 transition"
                >
                  {card.text}
                </button>
              ))}
            </div>
          </div>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-white flex flex-col justify-between overflow-y-auto">
      {/* Header Bar */}
      <div className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <button
          onClick={() => setShowExitConfirm(true)}
          className="text-gray-400 hover:text-gray-600 p-2 rounded-xl transition"
        >
          <X className="w-6 h-6" />
        </button>

        {/* Progress Bar Container */}
        <div className="flex-1 max-w-xl mx-6">
          <div className="h-4 bg-gray-100 rounded-full overflow-hidden border">
            <div
              className="h-full bg-green-500 rounded-full transition-all duration-300 ease-out"
              style={{ width: `${progressPercent || 5}%` }}
            ></div>
          </div>
        </div>

        {/* Status stats: HP and XP */}
        <div className="flex items-center gap-4">
          <span className="hidden sm:inline bg-purple-50 text-purple-600 px-3 py-1 rounded-full text-xs font-bold">
            +{xpGained} XP
          </span>

          {/* Hearts indicators */}
          <div className="flex items-center gap-1 text-red-500 font-black">
            <Heart className="w-5 h-5 fill-red-500 animate-pulse" />
            <span className="text-lg">{lives}</span>
          </div>
        </div>
      </div>

      {/* Main Educational Play board */}
      {!lessonFinished ? (
        <div className="flex-1 px-4 py-6 md:py-12 max-w-4xl mx-auto w-full flex flex-col justify-center">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            
            {/* Mascot Side Panel */}
            <div className="md:col-span-4 flex flex-col items-center">
              <Mascot mood={mascotMood} accessory={userStats.equippedAccessory} className="scale-95 md:scale-100" />
              
              {/* Pet speech dialog bubble */}
              <div className="relative mt-4 bg-green-50 border-2 border-green-200 text-green-800 text-xs md:text-sm font-semibold rounded-2xl p-4 max-w-xs text-center shadow-sm">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-full w-0 h-0 border-x-8 border-x-transparent border-b-8 border-b-green-200"></div>
                {checked ? (
                  isCorrect ? (
                    <span>¡Excelente! 🐾 ¡Estrellas para ti! {question.explanation}</span>
                  ) : (
                    <span>¡Ay, estuvo cerca! La correcta era: <b>{question.correctAnswer}</b>. <br/>{question.explanation}</span>
                  )
                ) : (
                  <span>¡Hola! Soy Fedstudy. Vamos, tú puedes responder con orgullo perruno. 🐶🦴</span>
                )}
              </div>
            </div>

            {/* Question Display Block */}
            <div className="md:col-span-8 space-y-4">
              <span className="bg-green-100 text-green-700 font-extrabold text-xs uppercase px-3 py-1 rounded-full tracking-wider">
                {question.type === "word_order" ? "Orden de Palabras" : question.type === "fill_blank" ? "Completa la Oración" : question.type === "true_false" ? "Verdadero o Falso" : "Opción Múltiple"}
              </span>
              <h3 className="text-xl md:text-2xl font-black text-gray-800 tracking-tight leading-snug">
                {question.type === "fill_blank" ? "Elige la palabra correcta para completar:" : question.prompt}
              </h3>

              {renderInteractiveArea()}
            </div>
          </div>
        </div>
      ) : (
        /* Lesson complete / results view */
        <div className="flex-1 px-4 py-12 flex flex-col items-center justify-center text-center max-w-lg mx-auto w-full">
          {lives > 0 ? (
            <div className="space-y-6">
              <Trophy className="w-24 h-24 text-amber-500 mx-auto animate-bounce drop-shadow" />
              <div>
                <h2 className="text-3xl font-black text-gray-900 tracking-tight">Lección Completada</h2>
                <p className="text-gray-500 mt-1">¡Fedstudy menea la cola con orgullo por tu logro! 🐕🎓</p>
              </div>

              {/* Stats card */}
              <div className="grid grid-cols-2 gap-4 bg-gray-50 border border-gray-100 rounded-3xl p-6">
                <div className="bg-white rounded-2xl p-4 border border-gray-150">
                  <span className="text-xs text-gray-400 font-bold block uppercase tracking-wider">XP Ganada</span>
                  <span className="text-3xl font-black text-purple-600">+{xpGained + (perfectBonus && lives === 5 ? 20 : 0)} XP</span>
                  {perfectBonus && lives === 5 && (
                    <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full block mt-1 animate-pulse">
                      Perfect Bonificación!
                    </span>
                  )}
                </div>
                <div className="bg-white rounded-2xl p-4 border border-gray-150">
                  <span className="text-xs text-gray-400 font-bold block uppercase tracking-wider">Vidas Libres</span>
                  <span className="text-3xl font-black text-red-500 flex items-center justify-center gap-1">
                    ❤️ {lives}
                  </span>
                </div>
              </div>

              <div className="bg-green-50 border-2 border-green-100 rounded-2xl p-4 text-sm text-green-800 font-bold leading-relaxed">
                ¡Guau! 🎓 Completaste con éxito todas las preguntas de {lesson.title}. Sigue cultivando tu intelecto para subir posiciones en la liga.
              </div>

              <button
                onClick={handleFinish}
                className="w-full py-4 bg-green-500 hover:bg-green-600 text-white font-extrabold text-lg rounded-2xl transition shadow-lg border-b-4 border-green-700 active:translate-y-0.5"
              >
                ¡Listo, continuar!
              </button>
            </div>
          ) : (
            /* Game over view - lives lost */
            <div className="space-y-6">
              <div className="text-7xl">💔</div>
              <div>
                <h2 className="text-3xl font-black text-gray-900 tracking-tight">¡Te quedaste sin vidas!</h2>
                <p className="text-gray-500 mt-1">Las preguntas han vencido a tus corazones. ¡No te desanimes! Con Fedstudy aprendes cayéndote y levantándote. 🐾</p>
              </div>

              <div className="bg-gray-50 rounded-2xl p-4 border text-sm text-gray-600">
                Puedes recargar vidas en la tienda usando tu XP acumulada, o reiniciar e intentarlo de nuevo inmediatamente sin miedo.
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={resetLesson}
                  className="flex-1 py-4 bg-green-500 hover:bg-green-600 text-white font-extrabold rounded-2xl border-b-4 border-green-700 shadow-sm flex items-center justify-center gap-2"
                >
                  <RefreshCw className="w-5 h-5" />
                  Intentar otra vez
                </button>
                <button
                  onClick={onClose}
                  className="flex-1 py-4 bg-white hover:bg-gray-50 border-2 border-gray-200 text-gray-700 font-extrabold rounded-2xl"
                >
                  Volver al Inicio
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Floating Bottom action row (Confirmation / Progression) */}
      {!lessonFinished && (
        <div className={`px-6 py-5 border-t border-gray-150- transition-colors sticky bottom-0 z-20 ${
          checked 
            ? isCorrect 
              ? "bg-green-100/90 border-green-300" 
              : "bg-red-100/90 border-red-300"
            : "bg-white"
        }`}>
          <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
            {checked ? (
              <div className="flex-1">
                <p className={`text-base font-black flex items-center gap-2 ${isCorrect ? "text-green-800" : "text-red-800"}`}>
                  {isCorrect ? "✨ ¡RESPUESTA CORRECTA!" : "🤦‍♂️ ¡RESPUESTA INCORRECTA!"}
                </p>
                <p className={`text-xs md:text-sm mt-0.5 ${isCorrect ? "text-green-700" : "text-red-700"}`}>
                  {isCorrect ? "¡Guau, lo lograste! Excelente lógica." : `La respuesta correcta era: ${question.correctAnswer}`}
                </p>
              </div>
            ) : (
              <div className="hidden sm:block text-sm text-gray-400 font-semibold">
                ¿Tienes lista tu respuesta? Haz clic en comprobar.
              </div>
            )}

            {checked ? (
              <button
                onClick={handleNext}
                className={`px-8 py-4 text-white font-black rounded-2xl transition flex items-center gap-1.5 shadow-md border-b-4 ${
                  isCorrect 
                    ? "bg-green-500 hover:bg-green-600 border-green-700" 
                    : "bg-red-500 hover:bg-red-600 border-red-700"
                }`}
              >
                Siguiente
                <ArrowRight className="w-5 h-5" />
              </button>
            ) : (
              <button
                disabled={question.type === "word_order" ? selectedWordCards.length === 0 : !selectedOption}
                onClick={handleCheck}
                className="px-10 py-4 bg-green-500 hover:bg-green-600 text-white font-black text-lg rounded-2xl transition disabled:opacity-40 disabled:cursor-not-allowed border-b-4 border-green-700 shadow-md active:translate-y-0.5"
              >
                Comprobar
              </button>
            )}
          </div>
        </div>
      )}

      {/* Close lesson confirmation dialog */}
      {showExitConfirm && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl">
            <div className="text-4xl text-center">🐾❓</div>
            <h4 className="text-xl font-bold text-gray-900">¿Deseas salir de la lección?</h4>
            <p className="text-sm text-gray-500">
              Si sales ahora perderás todos tus puntos de experiencia y el progreso acumulado en esta sesión. ¿Estás seguro?
            </p>
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="flex-1 py-3 bg-red-500 hover:bg-red-600 text-white font-bold rounded-2xl transition"
              >
                Salir
              </button>
              <button
                onClick={() => setShowExitConfirm(false)}
                className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-2xl transition"
              >
                Quedarme
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
