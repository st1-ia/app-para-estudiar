import React from "react";
import { Heart, Shield, ShoppingBag, Check, Sparkles, AlertCircle } from "lucide-react";
import { UserStats } from "../types";
import { playSound } from "../utils/audio";

interface ShopProps {
  userStats: UserStats;
  onUpdateStats: (newStats: UserStats) => void;
}

interface ShopItem {
  id: string;
  type: "refill" | "shield" | "accessory";
  title: string;
  description: string;
  cost: number;
  icon: string;
  emoji: string;
}

const SHOP_ITEMS: ShopItem[] = [
  {
    id: "refill",
    type: "refill",
    title: "Tazón de Vidas ❤️",
    description: "Recarga tus vidas al máximo (5 corazones) para seguir jugando sin límites.",
    cost: 50,
    icon: "Heart",
    emoji: "❤️"
  },
  {
    id: "streak_shield",
    type: "shield",
    title: "Escudo de Racha 🛡️",
    description: "Mantiene viva tu racha de estudio diaria incluso si olvidas practicar por un día entero.",
    cost: 150,
    icon: "Shield",
    emoji: "🛡️"
  },
  {
    id: "bowtie",
    type: "accessory",
    title: "Pajarita de Gala 👔",
    description: "Una graciosa e distinguida corbata de lazo roja para que Fedstudy luzca súper profesional.",
    cost: 100,
    icon: "Glasses",
    emoji: "👔"
  },
  {
    id: "glasses",
    type: "accessory",
    title: "Gafas de Intelectual 👓",
    description: "Para que Fedstudy parezca un sabelotodo leyendo vuestros apuntes escolares.",
    cost: 75,
    icon: "Glasses",
    emoji: "👓"
  },
  {
    id: "scarf",
    type: "accessory",
    title: "Bufanda de Invierno 🧣",
    description: "Una bufanda acogedora para cuando estudias en las noches más frías.",
    cost: 120,
    icon: "Sparkles",
    emoji: "🧣"
  },
  {
    id: "detective",
    type: "accessory",
    title: "Lupa de Detective 🔍",
    description: "Para olfatear y desvelar misterios y preguntas difíciles de exámenes.",
    cost: 185,
    icon: "Shield",
    emoji: "🔍"
  },
  {
    id: "hat",
    type: "accessory",
    title: "Birrete de Graduado 🎓",
    description: "Especial para los perros doctores en ciencias. ¡Fedstudy dará discursos célebres!",
    cost: 150,
    icon: "Check",
    emoji: "🎓"
  },
  {
    id: "crown",
    type: "accessory",
    title: "Corona Imperial 👑",
    description: "Muestra la alcurnia canina de nuestro perro tutor favorito. El equipamiento legendario definitivo.",
    cost: 250,
    icon: "Sparkles",
    emoji: "👑"
  },
  {
    id: "cape",
    type: "accessory",
    title: "Capa de Superperro 🦸‍♂️",
    description: "¡Una capa de superhéroe voladora para sobrevolar las asignaturas más complejas!",
    cost: 300,
    icon: "Sparkles",
    emoji: "🦸‍♂️"
  },
  {
    id: "pizza",
    type: "accessory",
    title: "Juguete de Pizza 🍕",
    description: "Un merecido premio para Fedstudy tras completar lecciones difíciles.",
    cost: 60,
    icon: "Heart",
    emoji: "🍕"
  }
];

