import mongoose from "mongoose";

const digestSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    summary: { type: String, required: true },
    quarter: { type: String, required: true },
    publishedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
  },
  { timestamps: true }
);

export const Digest = mongoose.model("Digest", digestSchema);
