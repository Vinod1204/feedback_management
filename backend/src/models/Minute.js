import mongoose from "mongoose";

const minuteSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    meetingDate: { type: Date, required: true },
    fileUrl: { type: String, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
  },
  { timestamps: true }
);

export const Minute = mongoose.model("Minute", minuteSchema);
