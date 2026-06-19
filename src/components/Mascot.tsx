import React from "react";
// Import the generated mascot images for different states
import mascotNormal from "../assets/images/fed_normal_dog_1781564935034.jpg";
import mascotCorrect from "../assets/images/fed_correct_dog_1781564946778.jpg";
import mascotIncorrect from "../assets/images/fed_incorrect_dog_1781564959049.jpg";

interface MascotProps {
  mood?: "happy" | "thinking" | "sad" | "proud";
  accessory?: string | null;
  className?: string;
}

export default function Mascot({ mood = "happy", accessory = null, className = "" }: MascotProps) {
  // Translate mood into animation style, visual wrapper, and correct image asset
  let moodClass = "transition-all duration-300 transform ";
  let activeImage = mascotNormal;

  switch (mood) {
    case "happy":
      moodClass += "hover:scale-105 hover:rotate-2";
      activeImage = mascotNormal;
      break;
    case "thinking":
      moodClass += "animate-pulse scale-98 hover:-rotate-1";
      activeImage = mascotNormal;
      break;
    case "sad":
      moodClass += "contrast-110 scale-95";
      activeImage = mascotIncorrect;
      break;
    case "proud":
      moodClass += "scale-110 rotate-3";
      activeImage = mascotCorrect;
      break;
  }

  return (
    <div className={`relative flex flex-col items-center ${className}`}>
      {/* Visual background ring */}
      <div className="absolute -inset-1.5 rounded-full bg-gradient-to-tr from-green-400 to-indigo-500 opacity-20 blur-sm animate-pulse"></div>

      <div className={`relative w-28 h-28 md:w-36 md:h-36 rounded-full overflow-hidden border-4 border-white shadow-md bg-white ${moodClass}`}>
        <img
          src={activeImage}
          alt="Fedstudy Perro Tutor Mascot"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>

      {/* Dynamic Accessory Overlays on the Mascot's head / collar dynamically */}
      {accessory && (
        <div className="absolute top-0 right-0 z-20 transform translate-x-1/4 -translate-y-1/4 pointer-events-none drop-shadow-md">
          {accessory === "bowtie" && (
            <span className="text-4xl" role="img" aria-label="Bowtie">
              👔
            </span>
          )}
          {accessory === "crown" && (
            <span className="text-4xl animate-bounce" role="img" aria-label="Crown">
              👑
            </span>
          )}
          {accessory === "hat" && (
            <span className="text-4xl -rotate-12" role="img" aria-label="Graduation Cap">
              🎓
            </span>
          )}
          {accessory === "glasses" && (
            <span className="text-4xl" role="img" aria-label="Glasses">
              👓
            </span>
          )}
          {accessory === "scarf" && (
            <span className="text-4xl" role="img" aria-label="Scarf">
              🧣
            </span>
          )}
          {accessory === "detective" && (
            <span className="text-4xl" role="img" aria-label="Magnifying Glass">
              🔍
            </span>
          )}
          {accessory === "cape" && (
            <span className="text-4xl animate-pulse" role="img" aria-label="Super Cape">
              🦸‍♂️
            </span>
          )}
          {accessory === "pizza" && (
            <span className="text-4xl" role="img" aria-label="Pizza">
              🍕
            </span>
          )}
        </div>
      )}

      {/* Little floating signature */}
      <div className="mt-2 bg-green-500 text-white font-black text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full shadow-sm z-10 border border-white">
        🐾 FEDSTUDY
      </div>
    </div>
  );
}
