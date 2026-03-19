import express from "express";
import { Poll } from "../models/Poll.js";
import { Vote } from "../models/Vote.js";
import { authRequired, permit } from "../middleware/auth.js";
import { ROLES } from "../models/User.js";

const router = express.Router();

router.post("/", authRequired, permit(ROLES.SECRETARIAT, ROLES.ADMIN), async (req, res) => {
  const { question, options } = req.body;

  if (!question || !Array.isArray(options) || options.length < 2) {
    return res.status(400).json({ message: "Question and at least two options are required" });
  }

  const poll = await Poll.create({
    question,
    options: options.map((text) => ({ text })),
    createdBy: req.user.id
  });

  return res.status(201).json({ poll });
});

router.get("/", authRequired, async (req, res) => {
  const polls = await Poll.find().sort({ createdAt: -1 });
  const voted = await Vote.find({ user: req.user.id }).select("poll");
  const votedSet = new Set(voted.map((v) => String(v.poll)));

  const withVoteInfo = polls.map((poll) => ({
    ...poll.toObject(),
    hasVoted: votedSet.has(String(poll._id))
  }));

  return res.json({ polls: withVoteInfo });
});

router.post("/:id/vote", authRequired, async (req, res) => {
  const optionIndex = Number(req.body.optionIndex);

  const poll = await Poll.findById(req.params.id);
  if (!poll || !poll.active) {
    return res.status(404).json({ message: "Poll not found" });
  }

  if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex >= poll.options.length) {
    return res.status(400).json({ message: "Invalid option index" });
  }

  try {
    await Vote.create({ poll: poll._id, user: req.user.id, optionIndex });

    await Poll.updateOne(
      { _id: poll._id },
      { $inc: { [`options.${optionIndex}.votes`]: 1 } }
    );

    const updatedPoll = await Poll.findById(poll._id);
    return res.json({ poll: updatedPoll });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({ message: "You already voted on this poll" });
    }

    return res.status(500).json({ message: "Vote failed", error: error.message });
  }
});

router.patch("/:id/close", authRequired, permit(ROLES.SECRETARIAT, ROLES.ADMIN), async (req, res) => {
  const poll = await Poll.findByIdAndUpdate(req.params.id, { active: false }, { new: true });
  if (!poll) {
    return res.status(404).json({ message: "Poll not found" });
  }

  return res.json({ poll });
});

export default router;
