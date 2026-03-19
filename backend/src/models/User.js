import mongoose from "mongoose";
import bcrypt from "bcryptjs";

export const ROLES = {
  STAFF: "staff",
  SECRETARIAT: "secretariat",
  CASE_MANAGER: "case_manager",
  ADMIN: "admin"
};

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    department: { type: String, default: "General" },
    role: {
      type: String,
      enum: Object.values(ROLES),
      default: ROLES.STAFF
    },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

userSchema.methods.verifyPassword = function verifyPassword(password) {
  return bcrypt.compare(password, this.passwordHash);
};

userSchema.statics.hashPassword = function hashPassword(password) {
  return bcrypt.hash(password, 10);
};

export const User = mongoose.model("User", userSchema);
