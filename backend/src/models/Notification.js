import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    caseRef: { type: mongoose.Schema.Types.ObjectId, ref: "Case" },
    type: {
      type: String,
      enum: ["reminder", "escalation", "info"],
      required: true
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    readAt: { type: Date }
  },
  { timestamps: true }
);

export const Notification = mongoose.model("Notification", notificationSchema);
