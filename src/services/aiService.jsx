const API_KEY = import.meta.env.VITE_AI_API_KEY;
const API_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = "gemma2-9b-it"; 

async function callAI(prompt, isJsonResponse = false) {
  if (!API_KEY) {
    throw new Error("API key is missing. Please check your .env file.");
  }

  const body = {
    messages: [{ role: "user", content: prompt }],
    model: MODEL,
  };

  if (isJsonResponse) {
    body.response_format = { type: "json_object" };
  }

  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(`AI API request failed: ${errorData.error.message}`);
  }

  const data = await response.json();
  const content = data.choices[0]?.message?.content || "";

  if (isJsonResponse) {
    try {
      return JSON.parse(content);
    } catch (e) {
      throw new Error("AI returned invalid JSON.");
    }
  }
  return content;
}

// --- SIMULATED DEDICATED TRANSLATION API ---
async function callDedicatedTranslationAPI(text, language) {
  const prompt = `You are a professional, native-speaking translator. Your task is to translate the following HTML content into fluent, natural-sounding ${language}. **Rules:** 1. **Preserve all HTML tags** and their structure exactly as they appear in the original text. Do not add, remove, or alter any tags. 2. Translate only the text content within the HTML tags. 3. Ensure the translation is contextually accurate and maintains the original tone. 4. The final output should be ONLY the translated HTML content, with no additional commentary. **Original HTML Content:**  ${text}
    `;
  return callAI(prompt);
}

// --- Main Service Functions ---

export const getAISummary = async (text) => {
  if (!text) return "";
  const prompt = `Summarize the following text in a single, concise sentence:\n\n${text}`;
  return callAI(prompt);
};

export const getAITags = async (text) => {
  if (!text) return [];
  // UPDATED: A simpler, more reliable prompt for generating tags.
  const prompt = `Based on the following text, provide 3 to 5 relevant tags. List them separated by commas, and nothing else. For example: technology, AI, javascript, web dev\n\n${text}`;
  try {
    const response = await callAI(prompt);
    // The response is now a simple string, so we split it into an array.
    return response
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
};

export const getGlossaryTerms = async (text) => {
  if (!text) return {};
  const prompt = `From the text below, identify up to 5 key technical terms or jargon. Return a JSON object where keys are the exact terms from the text and values are their brief, one-sentence definitions. Example: {"React": "A JavaScript library for building user interfaces."}\n\nText: "${text}"`;
  try {
    return await callAI(prompt, true);
  } catch {
    return {};
  }
};

export const checkGrammar = async (text) => {
  if (!text) return [];
  const prompt = `You are an expert English proofreader. Analyze the following text for **clear grammatical errors only**. **Do not** flag complex words, technical jargon, or proper nouns as errors. Return the result as a JSON object with an "errors" key, which is an array of objects. Each object must have an "error" key (the incorrect phrase) and a "correction" key (the suggested fix). If there are no errors, return an empty array. Example: {"errors": [{"error": "they is", "correction": "they are"}]}.\n\nText: "${text}"`;
  try {
    const result = await callAI(prompt, true);
    return result.errors || [];
  } catch {
    return [];
  }
};

export const getAIKeyPoints = async (text) => {
  if (!text) return [];
  const prompt = `Analyze the following text and extract the main key points. Return the result as a JSON object with a "points" key, which is an array of strings. Example: {"points": ["Point one.", "Point two."]}\n\nText: "${text}"`;
  try {
    const result = await callAI(prompt, true);
    return result.points || [];
  } catch {
    return [];
  }
};

export const translateText = async (text, language) => {
  if (!text || !language) return "";
  return callDedicatedTranslationAPI(text, language);
};
