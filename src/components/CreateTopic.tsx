import React, { useState, useRef } from "react";
import { Upload, FileText, Check, AlertCircle, Sparkles, HelpCircle, Loader2 } from "lucide-react";
import { Topic } from "../types";

interface CreateTopicProps {
  onTopicCreated: (topic: Topic) => void;
  onCancel: () => void;
}

export default function CreateTopic({ onTopicCreated, onCancel }: CreateTopicProps) {
  const [topicName, setTopicName] = useState("");
  const [textContent, setTextContent] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingStep, setLoadingStep] = useState(0);
  const [generationMode, setGenerationMode] = useState<"summary" | "syllabus">("summary");
  const [requestedLessons, setRequestedLessons] = useState<number>(5);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Encouraging loading messages from Fedstudy
  const loadingMessages = [
    "¡Fedstudy ha atrapado tus apuntes! Masticando los datos... 🐶",
    "Leyendo entre líneas con mis lentes súper inteligentes... 👓",
    "Estructurando preguntas divertidas para tu campeonato... 🏆",
    "¡Guau! Este tema es fantástico. Fedstudy le pone sabor... 🐾",
    "¡Todo listo! Creando las tarjetas de estudio... ✨"
  ];

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    setError(null);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const selectedFile = e.dataTransfer.files[0];
      validateAndSetFile(selectedFile);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    if (e.target.files && e.target.files.length > 0) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (selectedFile: File) => {
    const filename = selectedFile.name.toLowerCase();
    const validExtensions = [".pdf", ".png", ".jpg", ".jpeg", ".webp", ".txt", ".docx", ".heic", ".heif"];
    const hasValidExt = validExtensions.some(ext => filename.endsWith(ext));

    if (hasValidExt) {
      setFile(selectedFile);
    } else {
      setError("Tipo de archivo no admitido. Sube PDFs, Word (.docx), imágenes (PNG, JPEG, HEIC) o archivos de texto (.txt).");
    }
  };

  const clearFile = () => {
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Helper to convert files to base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        const base64 = result.split(",")[1];
        resolve(base64);
      };
      reader.onerror = (err) => reject(err);
    });
  };

  const getMimeTypeFromExtension = (filename: string): string => {
    const ext = filename.toLowerCase().slice(filename.lastIndexOf("."));
    switch (ext) {
      case ".pdf": return "application/pdf";
      case ".png": return "image/png";
      case ".jpg":
      case ".jpeg": return "image/jpeg";
      case ".webp": return "image/webp";
      case ".txt": return "text/plain";
      case ".docx": return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
      case ".heic": return "image/heic";
      case ".heif": return "image/heif";
      default: return "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!topicName.trim() && !file && !textContent.trim()) {
      setError("Por favor, ingresa el título de un tema, escribe texto de estudio o sube un archivo.");
      return;
    }

    setLoading(true);
    setLoadingStep(0);

    // Rotate loading messages
    const messageInterval = setInterval(() => {
      setLoadingStep((prev) => (prev < loadingMessages.length - 1 ? prev + 1 : prev));
    }, 3500);

    try {
      let fileData = "";
      let mimeType = "";

      if (file) {
        if (file.type === "text/plain" || file.name.endsWith(".txt")) {
          // If it is text file, read content and dump to textContent
          const text = await file.text();
          setTextContent(text);
        } else {
          fileData = await fileToBase64(file);
          mimeType = file.type || getMimeTypeFromExtension(file.name);
        }
      }

      const response = await fetch("/api/generate-topic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topicName: topicName.trim(),
          textContent: textContent.trim(),
          fileData,
          mimeType,
          generationMode,
          requestedLessons,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Ocurrió un error inesperado al procesar la información.");
      }

      clearInterval(messageInterval);
      onTopicCreated(data.topic);
    } catch (err: any) {
      clearInterval(messageInterval);
      console.error(err);
      setError(err.message || "Error de red al conectar con Fedstudy. Verifica tu conexión o clave Gemini.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border-2 border-gray-100 p-6 md:p-8 shadow-sm">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-green-500 fill-green-100" />
            Nuevo Curso con Fedstudy
          </h2>
          <p className="text-gray-500 text-sm mt-1">
            Usa IA para convertir PDFs, apuntes, imágenes o ideas de temas en lecciones tipo Duolingo.
          </p>
        </div>
        <button
          onClick={onCancel}
          disabled={loading}
          className="px-4 py-2 border-2 border-gray-200 text-gray-600 rounded-2xl hover:bg-gray-50 transition font-medium disabled:opacity-50"
        >
          Cancelar
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
          <div className="relative mb-6">
            <div className="w-24 h-24 rounded-full bg-green-50 border-4 border-dashed border-green-500 animate-spin absolute inset-0"></div>
            <div className="w-24 h-24 rounded-full bg-white flex items-center justify-center border-4 border-transparent relative z-10">
              <Loader2 className="w-10 h-10 text-green-500 animate-spin" />
            </div>
          </div>
          <p className="text-lg font-bold text-gray-800 animate-pulse text-center max-w-md">
            {loadingMessages[loadingStep]}
          </p>
          <p className="text-sm text-gray-400 mt-2 max-w-sm">
            Esto puede tardar unos segundos. Traduciendo saberes a lenguaje de perritos...
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-red-800 font-semibold text-sm">¡Oh no! Ocurrió un inconveniente</p>
                <p className="text-red-600 text-xs mt-0.5">{error}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Option A: Subject Name */}
            <div className="space-y-2">
              <label className="block text-sm font-bold text-gray-700">
                ¿De qué quieres que trate tu curso? <span className="text-gray-400 font-normal">(Idea, título o tema)</span>
              </label>
              <input
                type="text"
                value={topicName}
                onChange={(e) => setTopicName(e.target.value)}
                placeholder="Ej: Mitología Nórdica, Gramática de Francés..."
                className="w-full px-4 py-3 rounded-2xl border-2 border-gray-200 focus:border-green-500 focus:outline-none transition text-gray-800 placeholder-gray-400"
              />
            </div>
            {/* Lessons Count */}
            <div className="space-y-2">
              <label className="block text-sm font-bold text-gray-700">
                ¿Cuántas lecciones deseas generar? <span className="text-gray-400 font-normal">(Máx. 20)</span>
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={requestedLessons}
                onChange={(e) => setRequestedLessons(Number(e.target.value))}
                className="w-full px-4 py-3 rounded-2xl border-2 border-gray-200 focus:border-green-500 focus:outline-none transition text-gray-800"
              />
            </div>
          </div>

          {/* Mode Selector for Summary vs Syllabus */}
          <div className="bg-gradient-to-tr from-green-50/10 to-indigo-50/10 p-5 rounded-3xl border-2 border-dashed border-gray-150 space-y-3">
            <label className="block text-sm font-black text-gray-800">
              🧠 ¿De qué tipo de material partimos para este curso?
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setGenerationMode("summary")}
                className={`p-4 rounded-2xl border-2 text-left transition-all ${
                  generationMode === "summary"
                    ? "border-green-500 bg-green-50/40 ring-4 ring-green-100"
                    : "border-gray-200 hover:border-gray-300 bg-white"
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-2xl" role="img" aria-label="doc">📄</span>
                  <span className="font-extrabold text-sm text-gray-800">Entrenar con el Resumen</span>
                </div>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Usa esta opción si subes/pegas apuntes resumidos o apuntes continuos del tema. Fedstudy creará ejercicios de comprensión general sobre el material.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setGenerationMode("syllabus")}
                className={`p-4 rounded-2xl border-2 text-left transition-all ${
                  generationMode === "syllabus"
                    ? "border-green-500 bg-green-50/40 ring-4 ring-green-100"
                    : "border-gray-200 hover:border-gray-300 bg-white"
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-2xl" role="img" aria-label="list">📋</span>
                  <span className="font-extrabold text-sm text-gray-800">Ejercicios por Lista de Temas</span>
                </div>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Usa esta opción si subes/pegas un temario, programa de estudios, o lista de puntos a evaluar. Fedstudy dividirá las lecciones puntualmente por cada tema.
                </p>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Option B: Copy Paste Text */}
            <div className="space-y-2">
              <label className="block text-sm font-bold text-gray-700 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-gray-400" />
                Pegar apuntes o texto de estudio
              </label>
              <textarea
                value={textContent}
                onChange={(e) => setTextContent(e.target.value)}
                placeholder="Pega aquí párrafos de libros, artículos web o notas de clase que quieras aprender y memorizar de forma divertida..."
                rows={6}
                className="w-full px-4 py-3 rounded-2xl border-2 border-gray-200 focus:border-green-500 focus:outline-none transition text-gray-800 placeholder-gray-400 text-sm resize-none"
              />
            </div>

            {/* Option C: Drag and Drop File Upload */}
            <div className="space-y-2">
              <label className="block text-sm font-bold text-gray-700 flex items-center gap-1.5">
                <Upload className="w-4 h-4 text-gray-400" />
                Subir apuntes o imágenes de tu tema
              </label>
              
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-3xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition min-h-[164px] ${
                  isDragging
                    ? "border-green-500 bg-green-50"
                    : file
                    ? "border-green-400 bg-emerald-50/10"
                    : "border-gray-200 hover:border-gray-300 bg-gray-50/50"
                }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  accept=".pdf,image/png,image/jpeg,image/webp,.txt,.docx,.heic,.heif"
                  className="hidden"
                />

                {file ? (
                  <div className="space-y-2">
                    <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center mx-auto">
                      <Check className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-700 break-all">{file.name}</p>
                      <p className="text-xs text-gray-400">
                        {(file.size / (1024 * 1024)).toFixed(2)} MB • Listo para procesar
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        clearFile();
                      }}
                      className="text-xs text-red-500 font-bold hover:underline py-1 px-2"
                    >
                      Quitar archivo
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="w-10 h-10 rounded-full bg-green-50 flex items-center justify-center mx-auto text-green-600">
                      <Upload className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-700">Arrastra tu archivo aquí</p>
                      <p className="text-xs text-gray-400 mt-1">O haz clic para seleccionar de tu dispositivo</p>
                    </div>
                    <p className="text-[10px] text-gray-400 bg-white border border-gray-200 rounded-full px-2.5 py-0.5 inline-block">
                      PDF, PNG, JPG, HEIC, DOCX o TXT hasta 20MB
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-4">
            <span className="text-xs text-gray-400 flex items-center gap-1 bg-gray-50 px-3 py-1 rounded-full">
              <HelpCircle className="w-3.5 h-3.5 text-gray-400" />
              Fedstudy procesará esto para hacer divertidos minijuegos y preguntas contigo.
            </span>
            <button
              type="submit"
              className="lg:w-auto px-8 py-4 bg-green-500 hover:bg-green-600 active:translate-y-0.5 active:border-b-2 text-white font-bold rounded-2xl transition border-b-4 border-green-700 flex items-center justify-center gap-2"
            >
              <Sparkles className="w-5 h-5 text-white" />
              ¡Generar Mi Curso!
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
