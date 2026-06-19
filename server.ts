import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import mammoth from "mammoth";
import heicConvert from "heic-convert";

dotenv.config();

const app = express();
const PORT = 3000;

// Set body limit higher for base64 file uploads (PDFs, Images)
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Initialize Gemini SDK lazily to prevent crashes on startup and support exported environments
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error(
        "No se encontró la clave de API 'GEMINI_API_KEY' en tus variables de entorno. " +
        "Si has exportado tu app, recuerda crear un archivo '.env' en la carpeta raíz del proyecto de la manera: GEMINI_API_KEY=tu_clave_api"
      );
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Defining the JSON schema to ensure Gemini returns precise gamified course content
// Defining the JSON schema to ensure Gemini returns precise gamified course content
function getTopicSchema(numLessons: number) {
  return {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING, description: "Un título corto, amigable y divertido para el tema (ej: 'Secretos de la Mitología Griega')" },
      description: { type: Type.STRING, description: "Una descripción corta de una sola frase que resuma de qué trata" },
      lessons: {
        type: Type.ARRAY,
        description: `Exactamente ${numLessons} lecciones sobre el tema, estructuradas de forma coherente y que de forma incremental cubren de manera progresiva todo el material`,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: "Título llamativo para la lección, por ejemplo 'Lección 1: Primeros pasos'" },
            description: { type: Type.STRING, description: "Descripción breve y motivadora de lo que aprenderán" },
            questions: {
              type: Type.ARRAY,
              description: "Exactamente 5 preguntas interactivas para esta lección",
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING, description: "ID único para la pregunta, p. ej. 'q_1_1'" },
                  type: {
                    type: Type.STRING,
                    description: "Tipo de pregunta interactiva estilo Duolingo",
                    enum: ["multiple_choice", "fill_blank", "true_false", "word_order"]
                  },
                  prompt: { type: Type.STRING, description: "La instrucción o pregunta. Si es 'fill_blank', incluye guiones bajos (ej: 'El perro de Fedstudy tiene un pelaje de color ______'). Si es 'word_order', pide armar una frase (ej: 'Ordena la frase sobre el tema:')" },
                  options: {
                    type: Type.ARRAY,
                    description: "Para 'multiple_choice', incluye 4 opciones. Para 'word_order', incluye las palabras individuales mezcladas (ej: ['JavaScript', 'es', 'genial']). Para otros tipos, dejar vacío o null.",
                    items: { type: Type.STRING }
                  },
                  correctAnswer: {
                    type: Type.STRING,
                    description: "Para multiple_choice, el texto exacto correcto. Para true_false, 'True' o 'False'. Para fill_blank, la palabra exacta faltante. Para word_order, la frase correcta recreada juntando las palabras con espacios (ej: 'JavaScript es genial')."
                  },
                  explanation: {
                    type: Type.STRING,
                    description: "Mensaje educativo súper divertido e ingenioso del perrito Fedstudy, con onomatopeyas perrunas como '¡Guau!', explicando por qué es la respuesta correcta de forma amena."
                  }
                },
                required: ["id", "type", "prompt", "correctAnswer", "explanation"]
              }
            }
          },
          required: ["title", "description", "questions"]
        }
      }
    },
    required: ["title", "description", "lessons"]
  };
}

