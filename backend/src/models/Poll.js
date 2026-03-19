import mongoose from "mongoose";

const pollOptionSchema = new mongoose.Schema({
  text: { type: String, required: true },
  votes: { type: Number, default: 0 }
});

const pollSchema = new mongoose.Schema(
  {
    question: { type: String, required: true },
    options: { type: [pollOptionSchema], validate: (v) => v.length >= 2 },
    active: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
  },
  { timestamps: true }
);

export const Poll = mongoose.model("Poll", pollSchema);
