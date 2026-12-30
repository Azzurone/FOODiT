import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const responseSchema = {
  type: "OBJECT",
  properties: {
    productName: { type: "STRING" },
    extractionConfidence: { type: "STRING", enum: ["high", "medium", "low"] },
    summary: { type: "STRING" },
    ingredients: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          name: { type: "STRING" },
          purpose: { type: "STRING" },
          evidenceNote: { type: "STRING" },
        },
        required: ["name", "purpose", "evidenceNote"],
      },
    },
    nutrition: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          nutrient: { type: "STRING" },
          value: { type: "STRING" },
          basis: { type: "STRING" },
        },
        required: ["nutrient", "value", "basis"],
      },
    },
    allergens: { type: "ARRAY", items: { type: "STRING" } },
    precautionaryStatements: { type: "ARRAY", items: { type: "STRING" } },
    storageInstructions: { type: "STRING" },
    dateInformation: { type: "ARRAY", items: { type: "STRING" } },
    unclearOrMissing: { type: "ARRAY", items: { type: "STRING" } },
    safetyNote: { type: "STRING" },
  },
  required: [
    "productName", "extractionConfidence", "summary", "ingredients",
    "nutrition", "allergens", "precautionaryStatements",
    "storageInstructions", "dateInformation", "unclearOrMissing", "safetyNote",
  ],
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed." }), {
      status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const apiKey = Deno.env.get("GEMINI_API_KEY");
    if (!apiKey) throw new Error("The server is missing its Gemini API key.");

    const body = await req.json();
    const imageBase64 = body?.imageBase64;
    const mimeType = body?.mimeType;

    if (typeof imageBase64 !== "string" || !imageBase64.length) {
      return new Response(JSON.stringify({ error: "No image was received. Please take the label photo again." }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(mimeType)) {
      return new Response(JSON.stringify({ error: "Please upload a JPG, PNG, or WebP image." }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (imageBase64.length > 10_500_000) {
      return new Response(JSON.stringify({ error: "This image is too large. Please choose a smaller or compressed photo." }), {
        status: 413, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const prompt = `You are FOODDiT, a careful food-package label reader. Read only information visible in this image.
Extract the product name, ingredients, nutrition values and their stated basis (per 100 g, per serving, etc.), declared allergens, precautionary "may contain" statements, storage instructions and printed date information.
Do not infer missing ingredients, values, dates, product composition, shelf life, or safety. If text is unreadable, put it in unclearOrMissing and lower extractionConfidence. Keep units exactly as printed. Ingredient purposes may be described using general food-science knowledge, but distinguish known function from uncertain interpretation in evidenceNote. Do not diagnose or make medical claims. Never declare that a food is safe to eat from a photograph. If this image is not a food label, say so in summary and set confidence to low. Use concise plain language. safetyNote must say the physical package and official instructions take priority.`;

    const upstream = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + encodeURIComponent(apiKey),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{
            role: "user",
            parts: [
              { inline_data: { mime_type: mimeType, data: imageBase64 } },
              { text: prompt },
            ],
          }],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema,
            temperature: 0.1,
          },
        }),
      },
    );

    const payload = await upstream.json();
    if (!upstream.ok) {
      console.error("Gemini request failed:", payload?.error?.message ?? upstream.status);
      return new Response(JSON.stringify({ error: "The AI service could not analyse this image right now. Please try again later." }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const text = payload?.candidates?.[0]?.content?.parts?.find((part: { text?: string }) => part.text)?.text;
    if (!text) throw new Error("The AI returned an empty response.");
    const result = JSON.parse(text);

    return new Response(JSON.stringify({ result }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("FOODDiT analysis error:", error);
    return new Response(JSON.stringify({ error: "Analysis failed. Check your connection and try again." }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
