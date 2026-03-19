import mongoose from "mongoose";

export const CASE_STATUSES = [
  "New",
  "Assigned",
  "In Progress",
  "Pending",
  "Resolved",
  "Escalated"
];

const caseNoteSchema = new mongoose.Schema(
  {
    body: { type: String, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
  },
  { timestamps: true }
);

const caseSchema = new mongoose.Schema(
  {
    trackingId: { type: String, required: true, unique: true },
    category: {
      type: String,
      enum: ["Safety", "Policy", "Facilities", "HR", "Other"],
      required: true
    },
    department: { type: String, required: true },
    location: { type: String, required: true },
    severity: { type: String, enum: ["Low", "Medium", "High"], required: true },
    description: { type: String, required: true },
    anonymous: { type: Boolean, default: false },
    attachmentUrl: { type: String },
    status: { type: String, enum: CASE_STATUSES, default: "New" },
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    assignedAt: { type: Date },
    firstResponseAt: { type: Date },
    lastManagerReminderAt: { type: Date },
    escalatedAt: { type: Date },
    notes: [caseNoteSchema]
  },
  { timestamps: true }
);

export const Case = mongoose.model("Case", caseSchema);
