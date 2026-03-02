// src/testOpenAI.ts
import { generateInsights } from "./ai/aiHelper";

(async () => {
  const text = await generateInsights("Say hello in JSON");
  console.log(text);
})();