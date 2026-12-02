import { readFileSync } from "node:fs";
const isSupportedLanguage = (value) => value === "english" || value === "pidgin" || value === "yoruba";
const data = JSON.parse(readFileSync(new URL("../data/prompts.json", import.meta.url), "utf8"));
export const promptIds = new Set(Object.values(data)
    .flatMap((items) => items ?? [])
    .map((p) => p.id));
const returnPrompts = (req, res) => {
    const language = String(req.query.language ?? "").toLowerCase();
    if (!isSupportedLanguage(language)) {
        return res
            .status(400)
            .json({ error: { message: "Choose english, pidgin or yoruba." } });
    }
    const list = data[language] ?? [];
    const prompts = list.map((p) => ({ ...p, language }));
    return res.json({
        success: true,
        code: 200,
        prompts,
    });
};
export default returnPrompts;
