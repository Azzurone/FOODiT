// FOODDiT Core v1 — deterministic, offline label-text analysis.
// This engine only interprets text supplied by the user or a future OCR layer.
// It does not infer missing label values or certify regulatory claims.

const INGREDIENT_FUNCTIONS = {
  "citric acid": "Acidity regulator; commonly used to control acidity.",
  "ascorbic acid": "Vitamin C; may also be used as an antioxidant.",
  "sodium bicarbonate": "Leavening agent and acidity regulator.",
  "sodium benzoate": "Preservative used to limit microbial growth in suitable foods.",
  "potassium sorbate": "Preservative used to inhibit moulds and yeasts.",
  "lecithin": "Emulsifier that helps ingredients such as oil and water remain mixed.",
  "xanthan gum": "Thickener and stabiliser.",
  "pectin": "Gelling agent and thickener.",
  "guar gum": "Thickener and stabiliser.",
  "mono- and diglycerides": "Emulsifiers that help fats and water mix.",
  "tbhq": "Antioxidant used to slow oxidation in fats and oils.",
  "bha": "Antioxidant used to slow oxidation in fats and oils.",
  "bht": "Antioxidant used to slow oxidation in fats and oils."
};

const ALLERGENS = [
  ["milk", /\bmilk\b|\bdairy\b|\bwhey\b|\bcasein\b/i],
  ["peanuts", /\bpeanut(s)?\b/i],
  ["tree nuts", /\b almond(s)?\b|\bcashew(s)?\b|\bwalnut(s)?\b|\bpistachio(s)?\b|\bhazelnut(s)?\b/i],
  ["soy", /\bsoy(a)?\b|\bsoya\b/i],
  ["wheat / gluten-containing cereals", /\bwheat\b|\bbarley\b|\brye\b|\bgluten\b/i],
  ["egg", /\begg(s)?\b|\balbumin\b/i],
  ["fish", /\bfish\b/i],
  ["crustaceans", /\bshrimp\b|\bprawn(s)?\b|\bcrab\b|\blobster\b/i],
  ["sesame", /\bsesame\b/i],
  ["mustard", /\bmustard\b/i],
  ["sulphites", /\bsulphite(s)?\b|\bsulfite(s)?\b/i]
];

const NUTRIENTS = [
  ["Energy", /^(energy|calories|kcal|kj)\b/i],
  ["Protein", /^protein\b/i],
  ["Carbohydrate", /^(carbohydrate|carbs?)\b/i],
  ["Total sugars", /^(total )?sugars?\b/i],
  ["Added sugars", /^added sugars?\b/i],
  ["Total fat", /^(total )?fat\b/i],
  ["Saturated fat", /^saturated fat\b/i],
  ["Trans fat", /^trans fat\b/i],
  ["Fibre", /^(dietary )?fib(re|er)\b/i],
  ["Sodium", /^sodium\b/i],
  ["Salt", /^salt\b/i]
];

function unique(values) {
  return [...new Set(values.map(v => v.trim()).filter(Boolean))];
}

function parseNutrition(lines) {
  const found = [];
  const findNutrient = (line) => {
    const cleaned = line.replace(/[•|]/g, " ").replace(/[:：]/g, " ").trim();
    return NUTRIENTS.find(([, pattern]) => pattern.test(cleaned));
  };
  const valuePattern = /[-+]?[0-9]+(?:[.,][0-9]+)?\s*(?:kcal|kJ|mg|µg|mcg|ppm|g|%)?(?:\s*\/\s*100\s*(?:g|gm|ml))?/gi;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    const nutrient = findNutrient(line);
    if (!nutrient) continue;
    const labelMatch = line.match(/^(?:total\s+)?(?:dietary\s+)?(?:energy|calories|kcal|kj|protein|carbohydrate|carbs?|sugars?|fat|saturated fat|trans fat|fibre|fiber|sodium|salt)\b/i);
    if (!labelMatch) continue;
    const inlineValue = line.slice(labelMatch[0].length).replace(/^\s*[:：-]?\s*/, "");
    const collected = [];
    if (inlineValue) collected.push(inlineValue);
    for (let j = i + 1; j < Math.min(lines.length, i + 4); j++) {
      if (findNutrient(lines[j])) break;
      if (/^(nutrition|nutrition information|nutrition parameters?|per 100g|per serving|%\s*rda)/i.test(lines[j].trim())) continue;
      if (/[-+]?\d/.test(lines[j])) collected.push(lines[j].trim());
      else if (collected.length) break;
    }
    const values = collected.join(" ").match(valuePattern) || [];
    if (!values.length) continue;
    const distinct = values.slice(0, 3).map(v => v.trim());
    const basis = distinct.length > 1
      ? "Multiple figures appear in sequence (possibly per 100 g, per serving and/or %RDA); verify against the original panel."
      : /100\s*(?:g|gm|ml)/i.test(distinct[0]) ? "Per 100 g/ml as printed" : "Serving basis not reliably identified";
    found.push({ nutrient: nutrient[0], value: distinct.join(" · "), basis });
  }
  return found;
}

