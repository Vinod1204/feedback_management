"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { API_BASE, apiRequest, AppUser } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type CaseItem = {
  _id: string;
  trackingId: string;
  category: string;
  department: string;
  location: string;
  severity: string;
  description: string;
  anonymous: boolean;
  attachmentUrl?: string;
  status: string;
  notes: Array<{ body: string; createdAt: string; createdBy?: { name?: string } }>;
  assignedTo?: { _id: string; name: string; email: string };
  createdAt: string;
};

type Poll = {
  _id: string;
  question: string;
  options: Array<{ text: string; votes: number }>;
  active: boolean;
  hasVoted?: boolean;
};

type Digest = { _id: string; title: string; summary: string; quarter: string; createdAt: string };
type Impact = { _id: string; raisedIssue: string; actionTaken: string; changeOutcome: string; department: string; category: string };
type Minute = { _id: string; title: string; meetingDate: string; fileUrl: string };

type Analytics = {
  byStatus: Array<{ _id: string; count: number }>;
  byCategory: Array<{ _id: string; count: number }>;
  byDepartment: Array<{ _id: string; count: number }>;
  openByDepartment: Array<{ _id: string; count: number }>;
  hotspots: Array<{ _id: { department: string; category: string }; count: number }>;
};

const CASE_STATUSES = ["Assigned", "In Progress", "Pending", "Resolved"];
const STATUS_COLORS = ["#0d5c63", "#e67e22", "#7c3aed", "#15803d", "#dc2626", "#334155"];

