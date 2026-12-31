import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const responseSchema = {
  productName: "string",
  extractionConfidence: "high | medium | low",
  summary: "string",
  ingredients: [{ name: "string", purpose: "string", evidenceNote: "string" }],
  nutrition: [{ nutrient: "string", value: "string", basis: "string" }],
  allergens: ["string"],
  precautionaryStatements: ["string"],
  storageInstructions: "string",
  dateInformation: ["string"],
  unclearOrMissing: ["string"],
  safetyNote: "string"
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const headers = { ...corsHeaders, "Content-Type": "application/json" };
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "Method not allowed." }), { status: 405, headers });

  try {
    const apiKey = Deno.env.get("GEMINI_API_KEY");
    if (!apiKey) return new Response(JSON.stringify({ error: "AI is not configured yet. The project administrator must add the server-side Gemini key." }), { status: 503, headers });

    const body = await req.json();
    const imageBase64 = body?.imageBase64;
    const mimeType = body?.mimeType;
    if (typeof imageBase64 !== "string" || !imageBase64.length) return new Response(JSON.stringify({ error: "No image was received. Please take the label photo again." }), { status: 400, headers });
    if (!["image/jpeg", "image/png", "image/webp"].includes(mimeType)) return new Response(JSON.stringify({ error: "Please upload a JPG, PNG, or WebP image." }), { status: 400, headers });
    if (imageBase64.length > 10_500_000) return new Response(JSON.stringify({ error: "This image is too large. Please choose a smaller or compressed photo." }), { status: 413, headers });

    const prompt = `You are FOODDiT, a careful food-package label reader. Read only information visible in the supplied image.
Return one JSON object matching this shape exactly:
${JSON.stringify(responseSchema)}
Extract product name, ingredients, nutrition values and their stated basis (per 100 g, per serving, etc.), declared allergens, precautionary "may contain" statements, storage instructions and printed date information.
Do not infer missing ingredients, values, dates, product composition, shelf life or safety. If text is unreadable, put it in unclearOrMissing and lower extractionConfidence. Keep units exactly as printed. Do not convert values. Ingredient purposes may use general food-science knowledge, but distinguish established functions from uncertain interpretation in evidenceNote. Do not diagnose or make medical claims. Never declare food safe to eat from a photograph. If the image is not a food label, say so in summary and set confidence to low. Do not invent sources or claim external verification. safetyNote must state that the physical package and official instructions take priority.`;

    const model = Deno.env.get("GEMINI_MODEL") || "gemini-3.8-flash";
    const requestBody = JSON.stringify({
      contents: [{
        role: "user",
        parts: [
          { text: prompt },
          { inline_data: { mime_type: mimeType, data: imageBase64 } }
        ]
      }],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.1,
        maxOutputTokens: 8192
      }
    });

    // Gemini can return transient 503 overload responses. Retry twice with
    // short backoff before returning a useful error to the app.
    let upstream: Response | undefined;
    let payload: any;
    for (let attempt = 0; attempt < 3; attempt++) {
      upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: requestBody
      });
      payload = await upstream.json();
      if (upstream.status !== 503 || attempt === 2) break;
      await new Promise((resolve) => setTimeout(resolve, 1200 * (attempt + 1)));
    }

    if (!upstream) throw new Error("Gemini request was not started.");
    if (!upstream.ok) {
      console.error("Gemini request failed:", payload?.error?.message ?? upstream.status);
      const status = upstream.status === 429 ? 429 : upstream.status === 503 ? 503 : 502;
      const message = upstream.status === 429
        ? "The Gemini free-tier request limit may have been reached. Please try again later."
        : upstream.status === 503
          ? "Gemini is temporarily busy. Please try again shortly."
          : "The AI service could not analyse this image. Check that the Gemini key and selected model are enabled for this project.";
      return new Response(JSON.stringify({ error: message }), { status, headers });
    }

    const outputText = payload?.candidates?.[0]?.content?.parts
      ?.map((part: any) => part.text || "")
      .join("")
      .trim();
    if (typeof outputText !== "string" || !outputText.length) throw new Error("Gemini returned an empty response.");
    const result = JSON.parse(outputText);

    if (!result || typeof result.productName !== "string" || !Array.isArray(result.ingredients) || !Array.isArray(result.nutrition) || !Array.isArray(result.allergens)) {
      throw new Error("The AI response did not match the expected label structure.");
    }
    return new Response(JSON.stringify({ result }), { status: 200, headers });
  } catch (error) {
    console.error("FOODDiT analysis error:", error);
    return new Response(JSON.stringify({ error: "Analysis failed. Check your connection and try again." }), { status: 500, headers });
  }
});
