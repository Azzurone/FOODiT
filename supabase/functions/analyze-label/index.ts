import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};


const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const CACHE_TTL_DAYS = 90;

function normalizeIngredient(name: string) {
  return String(name || "").normalize("NFKC").toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, " ").replace(/\s+/g, " ").slice(0, 120);
}

async function readIngredientCache(key: string) {
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) return null;
  try {
    const url = SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/ingredient_knowledge?normalized_name=eq." + encodeURIComponent(key) + "&select=knowledge,sources,updated_at,expires_at&limit=1";
    const response = await fetch(url, { headers: { apikey: SERVICE_ROLE_KEY, Authorization: "Bearer " + SERVICE_ROLE_KEY } });
    if (!response.ok) return null;
    const rows = await response.json();
    const row = rows?.[0];
    if (!row || (row.expires_at && new Date(row.expires_at).getTime() < Date.now())) return null;
    return { ...(row.knowledge || {}), sources: row.sources || [], cached: true, cachedAt: row.updated_at };
  } catch { return null; }
}

async function writeIngredientCache(key: string, name: string, knowledge: any) {
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY || !knowledge) return false;
  try {
    const now = new Date();
    const expires = new Date(now.getTime() + CACHE_TTL_DAYS * 86400000);
    const response = await fetch(SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/ingredient_knowledge?on_conflict=normalized_name", {
      method: "POST",
      headers: { apikey: SERVICE_ROLE_KEY, Authorization: "Bearer " + SERVICE_ROLE_KEY, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({ normalized_name: key, display_name: name, knowledge, sources: knowledge.sources || [], updated_at: now.toISOString(), expires_at: expires.toISOString() })
    });
    return response.ok;
  } catch (error) { console.error("Ingredient cache write failed:", error); return false; }
}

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


