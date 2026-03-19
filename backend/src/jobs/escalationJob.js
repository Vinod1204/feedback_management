import cron from "node-cron";
import { Case } from "../models/Case.js";
import { Notification } from "../models/Notification.js";
import { ROLES, User } from "../models/User.js";
import { countWorkingDays } from "../utils/workingDays.js";

export function startEscalationJob() {
  cron.schedule("0 9 * * 1-5", async () => {
    const now = new Date();
    const candidates = await Case.find({
      status: { $in: ["Assigned", "In Progress"] },
      assignedAt: { $exists: true },
      firstResponseAt: { $exists: false }
    });

    for (const c of candidates) {
      const age = countWorkingDays(c.assignedAt, now);

      if (age >= 7) {
        const managementUsers = await User.find({
          role: { $in: [ROLES.SECRETARIAT, ROLES.ADMIN] },
          isActive: true
        }).select("_id");

        if (c.assignedTo) {
          await Notification.create({
            recipient: c.assignedTo,
            caseRef: c._id,
            type: "reminder",
            title: "Case response overdue",
            message: `Case ${c.trackingId} exceeded 7 working days without a response.`
          });
        }

        if (managementUsers.length > 0) {
          await Notification.insertMany(
            managementUsers.map((u) => ({
              recipient: u._id,
              caseRef: c._id,
              type: "escalation",
              title: "Case escalated",
              message: `Case ${c.trackingId} has been escalated due to no Case Manager response in 7 working days.`
            }))
          );
        }

        c.status = "Escalated";
        c.lastManagerReminderAt = now;
        c.escalatedAt = now;
        await c.save();
      }
    }

    if (candidates.length > 0) {
      console.log(`Escalation job evaluated ${candidates.length} case(s)`);
    }
  });
}
