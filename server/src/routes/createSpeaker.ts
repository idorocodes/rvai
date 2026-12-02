import crypto from "node:crypto";
import { Router } from "express";
import type { Request, Response } from "express";
import { db } from "../db.js";

const LANGS = ["english", "pidgin", "yoruba"] as const;
type Language = (typeof LANGS)[number];

const sha256 = (s: string): string =>
  crypto.createHash("sha256").update(s).digest("hex");
const isLanguage = (l: unknown): l is Language => LANGS.includes(l as Language);
const fail = (res: Response, status: number, message: string) =>
  res.status(status).json({ error: { message } });


const createSpeakers = async (req: Request, res: Response) => {
  const { consentVersion, consent, languages } = req.body ?? {};

  const ok =
    consent?.adult === true &&
    consent?.recording === true &&
    consent?.research === true;
  if (!ok) return fail(res, 400, "All required permissions must be ticked.");
  if (typeof consentVersion !== "string" || !consentVersion)
    return fail(res, 400, "Missing consent version.");
  if (
    !Array.isArray(languages) ||
    languages.length === 0 ||
    !languages.every(isLanguage)
  )
    return fail(res, 400, "Choose at least one language.");

  const id = "spk_" + crypto.randomBytes(6).toString("hex");
  const token = crypto.randomBytes(32).toString("base64url");

  try {
    await db.query(
      `insert into speakers
         (id, token_hash, languages, consent_adult, consent_recording, consent_research, consent_cloning, consent_version)
       values ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [
        id,
        sha256(token),
        [...new Set(languages)],
        true,
        true,
        true,
        consent?.cloning === true,
        consentVersion,
      ],
    );
  } catch (err) {
    console.error("create speaker failed", err);
    return fail(res, 500, "Could not save your sign-up. Try again.");
  }

  res.status(201).json({ speakerId: id, token });
};


export default createSpeakers