export default function HomePage() {
  const [token, setToken] = useState("");
  const [user, setUser] = useState(null as AppUser | null);
  const [cases, setCases] = useState([] as CaseItem[]);
  const [polls, setPolls] = useState([] as Poll[]);
  const [digests, setDigests] = useState([] as Digest[]);
  const [impacts, setImpacts] = useState([] as Impact[]);
  const [minutes, setMinutes] = useState([] as Minute[]);
  const [analytics, setAnalytics] = useState(null as Analytics | null);
  const [caseManagers, setCaseManagers] = useState([] as AppUser[]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [minuteSearch, setMinuteSearch] = useState("");

  useEffect(() => {
    const cachedToken = localStorage.getItem("token");
    const cachedUser = localStorage.getItem("user");

    if (cachedToken && cachedUser) {
      setToken(cachedToken);
      setUser(JSON.parse(cachedUser));
    }
  }, []);

  const canSeeAnalytics = user?.role === "secretariat" || user?.role === "admin";
  const canManageHub = user?.role === "secretariat" || user?.role === "admin";
  const canCreatePolls = user?.role === "secretariat" || user?.role === "admin";
  const canAssign = user?.role === "secretariat" || user?.role === "admin";

  async function refreshAll(nextToken = token, nextUser = user) {
    if (!nextToken || !nextUser) return;

    const canSeeAnalyticsForUser =
      nextUser.role === "secretariat" || nextUser.role === "admin";
    const canAssignForUser =
      nextUser.role === "secretariat" || nextUser.role === "admin";

    try {
      const [{ cases }, { polls }, { digests }, { impacts }, { minutes }] = await Promise.all([
        apiRequest<{ cases: CaseItem[] }>("/cases", {}, nextToken),
        apiRequest<{ polls: Poll[] }>("/polls", {}, nextToken),
        apiRequest<{ digests: Digest[] }>("/hub/digests", {}, nextToken),
        apiRequest<{ impacts: Impact[] }>("/hub/impacts", {}, nextToken),
        apiRequest<{ minutes: Minute[] }>(`/hub/minutes${minuteSearch ? `?search=${encodeURIComponent(minuteSearch)}` : ""}`, {}, nextToken)
      ]);

      setCases(cases);
      setPolls(polls);
      setDigests(digests);
      setImpacts(impacts);
      setMinutes(minutes);

      if (canSeeAnalyticsForUser) {
        const data = await apiRequest<Analytics>("/analytics/overview", {}, nextToken);
        setAnalytics(data);
      }

      if (canAssignForUser) {
        const data = await apiRequest<{ users: AppUser[] }>("/auth/case-managers", {}, nextToken);
        setCaseManagers(data.users);
      }
    } catch (error) {
      setMsg((error as Error).message);
    }
  }

  useEffect(() => {
    refreshAll();
  }, [token, user?.role, minuteSearch]);

  async function onRegister(e: any) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);

    setBusy(true);
    setMsg("");

    try {
      const response = await apiRequest<{ token: string; user: AppUser }>("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: form.get("name"),
          email: form.get("email"),
          password: form.get("password"),
          department: form.get("department")
        })
      });

      setToken(response.token);
      setUser(response.user);
      localStorage.setItem("token", response.token);
      localStorage.setItem("user", JSON.stringify(response.user));
    } catch (error) {
      setMsg((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function onLogin(e: any) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);

    setBusy(true);
    setMsg("");

    try {
      const response = await apiRequest<{ token: string; user: AppUser }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: form.get("email"),
          password: form.get("password")
        })
      });

      setToken(response.token);
      setUser(response.user);
      localStorage.setItem("token", response.token);
      localStorage.setItem("user", JSON.stringify(response.user));
    } catch (error) {
      setMsg((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function submitCase(e: any) {
    e.preventDefault();
    if (!token) return;

    const form = new FormData(e.currentTarget);

    try {
      await apiRequest<{ case: CaseItem }>(
        "/cases",
        {
          method: "POST",
          body: form
        },
        token,
        true
      );
      setMsg("Case submitted successfully");
      e.currentTarget.reset();
      await refreshAll();
    } catch (error) {
      setMsg((error as Error).message);
    }
  }

  async function assignCase(caseId: string, caseManagerId: string) {
    try {
      await apiRequest(
        `/cases/${caseId}/assign`,
        {
          method: "PATCH",
          body: JSON.stringify({ caseManagerId })
        },
        token
      );
      await refreshAll();
    } catch (error) {
      setMsg((error as Error).message);
    }
  }

  async function updateCaseStatus(caseId: string, status: string) {
    try {
      await apiRequest(
        `/cases/${caseId}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status })
        },
        token
      );
      await refreshAll();
    } catch (error) {
      setMsg((error as Error).message);
    }
  }

  async function addCaseNote(caseId: string, body: string) {
    if (!body.trim()) return;

    try {
      await apiRequest(
        `/cases/${caseId}/notes`,
        {
          method: "POST",
          body: JSON.stringify({ body })
        },
        token
      );
      await refreshAll();
    } catch (error) {
      setMsg((error as Error).message);
    }
  }

  async function createPoll(e: any) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const optionsRaw = String(form.get("options") || "");
    const options = optionsRaw
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      await apiRequest(
        "/polls",
        {
          method: "POST",
          body: JSON.stringify({
            question: form.get("question"),
            options
          })
        },
        token
      );

      setMsg("Poll created");
      e.currentTarget.reset();
      await refreshAll();
    } catch (error) {
      setMsg((error as Error).message);
    }
  }

  async function vote(pollId: string, optionIndex: number) {
    try {
      await apiRequest(
        `/polls/${pollId}/vote`,
        {
          method: "POST",
          body: JSON.stringify({ optionIndex })
        },
        token
      );
      await refreshAll();
    } catch (error) {
      setMsg((error as Error).message);
    }
  }

  async function createDigest(e: any) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);

    try {
      await apiRequest(
        "/hub/digests",
        {
          method: "POST",
          body: JSON.stringify({
            title: form.get("title"),
            summary: form.get("summary"),
            quarter: form.get("quarter")
          })
        },
        token
      );
      e.currentTarget.reset();
      await refreshAll();
    } catch (error) {
      setMsg((error as Error).message);
    }
  }

  async function createImpact(e: any) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);

    try {
      await apiRequest(
        "/hub/impacts",
        {
          method: "POST",
          body: JSON.stringify({
            raisedIssue: form.get("raisedIssue"),
            actionTaken: form.get("actionTaken"),
            changeOutcome: form.get("changeOutcome"),
            department: form.get("department"),
            category: form.get("category")
          })
        },
        token
      );
      e.currentTarget.reset();
      await refreshAll();
    } catch (error) {
      setMsg((error as Error).message);
    }
  }

  async function uploadMinute(e: any) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);

    try {
      await apiRequest(
        "/hub/minutes",
        {
          method: "POST",
          body: form
        },
        token,
        true
      );
      e.currentTarget.reset();
      await refreshAll();
    } catch (error) {
      setMsg((error as Error).message);
    }
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken("");
    setUser(null);
    setCases([]);
    setPolls([]);
    setAnalytics(null);
  }

  const openCasesByDept = useMemo(() => {
    if (!analytics) return [];
    return analytics.openByDepartment.map((i: { _id: string; count: number }) => ({
      department: i._id,
      count: i.count
    }));
  }, [analytics]);

  if (!user) {
    return (
      <main className="mx-auto grid min-h-screen max-w-6xl grid-cols-1 gap-6 p-6 md:grid-cols-2">
        <motion.section
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="rounded-2xl border border-stone-300 bg-white/90 p-6"
        >
          <h1 className="font-display text-3xl text-brand">Feedback and Complaint Platform</h1>
          <p className="mt-3 text-sm text-stone-700">
            Raise issues safely, track progress with a unique ID, vote in polls, and view transparent impact updates.
          </p>
          <ul className="mt-6 list-disc space-y-2 pl-5 text-sm text-stone-700">
            <li>Unique case tracking with assignment to Case Managers</li>
            <li>Automatic escalation after 7 working days of no response</li>
            <li>Public impact hub with digests, actions, and minutes archive</li>
            <li>Department hotspot analytics for proactive management</li>
          </ul>
        </motion.section>

        <div className="space-y-4">
          <Card>
            <h2 className="mb-4 text-xl font-semibold">Register as Staff</h2>
            <form className="space-y-3" onSubmit={onRegister}>
              <Input name="name" placeholder="Full name" required />
              <Input name="email" type="email" placeholder="Email" required />
              <Input name="department" placeholder="Department" required />
              <Input name="password" type="password" placeholder="Password" required />
              <Button disabled={busy} type="submit">Create Account</Button>
            </form>
          </Card>

          <Card>
            <h2 className="mb-4 text-xl font-semibold">Login</h2>
            <form className="space-y-3" onSubmit={onLogin}>
              <Input name="email" type="email" placeholder="Email" required />
              <Input name="password" type="password" placeholder="Password" required />
              <Button disabled={busy} type="submit">Sign In</Button>
            </form>
          </Card>

          {msg && <p className="text-sm text-red-600">{msg}</p>}
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 p-6">
      <div className="flex flex-col justify-between gap-2 rounded-2xl border border-stone-300 bg-white/90 p-4 md:flex-row md:items-center">
        <div>
          <h1 className="font-display text-2xl text-brand">Internal Feedback Hub</h1>
          <p className="text-sm text-stone-700">
            Signed in as {user.name} ({user.role.replace("_", " ")})
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => refreshAll()}>Refresh</Button>
          <Button variant="danger" onClick={logout}>Logout</Button>
        </div>
      </div>

      {msg && <p className="rounded-md bg-amber-100 p-2 text-sm text-amber-800">{msg}</p>}

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-lg font-semibold">Submit Feedback / Complaint</h2>
          <form className="space-y-3" onSubmit={submitCase}>
            <select name="category" className="w-full rounded-md border border-stone-300 bg-white p-2 text-sm" required>
              <option value="">Category</option>
              <option>Safety</option>
              <option>Policy</option>
              <option>Facilities</option>
              <option>HR</option>
              <option>Other</option>
            </select>
            <Input name="department" placeholder="Department" required />
            <Input name="location" placeholder="Location" required />
            <select name="severity" className="w-full rounded-md border border-stone-300 bg-white p-2 text-sm" required>
              <option value="">Severity</option>
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
            </select>
            <Textarea name="description" placeholder="Describe the issue" required />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="anonymous" value="true" /> Submit anonymously
            </label>
            <Input type="file" name="attachment" accept=".pdf,.png,.jpg,.jpeg" />
            <Button type="submit">Submit Case</Button>
          </form>
        </Card>

        <Card>
          <h2 className="mb-3 text-lg font-semibold">Polling</h2>
          <div className="space-y-4">
            {polls.map((poll) => (
              <div key={poll._id} className="rounded-lg border border-stone-200 p-3">
                <p className="font-medium">{poll.question}</p>
                <div className="mt-2 space-y-2">
                  {poll.options.map((option, index) => (
                    <div key={`${poll._id}-${index}`} className="flex items-center justify-between gap-2">
                      <span className="text-sm">{option.text}</span>
                      {!poll.hasVoted && poll.active ? (
                        <Button className="px-2 py-1 text-xs" onClick={() => vote(poll._id, index)}>
                          Vote
                        </Button>
                      ) : (
                        <span className="text-xs text-stone-600">{option.votes} votes</span>
                      )}
                    </div>
                  ))}
                </div>
                {poll.hasVoted && (
                  <div className="mt-3 h-40">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={poll.options.map((o) => ({ name: o.text, votes: o.votes }))}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" hide />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="votes" fill="#0d5c63" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            ))}
          </div>

          {canCreatePolls && (
            <form className="mt-4 space-y-2 border-t border-stone-200 pt-4" onSubmit={createPoll}>
              <p className="font-medium">Create Poll</p>
              <Input name="question" placeholder="Question" required />
              <Textarea name="options" placeholder="One option per line" required />
              <Button type="submit">Create Poll</Button>
            </form>
          )}
        </Card>
      </section>

      <Card>
        <h2 className="mb-3 text-lg font-semibold">Case Inbox</h2>
        <div className="space-y-3">
          {cases.map((item) => (
            <div key={item._id} className="rounded-lg border border-stone-200 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">{item.trackingId} - {item.category} - {item.status}</p>
                <span className="text-xs text-stone-500">{new Date(item.createdAt).toLocaleString()}</span>
              </div>
              <p className="mt-1 text-sm text-stone-700">{item.description}</p>
              <p className="mt-1 text-xs text-stone-600">{item.department} | {item.location} | {item.severity}</p>

              {item.attachmentUrl && (
                <a
                  className="mt-2 block text-sm text-brand underline"
                  href={`${API_BASE.replace("/api", "")}${item.attachmentUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View attachment
                </a>
              )}

              {canAssign && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <select
                    className="rounded-md border border-stone-300 bg-white p-2 text-sm"
                    onChange={(e: any) => {
                      if (e.target.value) assignCase(item._id, e.target.value);
                    }}
                    defaultValue=""
                  >
                    <option value="">Assign Case Manager</option>
                    {caseManagers.map((manager) => (
                      <option key={manager._id} value={manager._id}>
                        {manager.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {(user.role === "case_manager" || canAssign) && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {CASE_STATUSES.map((status) => (
                    <Button key={`${item._id}-${status}`} variant="outline" onClick={() => updateCaseStatus(item._id, status)}>
                      {status}
                    </Button>
                  ))}
                </div>
              )}

              {(user.role === "case_manager" || canAssign) && (
                <CaseNoteForm onSubmit={(body) => addCaseNote(item._id, body)} />
              )}

              <div className="mt-2 space-y-1">
                {item.notes.map((note, index) => (
                  <p key={`${item._id}-note-${index}`} className="text-xs text-stone-700">
                    {note.createdBy?.name || "Manager"}: {note.body}
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-lg font-semibold">Quarterly Digest</h2>
          <div className="space-y-2">
            {digests.map((d) => (
              <div key={d._id} className="rounded-lg border border-stone-200 p-3">
                <p className="font-medium">{d.title} ({d.quarter})</p>
                <p className="text-sm text-stone-700">{d.summary}</p>
              </div>
            ))}
          </div>

          {canManageHub && (
            <form className="mt-4 space-y-2 border-t border-stone-200 pt-4" onSubmit={createDigest}>
              <p className="font-medium">Publish Digest</p>
              <Input name="title" placeholder="Title" required />
              <Input name="quarter" placeholder="Quarter e.g. 2026-Q1" required />
              <Textarea name="summary" placeholder="Summary" required />
              <Button type="submit">Publish</Button>
            </form>
          )}
        </Card>

        <Card>
          <h2 className="mb-3 text-lg font-semibold">Impact Tracking</h2>
          <div className="max-h-72 overflow-auto rounded-lg border border-stone-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-100">
                <tr>
                  <th className="p-2">Raised</th>
                  <th className="p-2">Action</th>
                  <th className="p-2">Change</th>
                </tr>
              </thead>
              <tbody>
                {impacts.map((i) => (
                  <tr key={i._id} className="border-t border-stone-200">
                    <td className="p-2">{i.raisedIssue}</td>
                    <td className="p-2">{i.actionTaken}</td>
                    <td className="p-2">{i.changeOutcome}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {canManageHub && (
            <form className="mt-4 space-y-2 border-t border-stone-200 pt-4" onSubmit={createImpact}>
              <p className="font-medium">Add Impact Row</p>
              <Input name="raisedIssue" placeholder="What was raised" required />
              <Input name="actionTaken" placeholder="Action taken" required />
              <Input name="changeOutcome" placeholder="What changed" required />
              <Input name="department" placeholder="Department" required />
              <Input name="category" placeholder="Category" required />
              <Button type="submit">Add</Button>
            </form>
          )}
        </Card>
      </section>

      <Card>
        <h2 className="mb-3 text-lg font-semibold">Minutes Archive</h2>
        <Input placeholder="Search by title" value={minuteSearch} onChange={(e: any) => setMinuteSearch(e.target.value)} />
        <div className="mt-3 space-y-2">
          {minutes.map((m) => (
            <a
              key={m._id}
              className="block rounded-lg border border-stone-200 p-2 text-sm text-brand underline"
              href={`${API_BASE.replace("/api", "")}${m.fileUrl}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {m.title} - {new Date(m.meetingDate).toLocaleDateString()}
            </a>
          ))}
        </div>

        {canManageHub && (
          <form className="mt-4 space-y-2 border-t border-stone-200 pt-4" onSubmit={uploadMinute}>
            <p className="font-medium">Upload Minutes PDF</p>
            <Input name="title" placeholder="Meeting title" required />
            <Input name="meetingDate" type="date" required />
            <Input name="file" type="file" accept="application/pdf" required />
            <Button type="submit">Upload</Button>
          </form>
        )}
      </Card>

      {canSeeAnalytics && analytics && (
        <section className="grid gap-4 lg:grid-cols-2">
          <Card>
            <h2 className="mb-3 text-lg font-semibold">Open Cases by Department</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={openCasesByDept}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="department" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#e67e22" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <h2 className="mb-3 text-lg font-semibold">Case Distribution by Status</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={analytics.byStatus.map((s) => ({ name: s._id, value: s.count }))} dataKey="value" nameKey="name" outerRadius={90}>
                    {analytics.byStatus.map((entry, index) => (
                      <Cell key={`cell-${entry._id}`} fill={STATUS_COLORS[index % STATUS_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="lg:col-span-2">
            <h2 className="mb-2 text-lg font-semibold">Hotspot Flags</h2>
            {analytics.hotspots.length === 0 ? (
              <p className="text-sm text-green-700">No current hotspot above threshold.</p>
            ) : (
              <ul className="space-y-1 text-sm text-red-700">
                {analytics.hotspots.map((h, idx) => (
                  <li key={`${h._id.department}-${h._id.category}-${idx}`}>
                    {h._id.department} / {h._id.category}: {h.count} open cases
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>
      )}
    </main>
  );
}

function CaseNoteForm({ onSubmit }: { onSubmit: (body: string) => void }) {
  const [text, setText] = useState("");

  return (
    <form
      className="mt-3 flex gap-2"
      onSubmit={(e: any) => {
        e.preventDefault();
        onSubmit(text);
        setText("");
      }}
    >
      <Input value={text} onChange={(e: any) => setText(e.target.value)} placeholder="Add response / note" />
      <Button type="submit">Post</Button>
    </form>
  );
}
