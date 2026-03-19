import express from "express";
import { Case } from "../models/Case.js";
import { authRequired, permit } from "../middleware/auth.js";
import { ROLES } from "../models/User.js";

const router = express.Router();

router.get("/overview", authRequired, permit(ROLES.SECRETARIAT, ROLES.ADMIN), async (_req, res) => {
  const [byStatus, byCategory, byDepartment, openByDepartment, hotspots] = await Promise.all([
    Case.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]),
    Case.aggregate([
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]),
    Case.aggregate([
      { $group: { _id: "$department", count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]),
    Case.aggregate([
      { $match: { status: { $nin: ["Resolved"] } } },
      { $group: { _id: "$department", count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]),
    Case.aggregate([
      { $match: { status: { $nin: ["Resolved"] } } },
      {
        $group: {
          _id: { department: "$department", category: "$category" },
          count: { $sum: 1 }
        }
      },
      { $match: { count: { $gte: 5 } } },
      { $sort: { count: -1 } }
    ])
  ]);

  return res.json({
    byStatus,
    byCategory,
    byDepartment,
    openByDepartment,
    hotspots
  });
});

export default router;
