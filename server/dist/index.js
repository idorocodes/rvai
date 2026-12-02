import express from "express";
import dotenv from "dotenv";
import returnPrompts from "./routes/prompt.js";
import createSpeakers from "./routes/createSpeaker.js";
import cors from "cors";
import { requireSpeaker } from "./middleware.js";
import * as func from "./routes/getSpeakers.js";
import { admin } from "./routes/admi.js";
import { newClip } from "./routes/clip.js";
import { receiveAudio } from "./lib/upload.js";
dotenv.config();
const server = () => {
    const PORT = Number(process.env.PORT) || 3000;
    const app = express();
    app.use(express.json());
    app.use(cors());
    app.use(express.urlencoded({ extended: true }));
    app.get("/health", (_req, res) => {
        res.json({ ok: true, status: 200 });
    });
    app.get("/api/prompts", returnPrompts);
    app.post("/api/speakers", createSpeakers);
    app.get("/api/me", requireSpeaker, func.meFUnc);
    app.delete("api/me", requireSpeaker, func.delClip);
    app.delete("clips/:id", requireSpeaker, func.delCLip);
    app.post("/api/clips", requireSpeaker, receiveAudio, newClip);
    app.use('/api/admin', admin);
    app.listen(PORT, () => {
        console.log(`Server started and listening on http://localhost:${PORT}`);
    });
};
server();
