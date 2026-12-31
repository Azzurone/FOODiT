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
  ingredients: [{ name: "string", purpose: "string", evidenceNote: "string", category: "string", commonNames: ["string"], sourceRole: "string", origin: "string", processingMethod: "string", regulatoryContext: "string", knownConsiderations: "string", detailConfidence: "high | medium | low" }],
  nutrition: [{ nutrient: "string", value: "string", basis: "string" }],
  allergens: ["string"],
  precautionaryStatements: ["string"],
  storageInstructions: "string",
  dateInformation: ["string"],
  unclearOrMissing: ["string"],
  safetyNote: "string",
  productAssessment: { verdict: "string", fieldReview: "string", foodditReview: "string", positives: ["string"], considerations: ["string"], safetyStatus: "no_major_concern_identified | caution_advised | significant_concern_identified | insufficient_information", safetyReason: "string", confidence: "high | medium | low" },
  nutrientInsights: [{ nutrient: "string", amountFromLabel: "string", bodyRole: "string", potentialBenefits: "string", considerations: "string", evidenceLevel: "established | moderate | limited | uncertain", caveat: "string", sources: [{ name: "string", url: "string" }] }],
  ingredientEffects: [{ ingredient: "string", amountInProduct: "string", foodFunction: "string", bodyEffect: "string", whatItDoesNotMean: "string", considerations: "string", evidenceLevel: "established | moderate | limited | uncertain", caveat: "string", sources: [{ name: "string", url: "string" }] }]
};


const KNOWN_INGREDIENTS = new Set([
  "citric acid", "ascorbic acid", "sodium bicarbonate", "baking soda",
  "sodium benzoate", "potassium sorbate", "lecithin", "xanthan gum",
  "pectin", "guar gum", "mono- and diglycerides", "tbhq", "bha", "bht",
  "sugar", "glucose", "fructose", "amla", "water", "salt", "sodium chloride",
  "starch", "corn starch", "modified starch", "vegetable oil", "palm oil",
  "sunflower oil", "milk", "milk solids"
]);

async function researchUnknownIngredient(name: string) {
  const clean = String(name || "").trim().replace(/\s+/g, " ").slice(0, 100);
  if (!clean || clean.length < 2) return null;
  const url = "https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/" +
    encodeURIComponent(clean) + "/property/MolecularFormula,MolecularWeight,IUPACName/JSON";
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(6500), headers: { "Accept": "application/json" } });
    if (!response.ok) return {
      status: "no_match",
      note: "No confident PubChem chemical-identity match was found. This does not mean the ingredient is unknown or unsafe.",
      sourceName: "PubChem",
      sourceUrl: "https://pubchem.ncbi.nlm.nih.gov/"
    };
    const data = await response.json();
    const p = data?.PropertyTable?.Properties?.[0];
    if (!p?.CID) return { status: "no_match", note: "No confident chemical identity match was returned.", sourceName: "PubChem", sourceUrl: "https://pubchem.ncbi.nlm.nih.gov/" };
    let description = "";
    try {
      const d = await fetch("https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/" + p.CID + "/description/JSON", { signal: AbortSignal.timeout(4500) });
      if (d.ok) {
        const dj = await d.json();
        description = (dj?.InformationList?.Information || [])
          .map((x: any) => x.Description || "")
          .find((x: string) => typeof x === "string" && x.length > 35) || "";
      }
    } catch { }
    return {
      status: "matched",
      database: "PubChem",
      cid: p.CID,
      molecularFormula: p.MolecularFormula || null,
      molecularWeight: p.MolecularWeight ?? null,
      iupacName: p.IUPACName || null,
      description: description.slice(0, 900),
      sourceName: "PubChem",
      sourceUrl: "https://pubchem.ncbi.nlm.nih.gov/compound/" + p.CID,
      limitation: "Chemical identity information only. It does not establish food function, food-grade status, safety, dose, regulatory permission, or that this is the exact substance in the scanned product."
    };
  } catch {
    return { status: "unavailable", note: "The ingredient research source could not be reached. Try again later.", sourceName: "PubChem", sourceUrl: "https://pubchem.ncbi.nlm.nih.gov/" };
  }
}

