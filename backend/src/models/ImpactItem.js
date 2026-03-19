import mongoose from "mongoose";

const impactItemSchema = new mongoose.Schema(
  {
    raisedIssue: { type: String, required: true },
    actionTaken: { type: String, required: true },
    changeOutcome: { type: String, required: true },
    department: { type: String, required: true },
    category: { type: String, required: true },
    publishedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
  },
  { timestamps: true }
);

export const ImpactItem = mongoose.model("ImpactItem", impactItemSchema);