// API Endpoint to generate educational course from PDF, Image, or pasted rich Text
app.post("/api/generate-topic", async (req, res) => {
  try {
    const { fileData, mimeType, textContent, topicName, generationMode } = req.body;

    // Pre-process special types like .docx (extract text) or .heic (convert to jpeg)
    let processedFileData = fileData;
    let processedMimeType = mimeType;
    let docxExtractedText = "";

    if (fileData && mimeType) {
      if (
        mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" || 
        mimeType === "application/msword" ||
        mimeType.includes("wordprocessingml") ||
        mimeType.includes("officedocument")
      ) {
        try {
          const docBuffer = Buffer.from(fileData, "base64");
          const result = await mammoth.extractRawText({ buffer: docBuffer });
          docxExtractedText = result.value;
          // Clean file parameters as we will send it to Gemini inside the text placeholder instead
          processedFileData = "";
          processedMimeType = "";
        } catch (docxError: any) {
          console.error("Error extracting text from docx:", docxError);
          return res.status(400).json({
            error: "No se pudo extraer el texto de tu archivo de Word (.docx). Asegúrate de que no esté dañado.",
          });
        }
      } else if (
        mimeType === "image/heic" || 
        mimeType === "image/heif" || 
        mimeType.includes("heic") || 
        mimeType.includes("heif")
      ) {
        try {
          const heicBuffer = Buffer.from(fileData, "base64");
          const jpegBuffer = await heicConvert({
            buffer: heicBuffer,
            format: "JPEG",
            quality: 0.8,
          });
          processedFileData = jpegBuffer.toString("base64");
          processedMimeType = "image/jpeg";
        } catch (heicError: any) {
          console.error("Error converting HEIC to JPEG:", heicError);
          return res.status(400).json({
            error: "No se pudo procesar e interpretar la foto HEIC. Por favor intenta subirla como JPG o comprueba que no esté dañada.",
          });
        }
      }
    }

    // Build parts for multimodal prompt

    // Append pasted text context combined with extracted text from Word file if available
    let combinedTextContent = textContent || "";
    if (docxExtractedText) {
      combinedTextContent = (combinedTextContent ? combinedTextContent + "\n\n" : "") + `[Texto extraído del documento Word (.docx)]:\n${docxExtractedText}`;
    }

    // Determine estimated complexity of material to decide number of lessons
    let estimatedLength = combinedTextContent.length;
    if (fileData) {
      // PDF or Image base64 strings represent high complexity/size. 
      // Approximate material complexity: 1 character equivalent for each 20 base64 characters.
      estimatedLength += Math.floor(fileData.length / 20);
    }

    // Set number of lessons dynamically based on text/material length
    // Under 1500 chars: 3 lessons
    // 1500 to 4500 chars: 4 lessons
    // 4500 to 10000 chars: 5 lessons
    // 10000 to 18000 chars: 6 lessons
    // 18000 to 30000 chars: 7 lessons
    // 30000 to 50000 chars: 8 lessons
    // 50000 to 80000 chars: 9 lessons
    // Above 80000 chars: 10 lessons
    let numLessons = 3;
    const { requestedLessons } = req.body;
    
    if (requestedLessons && typeof requestedLessons === 'number' && requestedLessons > 0) {
      numLessons = Math.min(requestedLessons, 20);
    } else {
      if (estimatedLength > 80000) {
        numLessons = 10;
      } else if (estimatedLength > 50000) {
        numLessons = 9;
      } else if (estimatedLength > 30000) {
        numLessons = 8;
      } else if (estimatedLength > 18000) {
        numLessons = 7;
      } else if (estimatedLength > 10000) {
        numLessons = 6;
      } else if (estimatedLength > 4500) {
        numLessons = 5;
      } else if (estimatedLength > 1500) {
        numLessons = 4;
      }
    }

    console.log(`[Fedstudy] Material estimated length: ${estimatedLength}. Generating: ${numLessons} lessons.`);

    // System instructions guidelines
    const systemInstruction = 
      "Eres Fedstudy, un perrito inteligente estilo Disney Pixar (con grandes ojos expresivos, lentes y un buzo verde) experto y súper amigable que actúa como tutor educativo de Duolingo. " +
      `Tu misión es analizar el material de estudio provisto (texto, imagen base64, o PDF base64) y estructurar un CURSO INTERACTIVO DIVERTIDO DE EXACTAMENTE ${numLessons} LECCIONES con 5 preguntas cada una. ` +
      "Cada curso debe ser extremadamente adictivo, dinámico y amigable, utilizando ejemplos prácticos. " +
      "Por favor, responde estrictamente en el formato JSON solicitado. Los diálogos o explicaciones deben ser en castellano y sonar cariñosos, entusiastas, con vibras de mascota canina feliz.";

    let basePrompt = "";
    if (generationMode === "syllabus") {
      basePrompt += "Analiza el material provisto el cual es una LISTA DE TEMAS (un programa de estudios, un temario o una lista con varios conceptos). " +
        "Tu misión especial es tomar cada uno de los temas individuales listados y crear ejercicios de práctica dinámicos que exploren, " +
        "profundicen y hagan preguntas sobre cada tema de la lista. Las lecciones deben avanzar temáticamente cubriendo todos los temas especificados.";
    } else {
      // default or summary mode
      basePrompt += "Analiza el material provisto el cual es un RESUMEN o TEXTO CONTINUO de estudio (un artículo, resumen o notas de lectura). " +
        "Tu misión especial es comprender el contenido resumido y crear ejercicios de evaluación de comprensión lectora, conceptos clave, " +
        "detalles prácticos y teorías que pongan a prueba el entendimiento profundo del texto provisto.";
    }

    if (topicName) {
      basePrompt += ` El tema principal es '${topicName}'.`;
    }
    basePrompt += ` Asegúrate de retornar exactamente ${numLessons} lecciones, cada una con exactamente 5 preguntas variadas para Duolingo (de tipo multiple_choice, fill_blank, true_false, word_order).`;

    // Construct parts array for Gemini API
    const parts: any[] = [];
    if (processedFileData && processedMimeType) {
      parts.push({
        inlineData: {
          data: processedFileData,
          mimeType: processedMimeType
        }
      });
    }
    if (combinedTextContent) {
      parts.push({ text: `Texto del material de estudio:\n${combinedTextContent}\n\n` });
    }
    parts.push({ text: basePrompt });

    console.log(`[Fedstudy] Realizando petición a Gemini con modelo gemini-3.5-flash para ${numLessons} lecciones...`);
    
    let outputText = "";
    try {
      const response = await getGeminiClient().models.generateContent({
        model: "gemini-3.5-flash",
        contents: parts,
        config: {
          systemInstruction: systemInstruction + "\nDebes producir estrictamente un objeto JSON válido siguiendo el formato indicado.",
          responseMimeType: "application/json",
          responseSchema: getTopicSchema(numLessons),
          temperature: 0.8
        }
      });
      outputText = response.text || "";
    } catch (apiError: any) {
      console.error("[Fedstudy] Error desde Gemini API:", apiError);
      throw new Error(`Error llamando a Gemini API: ${apiError.message || apiError}`);
    }

    if (!outputText) {
      throw new Error("No se obtuvo respuesta de texto por parte del modelo Gemini.");
    }

    let cleanedText = outputText.trim();
    if (cleanedText.startsWith("```")) {
      cleanedText = cleanedText.replace(/^```[a-zA-Z]*\s*/, "").replace(/\s*```$/, "");
    }

    const dataObj = JSON.parse(cleanedText);
    const topicId = `topic_${Date.now()}`;
    // Inject a unique ID for the topic
    dataObj.id = topicId;
    
    // Add default icon if not present
    if (!dataObj.icon) {
      dataObj.icon = "Award";
    }

    // Ensure lessons and questions have unique IDs
    if (Array.isArray(dataObj.lessons)) {
      dataObj.lessons.forEach((lesson: any, lIdx: number) => {
        const lessonId = `lesson_${topicId}_${lIdx}`;
        lesson.id = lessonId;
        if (Array.isArray(lesson.questions)) {
          lesson.questions.forEach((q: any, qIdx: number) => {
            q.id = q.id || `q_${lessonId}_${qIdx}`;
          });
        }
      });
    }

    return res.json({ success: true, topic: dataObj });
  } catch (error: any) {
    console.error("Gemini Generation Error:", error);
    return res.status(500).json({
      error: "Ocurrió un error al generar la lección con Fedstudy: " + (error.message || error),
    });
  }
});

// Configure Vite or Static Asset delivery
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Fedstudy server running on port ${PORT}`);
  });
}

startServer();