async function discoverIngredientResearch(ingredients: any[]) {
  const candidates = ingredients
    .filter((item) => item && typeof item.name === "string" && !KNOWN_INGREDIENTS.has(item.name.trim().toLowerCase()))
    .slice(0, 5);
  return await Promise.all(candidates.map(async (item) => ({
    ingredientName: item.name,
    research: await researchUnknownIngredient(item.name)
  })));
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const headers = { ...corsHeaders, "Content-Type": "application/json" };
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "Method not allowed." }), { status: 405, headers });

  try {
    const body = await req.json();
    const imageBase64 = body?.imageBase64;
    const mimeType = body?.mimeType;
    if (!imageBase64 && Array.isArray(body?.ingredients)) {
      const names = body.ingredients.filter((name: unknown) => typeof name === "string").slice(0, 30).map((name: string) => ({ name: name.slice(0, 100) }));
      const ingredientResearch = await discoverIngredientResearch(names);
      return new Response(JSON.stringify({ ingredientResearch }), { status: 200, headers });
    }
    if (typeof imageBase64 !== "string" || !imageBase64.length) return new Response(JSON.stringify({ error: "No image was received. Please take the label photo again." }), { status: 400, headers });
    if (!["image/jpeg", "image/png", "image/webp"].includes(mimeType)) return new Response(JSON.stringify({ error: "Please upload a JPG, PNG, or WebP image." }), { status: 400, headers });
    const apiKey = Deno.env.get("GEMINI_API_KEY");
    if (!apiKey) return new Response(JSON.stringify({ error: "AI is not configured yet. The project administrator must add the server-side Gemini key." }), { status: 503, headers });
    if (imageBase64.length > 10_500_000) return new Response(JSON.stringify({ error: "This image is too large. Please choose a smaller or compressed photo." }), { status: 413, headers });

    const prompt = `You are FOODDiT, a careful food-package label reader. Read only information visible in the supplied image.
Return one JSON object matching this shape exactly:
${JSON.stringify(responseSchema)}
Extract product name, ingredients, nutrition values and their stated basis (per 100 g, per serving, etc.), declared allergens, precautionary "may contain" statements, storage instructions and printed date information.
Do not infer missing ingredients, values, dates, product composition, shelf life or safety. If text is unreadable, put it in unclearOrMissing and lower extractionConfidence. Keep units exactly as printed. Do not convert values. For EACH ingredient, provide a detailed profile when reliably known: category (for example fruit, sweetener, preservative, acidulant, thickener, oil, mineral), common names, likely technological or culinary role, natural/source origin where established, typical processing where established, relevant regulatory context only when jurisdiction and source are known, and known considerations. Keep each field concise but informative. Never invent manufacturing details, exact source, quantities, health effects, interactions, safety conclusions or regulatory approvals. If not reliably known, leave the field empty and explain uncertainty in evidenceNote. Distinguish label facts from general food-science knowledge. Do not diagnose or make medical claims. Never declare food safe to eat from a photograph. If the image is not a food label, say so in summary and set confidence to low. Do not invent sources or claim external verification. For nutrientInsights, explain what each meaningful declared nutrient does in the human body, potential evidence-supported contributions, and relevant considerations. Include amountFromLabel only when an exact amount and serving basis were extracted; otherwise say "Amount not established from this label". Do not imply that the product provides a meaningful amount merely because a nutrient is present. Explain what nutrients do not establish where useful. For ingredientEffects, explain the ingredient's role in the food separately from known body effects; many additives have a technological role and no meaningful nutritional contribution at typical food-use levels. Never claim an ingredient is beneficial or harmful without context, dose and evidence. If the amount of an ingredient is not declared, say so. Do not infer a dose from ingredient order. Include source name and URL only when you are genuinely confident the exact source supports the claim; never fabricate citations, URLs, study results or regulatory status. Use evidenceLevel cautiously and use uncertain when evidence or product-specific amount is insufficient. productAssessment must provide a concise desk-based fieldReview and foodditReview, balanced positives and considerations, and safetyStatus. Use insufficient_information whenever the complete product identity, label, quantities or relevant safety evidence are inadequate. "No major concern identified" is not certification and must not be used merely because no problem was found in a partial label. Never state that FOODDiT certifies a product as safe. Customer reviews are not to be generated; they are handled separately from verified review sources. safetyNote must state that the physical package and official instructions take priority.`;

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
    const ingredientResearch = await discoverIngredientResearch(result.ingredients);
    for (const item of result.ingredients) {
      const match = ingredientResearch.find((entry) => entry.ingredientName.toLowerCase() === String(item.name || "").toLowerCase());
      if (match) item.onlineResearch = match.research;
    }
    result.ingredientResearchSummary = {
      researched: ingredientResearch.length,
      source: "PubChem",
      note: "Only previously unrecognised ingredient names are checked. PubChem chemical records do not verify food-use functions, safety, permitted quantities, or regulatory status."
    };
    return new Response(JSON.stringify({ result }), { status: 200, headers });
  } catch (error) {
    console.error("FOODDiT analysis error:", error);
    return new Response(JSON.stringify({ error: "Analysis failed. Check your connection and try again." }), { status: 500, headers });
  }
});