export function analyseLabelText(input) {
  const raw = String(input || "").replace(/\r/g, "");
  const lines = raw.split("\n").map(line => line.trim()).filter(Boolean);
  if (lines.length < 2 || raw.trim().length < 20) {
    throw new Error("Add more of the printed label text. Include the ingredients and nutrition panel where possible.");
  }

  const lower = raw.toLowerCase();
  const ingredientLine = lines.find(line => /ingredients?\s*[:：]/i.test(line));
  const compositionIndex = lines.findIndex(line => /\b(composition|contains)\b/i.test(line) && !/nutrition/i.test(line));
  const ingredientText = ingredientLine ? ingredientLine.replace(/^.*?ingredients?\s*[:：]/i, "") : "";
  let ingredientNames = ingredientText
    ? unique(ingredientText.split(/[,;•]/).map(x => x.replace(/\([^)]*\)/g, "").trim()).filter(x => x.length > 1 && x.length < 90))
    : [];
  if (!ingredientNames.length && compositionIndex >= 0) {
    const stopIndex = lines.findIndex((line, index) => index > compositionIndex && /nutrition\s*(information|parameters?)|per\s+100\s*g/i.test(line));
    const rows = lines.slice(compositionIndex + 1, stopIndex < 0 ? Math.min(lines.length, compositionIndex + 12) : stopIndex);
    ingredientNames = unique(rows
      .filter(line => !/^(common name|quantity|each\s+100\s*gms?\.?|composition)$/i.test(line.trim()))
      .map(line => line.replace(/\b\d+(?:[.,]\d+)?\s*(?:g|mg|%|ppm)\b.*$/i, "").replace(/^[-•\s]+/, "").trim())
      .filter(line => line.length > 1 && line.length < 70 && !/^\d/.test(line) && !/^(common name|quantity|each|contains)$/i.test(line)));
  }

  const ingredients = ingredientNames.map(name => {
    const key = name.toLowerCase().replace(/\s*\(.*$/, "").trim();
    const known = Object.keys(INGREDIENT_FUNCTIONS).find(k => key === k || key.includes(k));
    return {
      name,
      purpose: known ? INGREDIENT_FUNCTIONS[known] : "Function not identified by the current FOODDiT Core knowledge set.",
      evidenceNote: known ? "General ingredient-function reference; this does not establish the ingredient's effect in this particular product." : "No verified function match is available in this local knowledge set."
    };
  });

  const nutrition = parseNutrition(lines);
  const allergenMatches = ALLERGENS.filter(([, pattern]) => pattern.test(raw)).map(([name]) => name);
  const precautionaryStatements = unique(
    (raw.match(/(?:may contain|made in a facility that also handles|produced in a facility that handles)\s*[:：]?\s*[^\n.;]+/gi) || [])
  );
  const storageInstructions = lines.filter(line => /store|storage|refrigerat|keep in a cool|keep frozen|once opened|consume within/i.test(line)).join(" ");
  const dateInformation = lines.filter(line => /best before|use by|expiry|expiration|mfg\.? date|manufactur(ed|ing) date|packed on|batch no|lot no/i.test(line));
  const productName = lines.find(line => !/^(ingredients?|nutrition|nutritional information|allergen|storage|manufactured|mfg|best before|use by)\b/i.test(line)) || "Unidentified product";
  const sectionCount = [ingredientLine || (ingredientNames.length ? "composition" : ""), nutrition.length ? "nutrition" : "", allergenMatches.length || precautionaryStatements.length ? "allergen" : "", storageInstructions, dateInformation.length ? "dates" : ""].filter(Boolean).length;
  const confidence = sectionCount >= 4 ? "medium" : sectionCount >= 2 ? "low" : "low";
  const missing = [];
  if (!ingredientLine && !ingredientNames.length) missing.push("Ingredients/composition section was not identified in the supplied text.");
  if (!nutrition.length) missing.push("No recognised nutrition values were identified.");
  if (!allergenMatches.length && !precautionaryStatements.length) missing.push("No allergen declaration was identified; this does not mean the product is allergen-free.");
  if (!storageInstructions) missing.push("No storage instruction was identified.");
  if (!dateInformation.length) missing.push("No printed date or batch information was identified.");

  return {
    productName,
    engine: 'FOODDiT Core v1 · offline',
    extractionConfidence: confidence,
    summary: "FOODDiT Core analysed supplied label text locally. Results are limited to the text provided; check the original package for omissions or OCR/transcription errors.",
    ingredients,
    nutrition,
    allergens: allergenMatches,
    precautionaryStatements,
    storageInstructions: storageInstructions || "Not identified in supplied text.",
    dateInformation,
    unclearOrMissing: missing,
    safetyNote: "This is a text-reading aid, not a food-safety determination. Check the physical package and official instructions. An unlisted allergen or missing date in this report is not proof of absence."
  };
}