export default function Shop({ userStats, onUpdateStats }: ShopProps) {
  
  const handleBuy = (item: ShopItem) => {
    if (userStats.xp < item.cost) {
      playSound("incorrect");
      return;
    }

    playSound("correct");
    const updated = { ...userStats };
    updated.xp -= item.cost;

    if (item.type === "refill") {
      updated.hearts = 5;
    } else if (item.type === "shield") {
      updated.streakShields += 1;
    } else if (item.type === "accessory") {
      if (!updated.unlockedAccessories.includes(item.id)) {
        updated.unlockedAccessories = [...updated.unlockedAccessories, item.id];
      }
      updated.equippedAccessory = item.id; // Auto-equip on buy
    }

    onUpdateStats(updated);
  };

  const handleEquipToggle = (itemId: string) => {
    playSound("click");
    const updated = { ...userStats };
    if (updated.equippedAccessory === itemId) {
      updated.equippedAccessory = null; // Unequip
    } else {
      updated.equippedAccessory = itemId; // Equip
    }
    onUpdateStats(updated);
  };

  return (
    <div className="bg-white rounded-3xl border-2 border-gray-100 p-6 md:p-8 shadow-sm space-y-6">
      {/* Shop Header */}
      <div className="flex items-center justify-between pb-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 flex items-center justify-center border border-amber-200">
            <ShoppingBag className="w-6 h-6 text-amber-500" />
          </div>
          <div>
            <h3 className="text-xl font-black text-gray-800">Tienda de Fedstudy</h3>
            <p className="text-sm text-gray-500">Usa tus puntos de XP para equipar a Fedstudy o recargar vidas.</p>
          </div>
        </div>
        {/* User Balance Counter */}
        <div className="bg-purple-100 text-purple-800 border-2 border-purple-200 font-extrabold px-4 py-2 rounded-2xl text-sm flex items-center gap-1.5 shadow-xs">
          <span className="text-lg">⭐</span>
          <span>{userStats.xp} XP</span>
        </div>
      </div>

      {/* Grid of Items */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {SHOP_ITEMS.map((item) => {
          const isAccessory = item.type === "accessory";
          const isUnlocked = isAccessory && userStats.unlockedAccessories.includes(item.id);
          const isEquipped = isAccessory && userStats.equippedAccessory === item.id;
          const isAffordable = userStats.xp >= item.cost;
          const countStat = item.id === "streak_shield" ? userStats.streakShields : null;

          return (
            <div
              key={item.id}
              className={`border-2 rounded-2xl p-5 flex flex-col justify-between transition-all duration-200 ${
                isEquipped 
                  ? "border-green-500 bg-green-50/20" 
                  : isUnlocked 
                    ? "border-green-200 bg-emerald-50/5" 
                    : "border-gray-100 hover:border-gray-200 bg-white"
              }`}
            >
              <div className="flex gap-4 items-start">
                {/* Big cute visual logo */}
                <div className="w-14 h-14 rounded-2xl bg-gray-50 border border-gray-100 flex items-center justify-center text-4xl shadow-xs shrink-0 select-none">
                  {item.emoji}
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className="font-extrabold text-gray-800">{item.title}</h4>
                    {countStat !== null && (
                      <span className="bg-indigo-100 text-indigo-700 text-[10px] font-black px-2 py-0.5 rounded-full">
                        Tienes: {countStat}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 leading-relaxed">{item.description}</p>
                </div>
              </div>

              {/* Bottom shop selector triggers */}
              <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between gap-4">
                <div className="flex items-center gap-1 text-sm font-black text-amber-500 bg-amber-50/60 px-2.5 py-1 rounded-full">
                  <span>⭐</span> {item.cost} <span className="text-xs font-normal text-gray-400">XP</span>
                </div>

                {isAccessory && isUnlocked ? (
                  <button
                    onClick={() => handleEquipToggle(item.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold border-2 transition ${
                      isEquipped
                        ? "bg-red-50 hover:bg-red-100 border-red-200 text-red-600"
                        : "bg-green-500 hover:bg-green-600 border-green-600 text-white"
                    }`}
                  >
                    {isEquipped ? "Desequipar" : "Equipar mascota"}
                  </button>
                ) : (
                  <button
                    disabled={!isAffordable || (item.id === "refill" && userStats.hearts === 5)}
                    onClick={() => handleBuy(item)}
                    className={`px-4 py-2 font-black rounded-xl text-xs transition border-b-2 ${
                      isAffordable
                        ? item.id === "refill" && userStats.hearts === 5
                          ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed"
                          : "bg-green-500 hover:bg-green-600 text-white border-green-700 active:translate-y-0.5"
                        : "bg-gray-50 border-gray-100 text-gray-400 cursor-not-allowed"
                    }`}
                  >
                    {item.id === "refill" && userStats.hearts === 5 
                      ? "Vidas al Máximo" 
                      : `Comprar por ${item.cost} XP`}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
