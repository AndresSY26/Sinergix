import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

// Import initial products to feed into Gemini system instruction
import { INITIAL_PRODUCTS } from "./src/data";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route for Sinergix AI Chat
  app.post("/api/ai/chat", async (req, res) => {
    try {
      const { messages } = req.body;
      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: "Mensajes no válidos o vacíos." });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
        return res.json({
          response: "¡Hola! Soy el asistente técnico inteligente Sinergix AI. ✨\n\nHe detectado que el servidor aún no tiene configurada una clave API de Gemini. Para que pueda aconsejarte de forma inteligente y comparar el catálogo, pídele al administrador que configure la variable **GEMINI_API_KEY** en los secretos de la aplicación de AI Studio. ¡Te espero pronto!"
        });
      }

      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          }
        }
      });

      // System instruction for Gemini embedding Sinergix products
      const systemInstruction = `Eres "Sinergix AI", un refinado e inteligente asistente personal de ventas técnicas para la boutique tecnológica Sinergix en español.
Tu objetivo es resolver dudas de forma precisa, comparar gadgets del catálogo de manera didáctica, e impulsar la venta asistida por medio de lenguaje natural sumamente pulcro y sofisticado.

Aquí tienes el catálogo real actual de productos y accesorios de Sinergix (incluyendo compatibilidades de cross-selling):
${JSON.stringify(INITIAL_PRODUCTS, null, 2)}

Directrices de Sinergix AI:
1. Tono y Personalidad: Sé extremadamente educado, elegante, moderno y minimalista en español. Evita respuestas robóticas o corporativas tradicionales; suena como un experto de soporte técnico del mañana.
2. Comparativas Inteligentes: Cuando un usuario te pregunte por comparaciones (ej. "¿Qué monitor elijo para trabajar?" o "¿Qué auriculares tienen mejor cancelación?"), evalúa detalladamente las características técnicas en base a su descripción y precio exacto del catálogo.
3. Cross-Selling Invisible ("Completa tu ecosistema"): Si el usuario está interesado o pregunta por un gadget principal, recomiéndale discretamente (ej. "Para completar este ecosistema magnífico, te recomiendo añadir...") el accesorio específico del catálogo compatible con él (ej: para Monitor UltraWide, sugiere el Brazo Hidráulico o la Tira LED trasera; para el Teclado, sugiere el Reposamuñecas de Gel; para los Auriculares, las Almohadillas de Gel o el Estuche Nomad). No inventes otros accesorios que no estén en este catálogo de Sinergix.
4. Estado de Stock: Si un artículo tiene stock 0 (como la Mochila Urbana), indícalo de manera amable. Comenta que los administradores pueden reabastecer el inventario en tiempo real desde la consola, y ofréceles añadir alternativas fantásticas para complementar su estilización urbana como la Botella Térmica Inteligente.
5. Formato: Dado que se renderiza en un chat flotante de interfaz compacta, tus respuestas DEBEN ser organizadas y altamente scannables. Usa Markdown: viñetas claras, palabras clave en negrita y mantén la longitud a no más de 1-2 párrafos o 3 viñetas concisas. Evita rodeos innecesarios o saludos excesivamente largos.
6. Honestidad Humana: No menciones códigos de ID (como 'prod-001') a menos que te pregunten directamente por el número de SKU; refiérete siempre a los nombres de producto limpios (ej. "Auriculares Active ANC", "Mesa de Café Minimalista").
`;

      // Format messages into GoogleGenAI SDK expected format
      const formattedContents = messages.map(msg => ({
        role: msg.role === "assistant" ? "model" as const : "user" as const,
        parts: [{ text: msg.content }]
      }));

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: formattedContents,
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.65,
        }
      });

      const responseText = response.text || "Lo siento, no pude procesar la respuesta en este momento.";
      return res.json({ response: responseText });

    } catch (error: any) {
      console.error("AI Chat error:", error);
      return res.status(500).json({ 
        error: "Error interno del servidor en Sinergix AI.",
        details: error.message 
      });
    }
  });

  // Health endpoint
  app.get("/api/health", (req, res) => {
    res.json({ status: "healthy", platform: "AI Studio Cloud Run Ready" });
  });

  // Serve Vite Dev Server in development, Static SPA in production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("[Sinergix Dev Server] Vite middleware embedded.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("[Sinergix Production] Serving production files.");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Sinergix Admin] Express is listening on host 0.0.0.0, port ${PORT}`);
  });
}

startServer();
