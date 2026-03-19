import express from "express";
import { CASE_STATUSES, Case } from "../models/Case.js";
import { ROLES, User } from "../models/User.js";
import { authRequired, permit } from "../middleware/auth.js";
import { upload } from "../config/upload.js";
import { generateTrackingId } from "../utils/trackingId.js";

const router = express.Router();

function withAnonymousMask(caseItem, requesterRole) {
  const plain = caseItem.toObject ? caseItem.toObject() : caseItem;
  if (plain.anonymous && requesterRole !== ROLES.ADMIN) {
    plain.submittedBy = null;
  }
  return plain;
}

router.post("/", authRequired, upload.single("attachment"), async (req, res) => {
  const { category, department, location, severity, description, anonymous } = req.body;

  if (!category || !department || !location || !severity || !description) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  const trackingId = await generateTrackingId();
  const fileUrl = req.file ? `/uploads/${req.file.filename}` : undefined;

  const created = await Case.create({
    trackingId,
    category,
    department,
    location,
    severity,
    description,
    anonymous: anonymous === "true" || anonymous === true,
    attachmentUrl: fileUrl,
    submittedBy: req.user.id
  });

  return res.status(201).json({ case: created });
});

router.get("/", authRequired, async (req, res) => {
  const role = req.user.role;
  let query = {};

  if (role === ROLES.STAFF) {
    query = { submittedBy: req.user.id };
  } else if (role === ROLES.CASE_MANAGER) {
    query = { assignedTo: req.user.id };
  }

  const items = await Case.find(query)
    .populate("assignedTo", "name email")
    .populate("submittedBy", "name email")
    .sort({ createdAt: -1 });

  return res.json({
    cases: items.map((item) => withAnonymousMask(item, req.user.role))
  });
});

router.get("/track/:trackingId", authRequired, async (req, res) => {
  const item = await Case.findOne({ trackingId: req.params.trackingId })
    .populate("assignedTo", "name email")
    .populate("submittedBy", "name email");

  if (!item) {
    return res.status(404).json({ message: "Case not found" });
  }

  if (req.user.role === ROLES.STAFF && String(item.submittedBy?._id) !== req.user.id) {
    return res.status(403).json({ message: "Forbidden" });
  }

  return res.json({ case: withAnonymousMask(item, req.user.role) });
});

router.patch("/:id/assign", authRequired, permit(ROLES.SECRETARIAT, ROLES.ADMIN), async (req, res) => {
  const { caseManagerId } = req.body;

  const manager = await User.findById(caseManagerId);
  if (!manager || manager.role !== ROLES.CASE_MANAGER) {
    return res.status(400).json({ message: "Invalid Case Manager" });
  }

  const updated = await Case.findByIdAndUpdate(
    req.params.id,
    {
      assignedTo: caseManagerId,
      assignedBy: req.user.id,
      assignedAt: new Date(),
      status: "Assigned"
    },
    { new: true }
  ).populate("assignedTo", "name email");

  if (!updated) {
    return res.status(404).json({ message: "Case not found" });
  }

  return res.json({ case: updated });
});

router.patch("/:id/status", authRequired, async (req, res) => {
  const { status } = req.body;

  if (!CASE_STATUSES.includes(status)) {
    return res.status(400).json({ message: "Invalid status value" });
  }

  const item = await Case.findById(req.params.id);

  if (!item) {
    return res.status(404).json({ message: "Case not found" });
  }

  const isManager = req.user.role === ROLES.CASE_MANAGER && String(item.assignedTo) === req.user.id;
  const canManage = [ROLES.SECRETARIAT, ROLES.ADMIN].includes(req.user.role) || isManager;

  if (!canManage) {
    return res.status(403).json({ message: "Forbidden" });
  }

  item.status = status;

  if (isManager && !item.firstResponseAt) {
    item.firstResponseAt = new Date();
  }

  await item.save();

  return res.json({ case: item });
});

router.post("/:id/notes", authRequired, async (req, res) => {
  const { body } = req.body;
  const item = await Case.findById(req.params.id);

  if (!item) {
    return res.status(404).json({ message: "Case not found" });
  }

  const isManager = req.user.role === ROLES.CASE_MANAGER && String(item.assignedTo) === req.user.id;
  const canComment = [ROLES.SECRETARIAT, ROLES.ADMIN].includes(req.user.role) || isManager;

  if (!canComment) {
    return res.status(403).json({ message: "Forbidden" });
  }

  item.notes.push({ body, createdBy: req.user.id });
  if (isManager && !item.firstResponseAt) {
    item.firstResponseAt = new Date();
  }

  await item.save();
  const reloaded = await Case.findById(item._id).populate("notes.createdBy", "name role");

  return res.json({ case: reloaded });
});

export default router;
