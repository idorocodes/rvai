import { readFileSync } from "node:fs";
import { Request, Response } from "express";
import { Prompt } from "../types.js"; 

type SupportedLanguage = 'english' | 'pidgin' | 'yoruba'
type RawPrompt = Omit<Prompt, "language">;
type PromptFile = Partial<Record<SupportedLanguage, RawPrompt[]>>;

const isSupportedLanguage = (value: string): value is SupportedLanguage =>
  value === "english" || value === "pidgin" || value === "yoruba";

const data = JSON.parse(
  readFileSync(new URL("../data/prompts.json", import.meta.url), "utf8"),
) as PromptFile;

export const promptIds = new Set(
  Object.values(data)
    .flatMap((items) => items ?? [])
    .map((p) => p.id),
);

const returnPrompts = (req: Request, res: Response) => {
  const language = String(req.query.language ?? "").toLowerCase();

  if (!isSupportedLanguage(language)) {
    return res
      .status(400)
      .json({ error: { message: "Choose english, pidgin or yoruba." } });
  }

  const list = data[language] ?? [];
  const prompts: Prompt[] = list.map((p) => ({ ...p, language }));

  return res.json({
    success: true,
    code: 200,
    prompts,
  });
};

export default returnPrompts;