const express = require("express");
const Task = require("../models/Task");
const TaskComment = require("../models/TaskComment");
const Project = require("../models/Project");
const ActivityLog = require("../models/ActivityLog");
const User = require("../models/User");
const { protect } = require("../middleware/auth.middleware");
const sendEmail = require("../utils/sendEmail");

const router = express.Router();

const normalizeAssigneeIds = (assigneeIds, assigneeId) => {
  const ids = Array.isArray(assigneeIds)
    ? assigneeIds
    : assigneeId
      ? [assigneeId]
      : [];
  return [...new Set(ids.filter(Boolean).map(String))];
};

const isProjectAssignee = (project, userId) =>
  project.lead.toString() === userId ||
  project.members.some((memberId) => memberId.toString() === userId);

router.get("/", protect, async (req, res) => {
  try {
    const filter = {};
    if (req.query.projectId) {
      filter.project = req.query.projectId;
    } else if (req.user.role !== "ADMIN") {
      const userProjects = await Project.find({
        $or: [{ lead: req.user._id }, { members: req.user._id }],
      }).select("_id lead");
      const leadIds = userProjects
        .filter((p) => p.lead.toString() === req.user._id.toString())
        .map((p) => p._id);
      const memberIds = userProjects
        .filter((p) => p.lead.toString() !== req.user._id.toString())
        .map((p) => p._id);
      filter.$or = [
        { project: { $in: leadIds } },
        { project: { $in: memberIds }, assignee: req.user._id },
      ];
    }
    const tasks = await Task.find(filter)
      .populate("project", "name code lead")
      .populate("assignee", "name email")
      .sort({ createdAt: -1 });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get("/:id", protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate("project", "name code lead members")
      .populate("assignee", "name email")
      .populate("createdBy", "name");
    if (!task) return res.status(404).json({ message: "Task not found" });

    const comments = await TaskComment.find({ task: task._id })
      .populate("user", "name email")
      .sort({ createdAt: 1 });
    const history = await ActivityLog.find({ task: task._id })
      .populate("actor", "name")
      .sort({ createdAt: -1 });
    res.json({ task, comments, history });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post("/", protect, async (req, res) => {
  try {
    const {
      title,
      description,
      projectId,
      assigneeIds,
      assigneeId,
      priority,
      dueDate,
    } = req.body;
    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json({ message: "Project not found" });
    const selectedAssigneeIds = normalizeAssigneeIds(assigneeIds, assigneeId);
    if (selectedAssigneeIds.length === 0) {
      return res.status(400).json({ message: "Select at least one assignee" });
    }
    if (selectedAssigneeIds.some((id) => !isProjectAssignee(project, id))) {
      return res
        .status(400)
        .json({ message: "Assignees must belong to the project" });
    }

    const isAdmin = req.user.role === "ADMIN";
    const isLead = project.lead.toString() === req.user._id.toString();
    if (!isAdmin && !isLead)
      return res
        .status(403)
        .json({ message: "Only Admin or Lead can create tasks" });

    const task = await Task.create({
      title: title.trim(),
      description: description?.trim() || "",
      project: projectId,
      assignee: selectedAssigneeIds,
      createdBy: req.user._id,
      priority: priority || "MEDIUM",
      status: "PENDING",
      dueDate,
    });
    await ActivityLog.create({
      project: project._id,
      task: task._id,
      actor: req.user._id,
      action: "TASK_CREATED",
      details: `Created task "${task.title}"`,
    });

    const assignedUsers = await User.find({
      _id: { $in: selectedAssigneeIds },
    });
    for (const assignee of assignedUsers) {
      if (
        assignee._id.toString() !== req.user._id.toString() &&
        assignee.email
      ) {
        try {
          await sendEmail({
            to: assignee.email,
            subject: `New Task Assigned : ${task.title}`,
            html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>New Task Assigned</title>
</head>

<body style="
  margin: 0;
  padding: 0;
  background-color: #f4f6fa;
  font-family: Arial, Helvetica, sans-serif;
  color: #333333;
">

  <table width="100%" cellpadding="0" cellspacing="0"
    style="background-color: #f4f6fa; padding: 40px 15px;">

    <tr>
      <td align="center">

        <!-- Main Container -->
        <table width="600" cellpadding="0" cellspacing="0"
          style="
            max-width: 600px;
            width: 100%;
            background-color: #ffffff;
            border-radius: 10px;
            overflow: hidden;
          ">

          <!-- Header -->
          <tr>
            <td style="
              background-color: #263c75;
              padding: 30px 35px;
              text-align: center;
            ">
              <h1 style="
                margin: 0;
                color: #ffffff;
                font-size: 25px;
                font-weight: 700;
                letter-spacing: 1px;
              ">
                TASK TRACKER
              </h1>

              <p style="
                margin: 8px 0 0;
                color: #dbe5ff;
                font-size: 13px;
              ">
                Stay organized. Stay productive.
              </p>
            </td>
          </tr>

          <!-- Email Content -->
          <tr>
            <td style="padding: 35px;">

              <h2 style="
                margin: 0 0 15px;
                color: #263c75;
                font-size: 22px;
              ">
                Hi ${assignee.name},
              </h2>

              <p style="
                font-size: 15px;
                line-height: 1.7;
                color: #555555;
                margin: 0 0 25px;
              ">
                <strong style="color: #263c75;">
                  ${req.user.name}
                </strong>
                has assigned you a new task.
                Here are the task details:
              </p>

              <!-- Task Details Card -->
              <table width="100%" cellpadding="0" cellspacing="0"
                style="
                  background-color: #f8f9fc;
                  border: 1px solid #e5e9f2;
                  border-radius: 8px;
                ">

                <tr>
                  <td style="padding: 22px;">

                    <p style="
                      margin: 0 0 8px;
                      color: #8992a5;
                      font-size: 12px;
                      text-transform: uppercase;
                      letter-spacing: 1px;
                    ">
                      TASK DETAILS
                    </p>

                    <h3 style="
                      margin: 0 0 22px;
                      color: #263c75;
                      font-size: 20px;
                    ">
                      ${task.title}
                    </h3>

                    <table width="100%" cellpadding="0" cellspacing="0">

                      <!-- Assigned By -->
                      <tr>
                        <td style="
                          padding: 12px 0;
                          border-top: 1px solid #e5e9f2;
                          color: #666666;
                          font-size: 14px;
                        ">
                          <strong>Assigned By</strong>
                        </td>

                        <td align="right" style="
                          padding: 12px 0;
                          border-top: 1px solid #e5e9f2;
                          color: #263c75;
                          font-size: 14px;
                          font-weight: bold;
                        ">
                          ${req.user.name}
                        </td>
                      </tr>

                      <!-- Priority -->
                      <tr>
                        <td style="
                          padding: 12px 0;
                          border-top: 1px solid #e5e9f2;
                          color: #666666;
                          font-size: 14px;
                        ">
                          <strong>Priority</strong>
                        </td>

                        <td align="right" style="
                          padding: 12px 0;
                          border-top: 1px solid #e5e9f2;
                        ">
                          <span style="
                            display: inline-block;
                            background-color: #e8edff;
                            color: #354f9c;
                            padding: 6px 12px;
                            border-radius: 20px;
                            font-size: 12px;
                            font-weight: bold;
                          ">
                            ${task.priority || "MEDIUM"}
                          </span>
                        </td>
                      </tr>

                      <!-- Due Date -->
                      <tr>
                        <td style="
                          padding: 12px 0;
                          border-top: 1px solid #e5e9f2;
                          color: #666666;
                          font-size: 14px;
                        ">
                          <strong>Due Date</strong>
                        </td>

                        <td align="right" style="
                          padding: 12px 0;
                          border-top: 1px solid #e5e9f2;
                          color: #263c75;
                          font-size: 14px;
                          font-weight: bold;
                        ">
                          ${new Date(task.dueDate).toLocaleDateString()}
                        </td>
                      </tr>

                    </table>

                  </td>
                </tr>
              </table>

              <!-- Dashboard Message -->
              <p style="
                margin: 28px 0 20px;
                color: #555555;
                font-size: 14px;
                line-height: 1.6;
                text-align: center;
              ">
                Please review your assigned task and
                make sure to complete it before the deadline.
              </p>

              <!-- Dashboard Button -->
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center">
                    <a href="${process.env.CLIENT_URL}"
                      style="
                        display: inline-block;
                        background-color: #263c75;
                        color: #ffffff;
                        text-decoration: none;
                        padding: 14px 32px;
                        border-radius: 6px;
                        font-size: 14px;
                        font-weight: bold;
                      ">
                      View My Dashboard
                    </a>
                  </td>
                </tr>
              </table>

              <p style="
                margin: 28px 0 0;
                color: #777777;
                font-size: 13px;
                line-height: 1.6;
              ">
                Stay focused and keep up the great work!
              </p>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="
              background-color: #f0f2f7;
              padding: 25px 30px;
              text-align: center;
              border-top: 1px solid #e5e9f2;
            ">

              <p style="
                margin: 0 0 8px;
                color: #263c75;
                font-size: 14px;
                font-weight: bold;
              ">
                Task Tracker
              </p>

              <p style="
                margin: 0 0 10px;
                color: #888888;
                font-size: 12px;
                line-height: 1.6;
              ">
                This is an automated notification.
                Please do not reply to this email.
              </p>

              <p style="
                margin: 0;
                color: #a0a6b2;
                font-size: 11px;
              ">
                &copy; ${new Date().getFullYear()} Task Tracker.
                All rights reserved.
              </p>

            </td>
          </tr>

        </table>
        <!-- End Main Container -->

      </td>
    </tr>
  </table>

</body>
</html>
`,
          });
        } catch (emailErr) {
          console.error("Task assigned email failed:", emailErr.message);
        }
      }
    }

    res.status(201).json(task);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.patch("/:id", protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id).populate("project");
    if (!task) return res.status(404).json({ message: "Task not found" });

    const isAdmin = req.user.role === "ADMIN";
    const isLead = task.project.lead.toString() === req.user._id.toString();
    if (!isAdmin && !isLead) {
      return res
        .status(403)
        .json({ message: "Only Admin or Project Lead can edit task details" });
    }

    const previousAssigneeIds = task.assignee.map((assigneeId) =>
      assigneeId.toString(),
    );
    const { title, description, assigneeIds, assigneeId, priority, dueDate } =
      req.body;
    const selectedAssigneeIds =
      assigneeIds !== undefined || assigneeId !== undefined
        ? normalizeAssigneeIds(assigneeIds, assigneeId)
        : undefined;
    if (selectedAssigneeIds && selectedAssigneeIds.length === 0) {
      return res.status(400).json({ message: "Select at least one assignee" });
    }
    if (
      selectedAssigneeIds?.some((id) => !isProjectAssignee(task.project, id))
    ) {
      return res
        .status(400)
        .json({ message: "Assignees must belong to the project" });
    }
    if (title !== undefined) task.title = title.trim();
    if (description !== undefined) task.description = description.trim();
    if (selectedAssigneeIds) task.assignee = selectedAssigneeIds;
    if (priority !== undefined) task.priority = priority;
    if (dueDate !== undefined) task.dueDate = dueDate;

    await task.save();

    await ActivityLog.create({
      project: task.project._id,
      task: task._id,
      actor: req.user._id,
      action: "TASK_UPDATED",
      details: `Updated task details for "${task.title}"`,
    });

    if (selectedAssigneeIds) {
      const newAssignees = selectedAssigneeIds.filter(
        (id) =>
          !previousAssigneeIds.includes(id) && id !== req.user._id.toString(),
      );
      const assignedUsers = await User.find({ _id: { $in: newAssignees } });
      for (const newAssignee of assignedUsers) {
        if (newAssignee.email) {
          try {
            await sendEmail({
              to: newAssignee.email,
              subject: `Task Assigned to You: ${task.title}`,
              html: `
              <h3>Hi ${newAssignee.name},</h3>
              <p><strong>${req.user.name}</strong> assigned you a task:</p>
              <ul>
                <li><strong>Task:</strong> ${task.title}</li>
                <li><strong>Priority:</strong> ${task.priority}</li>
                <li><strong>Due Date:</strong> ${new Date(task.dueDate).toLocaleDateString()}</li>
              </ul>
            `,
            });
          } catch (emailErr) {
            console.error("Task reassignment email failed:", emailErr.message);
          }
        }
      }
    }

    res.json(task);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.patch("/:id/status", protect, async (req, res) => {
  try {
    const { status } = req.body;
    const task = await Task.findById(req.params.id).populate("project");
    if (!task) return res.status(404).json({ message: "Task not found" });

    const uid = req.user._id.toString();
    const isAdmin = req.user.role === "ADMIN";
    const isLead = task.project.lead.toString() === uid;
    const isAssignee = task.assignee.some(
      (assigneeId) => assigneeId.toString() === uid,
    );

    if (!isAdmin && !isLead && !isAssignee)
      return res.status(403).json({ message: "Not authorized" });
    if (!["PENDING", "IN_PROGRESS", "COMPLETED"].includes(status)) {
      return res.status(400).json({ message: "Invalid task status" });
    }
    if (status === "COMPLETED" && !isAdmin && !isLead) {
      return res
        .status(403)
        .json({ message: "Only Lead or Admin can mark Completed" });
    }

    const oldStatus = task.status;
    task.status = status;
    await task.save();

    await ActivityLog.create({
      project: task.project._id,
      task: task._id,
      actor: req.user._id,
      action: "STATUS_CHANGED",
      details: `Moved "${task.title}" from ${oldStatus} to ${status}`,
    });

    // Email the person who assigned the task (createdBy), unless they changed the status themselves
    if (task.createdBy && task.createdBy.toString() !== uid) {
      try {
        const assigner = await User.findById(task.createdBy);
        if (assigner?.email) {
          await sendEmail({
            to: assigner.email,
            subject: `Task Status Updated: ${task.title}`,
            html: `
              <h3>Hi ${assigner.name},</h3>
              <p><strong>${req.user.name}</strong> updated the status of a task you assigned:</p>
              <ul>
                <li><strong>Task:</strong> ${task.title}</li>
                <li><strong>Status:</strong> ${oldStatus} &rarr; <strong>${status}</strong></li>
              </ul>
            `,
          });
        }
      } catch (emailErr) {
        console.error("Status change email failed:", emailErr.message);
      }
    }

    res.json(task);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post("/:id/comments", protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });

    const comment = await TaskComment.create({
      task: task._id,
      user: req.user._id,
      message: req.body.message.trim(),
    });
    await ActivityLog.create({
      project: task.project,
      task: task._id,
      actor: req.user._id,
      action: "COMMENT_ADDED",
      details: `Commented on "${task.title}"`,
    });
    const populated = await TaskComment.findById(comment._id).populate(
      "user",
      "name email",
    );
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
