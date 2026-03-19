import express from "express";
import jwt from "jsonwebtoken";
import { User, ROLES } from "../models/User.js";
import { authRequired, permit } from "../middleware/auth.js";

const router = express.Router();

function signToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role, email: user.email, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

router.post("/register", async (req, res) => {
  const { name, email, password, department } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: "name, email and password are required" });
  }

  const existing = await User.findOne({ email });
  if (existing) {
    return res.status(409).json({ message: "Email already in use" });
  }

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({
    name,
    email,
    passwordHash,
    department: department || "General",
    role: ROLES.STAFF
  });

  const token = signToken(user);
  return res.status(201).json({ token, user });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });
  if (!user) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const valid = await user.verifyPassword(password);
  if (!valid) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const token = signToken(user);
  return res.json({ token, user });
});

router.get("/me", authRequired, async (req, res) => {
  const user = await User.findById(req.user.id).select("-passwordHash");
  return res.json({ user });
});

router.post("/users", authRequired, permit(ROLES.ADMIN), async (req, res) => {
  const { name, email, password, department, role } = req.body;

  if (!Object.values(ROLES).includes(role)) {
    return res.status(400).json({ message: "Invalid role" });
  }

  const existing = await User.findOne({ email });
  if (existing) {
    return res.status(409).json({ message: "Email already in use" });
  }

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({
    name,
    email,
    passwordHash,
    department,
    role
  });

  return res.status(201).json({ user });
});

router.get("/users", authRequired, permit(ROLES.ADMIN), async (_req, res) => {
  const users = await User.find().select("-passwordHash").sort({ createdAt: -1 });
  return res.json({ users });
});

router.get(
  "/case-managers",
  authRequired,
  permit(ROLES.SECRETARIAT, ROLES.ADMIN),
  async (_req, res) => {
    const users = await User.find({ role: ROLES.CASE_MANAGER, isActive: true })
      .select("name email role department")
      .sort({ name: 1 });

    return res.json({ users });
  }
);

export default router;