async function researchIngredient(name: string) {
  const clean = String(name || "").trim().replace(/\s+/g, " ").slice(0, 100);
  const key = normalizeIngredient(clean);
  if (!key || key.length < 2) return null;
  const cached = await readIngredientCache(key);
  if (cached) return cached;

  const sources: any[] = [];
  const knowledge: any = { status: "partial", ingredientName: clean, chemicalIdentity: null, taxonomy: null, limitation: "External reference data describes ingredient identity or taxonomy; it does not by itself establish the quantity in this product, an individual's response, or product safety.", sources };

  // PubChem contributes chemical identity only, never a food-safety verdict.
  try {
    const url = "https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/" + encodeURIComponent(clean) + "/property/MolecularFormula,MolecularWeight,IUPACName/JSON";
    const response = await fetch(url, { signal: AbortSignal.timeout(6500), headers: { Accept: "application/json" } });
    if (response.ok) {
      const data = await response.json();
      const p = data?.PropertyTable?.Properties?.[0];
      if (p?.CID) {
        knowledge.chemicalIdentity = { cid: p.CID, molecularFormula: p.MolecularFormula || null, molecularWeight: p.MolecularWeight ?? null, iupacName: p.IUPACName || null };
        sources.push({ name: "PubChem", url: "https://pubchem.ncbi.nlm.nih.gov/compound/" + p.CID, type: "chemical_identity" });
      }
    }
  } catch (error) { console.warn("PubChem lookup unavailable:", error); }

  // USDA FoodData Central: composition data for matching reference foods.
  // Requires the server-side USDA_FDC_API_KEY secret; never expose it to the client.
  try {
    const fdcKey = Deno.env.get("USDA_FDC_API_KEY");
    if (fdcKey) {
      const url = "https://api.nal.usda.gov/fdc/v1/foods/search?api_key=" + encodeURIComponent(fdcKey) + "&query=" + encodeURIComponent(clean) + "&pageSize=5";
      const response = await fetch(url, { signal: AbortSignal.timeout(7000), headers: { Accept: "application/json" } });
      if (response.ok) {
        const data = await response.json();
        const foods = Array.isArray(data?.foods) ? data.foods : [];
        const exact = foods.find((food: any) => normalizeIngredient(food.description || "") === key);
        const chosen = exact || foods[0];
        if (chosen) {
          knowledge.foodComposition = {
            fdcId: chosen.fdcId,
            description: chosen.description || null,
            dataType: chosen.dataType || null,
            brandOwner: chosen.brandOwner || null,
            nutrients: (chosen.foodNutrients || []).slice(0, 40).map((n: any) => ({ name: n.nutrientName || n.name || null, amount: n.value ?? n.amount ?? null, unit: n.unitName || n.unit || null })).filter((n: any) => n.name)
          };
          sources.push({ name: "USDA FoodData Central", url: "https://fdc.nal.usda.gov/food-details/" + chosen.fdcId + "/nutrients", type: "food_composition", license: "CC0 1.0" });
        }
      }
    }
  } catch (error) { console.warn("USDA FoodData Central lookup unavailable:", error); }

  // Open Food Facts taxonomy contributes ingredient names, synonyms and taxonomy descriptions.
  try {
    const suggestUrl = "https://world.openfoodfacts.org/api/v3/taxonomy_suggestions?tagtype=ingredients&string=" + encodeURIComponent(clean) + "&lc=en&get_synonyms=1";
    const response = await fetch(suggestUrl, { signal: AbortSignal.timeout(6500), headers: { Accept: "application/json", "User-Agent": "FOODDiT/1.0 (ingredient knowledge lookup)" } });
    if (response.ok) {
      const data = await response.json();
      const candidates = Array.isArray(data?.suggestions) ? data.suggestions : Array.isArray(data) ? data : [];
      const exact = candidates.find((x: any) => normalizeIngredient(typeof x === "string" ? x : (x?.value || x?.id || x?.name || "")) === key) || candidates[0];
      if (exact) {
        knowledge.taxonomy = typeof exact === "string" ? { label: exact } : { label: exact.value || exact.name || exact.id || clean, id: exact.id || null, description: exact.description || null, synonyms: exact.synonyms || [] };
        sources.push({ name: "Open Food Facts ingredient taxonomy", url: "https://world.openfoodfacts.org/", type: "ingredient_taxonomy" });
      }
    }
  } catch (error) { console.warn("Open Food Facts taxonomy lookup unavailable:", error); }

  // Official regulatory/scientific portals are linked for transparent follow-up.
  // These are NOT parsed permissions or a substitute for the underlying documents.
  knowledge.regulatoryReferences = [
    { name: "EFSA OpenFoodTox 3.0", status: "official_dataset_portal", url: "https://www.efsa.europa.eu/en/data-report/chemical-hazards-database-openfoodtox", coverage: "Substance characterisation, study results, reference points and toxicological reference values.", limitation: "EFSA currently distributes OpenFoodTox 3.0 as downloadable Excel/IUCLID datasets and dashboards; this integration does not yet ingest or query those files directly." },
    { name: "Codex GSFA Online", status: "official_search_portal", url: "https://www.fao.org/fao-who-codexalimentarius/codex-texts/dbs/gsfa/en/", coverage: "Additive provisions by additive, INS number, functional class and food category.", limitation: "Codex provisions are category- and condition-specific. A portal link is not confirmation that an additive is permitted in this product or in India." },
    { name: "JECFA additive specifications", status: "official_search_portal", url: "https://www.fao.org/food/food-safety-quality/scientific-advice/jecfa/jecfa-additives/en/", coverage: "Specifications for food additives evaluated by JECFA.", limitation: "Specifications and toxicological evaluations do not establish product dose or national permission." },
    { name: "FSSAI Food Products Standards and Food Additives Compendium", status: "official_india_regulatory_portal", url: "https://fssai.gov.in/food-law/regulations/compendium/food-products-standards", coverage: "Indian food-category standards and food-additive provisions, including consolidated chapters and amendments.", limitation: "The compendium itself says it is a ready-reference and not a legal document; original Gazette notifications prevail. No automated category-specific permission determination is made here." }
  ];

  if (sources.length || knowledge.regulatoryReferences.length) {
    knowledge.status = sources.length ? "matched" : "reference_portals_only";
    knowledge.persisted = await writeIngredientCache(key, clean, knowledge);
  } else {
    knowledge.status = "unavailable";
    knowledge.note = "No matching structured record was returned by the connected lookup sources. Official reference portals are listed separately where relevant. This is not evidence that the ingredient is unsafe or does not exist.";
    knowledge.persisted = false;
  }
  return knowledge;
}

async function discoverIngredientResearch(ingredients: any[]) {
  const candidates = ingredients
    .filter((item) => item && typeof item.name === "string")
    .slice(0, 30);
  return await Promise.all(candidates.map(async (item) => ({
    ingredientName: item.name,
    research: await researchIngredient(item.name)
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
      source: "FOODDiT Ingredient Knowledge Cache",
      note: "Ingredient reference records are cached on the FOODDiT server and reused across later scans. External records describe identity or taxonomy; they do not establish dose, individual effects, or product safety."
    };
    return new Response(JSON.stringify({ result }), { status: 200, headers });
  } catch (error) {
    console.error("FOODDiT analysis error:", error);
    return new Response(JSON.stringify({ error: "Analysis failed. Check your connection and try again." }), { status: 500, headers });
  }
});
