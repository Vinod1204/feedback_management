import express from "express";
import { Digest } from "../models/Digest.js";
import { ImpactItem } from "../models/ImpactItem.js";
import { Minute } from "../models/Minute.js";
import { authRequired, permit } from "../middleware/auth.js";
import { upload } from "../config/upload.js";
import { ROLES } from "../models/User.js";

const router = express.Router();

router.get("/digests", authRequired, async (_req, res) => {
  const digests = await Digest.find().sort({ createdAt: -1 });
  return res.json({ digests });
});

router.post("/digests", authRequired, permit(ROLES.SECRETARIAT, ROLES.ADMIN), async (req, res) => {
  const { title, summary, quarter } = req.body;
  const digest = await Digest.create({ title, summary, quarter, publishedBy: req.user.id });
  return res.status(201).json({ digest });
});

router.get("/impacts", authRequired, async (_req, res) => {
  const items = await ImpactItem.find().sort({ createdAt: -1 });
  return res.json({ impacts: items });
});

router.post("/impacts", authRequired, permit(ROLES.SECRETARIAT, ROLES.ADMIN), async (req, res) => {
  const { raisedIssue, actionTaken, changeOutcome, department, category } = req.body;
  const impact = await ImpactItem.create({
    raisedIssue,
    actionTaken,
    changeOutcome,
    department,
    category,
    publishedBy: req.user.id
  });

  return res.status(201).json({ impact });
});

router.get("/minutes", authRequired, async (req, res) => {
  const q = req.query.search ? String(req.query.search) : "";

  const filter = q
    ? { title: { $regex: q, $options: "i" } }
    : {};

  const minutes = await Minute.find(filter).sort({ meetingDate: -1 });
  return res.json({ minutes });
});

router.post(
  "/minutes",
  authRequired,
  permit(ROLES.SECRETARIAT, ROLES.ADMIN),
  upload.single("file"),
  async (req, res) => {
    const { title, meetingDate } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: "PDF file is required" });
    }

    if (req.file.mimetype !== "application/pdf") {
      return res.status(400).json({ message: "Only PDF files are allowed for minutes" });
    }

    const minute = await Minute.create({
      title,
      meetingDate,
      fileUrl: `/uploads/${req.file.filename}`,
      uploadedBy: req.user.id
    });

    return res.status(201).json({ minute });
  }
);

export default router;
