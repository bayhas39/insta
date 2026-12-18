"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Clock, Video, CheckCircle, XCircle, AlertCircle, RefreshCw } from "lucide-react";

interface Schedule {
  id: string;
  videoFilename: string;
  caption: string | null;
  scheduledAt: string;
  status: string;
  publishedAt: string | null;
  errorMessage: string | null;
  retryCount: number;
}

interface Account {
  id: string;
  instagramId: string;
  username: string;
}

export default function DashboardPage() {
  const [account, setAccount] = useState<Account | null>(null);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form state
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [caption, setCaption] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");

  useEffect(() => {
    loadSession();
  }, []);

  const loadSession = async () => {
    try {
      const res = await fetch("/api/auth/me", {
        headers: { Accept: "application/json" },
      });
      if (res.ok) {
        const data = await res.json();
        setAccount(data);
        setSchedules(data.schedules || []);
      } else if (res.status === 401) {
        window.location.href = "/login";
      }
    } catch (err) {
      console.error("Session load error:", err);
    } finally {
      setLoading(false);
    }
  };

  const loadSchedules = useCallback(async () => {
    try {
      const res = await fetch("/api/schedules", {
        headers: { Accept: "application/json" },
      });
      if (res.ok) {
        const data = await res.json();
        setSchedules(data);
      }
    } catch (err) {
      console.error("Load schedules error:", err);
    }
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setVideoFile(file);
    setError(null);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoFile) {
      setError("Please select a video file");
      return;
    }
    if (!scheduledAt) {
      setError("Please select a date and time");
      return;
    }

    setCreating(true);
    setError(null);

    const formData = new FormData();
    formData.append("video", videoFile);
    formData.append("caption", caption);
    formData.append("scheduledAt", scheduledAt);

    try {
      const res = await fetch("/api/schedules", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Failed to create schedule");
      }

      const newSchedule = await res.json();
      setSchedules((prev) => [newSchedule, ...prev]);
      setVideoFile(null);
      setCaption("");
      setScheduledAt("");
      setSuccess("Schedule created successfully!");
      setTimeout(() => setSuccess(null), 4000);
    } catch (err: any) {
      setError(err.message || "Failed to create schedule");
    } finally {
      setCreating(false);
    }
  };

  const handleCancel = async (id: string) => {
    if (!window.confirm("Cancel this scheduled video?")) return;

    try {
      const res = await fetch(`/api/schedules/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setSchedules((prev) => prev.filter((s) => s.id !== id));
        setSuccess("Schedule cancelled");
        setTimeout(() => setSuccess(null), 3000);
      }
    } catch (err) {
      setError("Failed to cancel schedule");
    }
  };

  const handlePublish = async (id: string) => {
    setUploading(true);
    try {
      const res = await fetch("/api/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scheduleId: id }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Publish failed");
      }
      setSuccess("Published successfully!");
      await loadSchedules();
      setTimeout(() => setSuccess(null), 4000);
    } catch (err: any) {
      setError(err.message || "Publish failed");
    } finally {
      setUploading(false);
    }
  };

  const statusColor = (status: string) => {
    switch (status) {
      case "published": return "bg-green-100 text-green-800";
      case "pending": return "bg-blue-100 text-blue-800";
      case "failed": return "bg-red-100 text-red-800";
      case "cancelled": return "bg-gray-100 text-gray-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const statusIcon = (status: string) => {
    switch (status) {
      case "published": return <CheckCircle className="w-5 h-5 text-green-500" />;
      case "pending": return <Clock className="w-5 h-5 text-blue-500" />;
      case "failed": return <AlertCircle className="w-5 h-5 text-red-500" />;
      default: return <XCircle className="w-5 h-5 text-gray-500" />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center">
          <RefreshCw className="w-8 h-8 animate-spin text-indigo-600 mb-2" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!account) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-gray-600">Not logged in. Redirecting...</p>
        </div>
      </div>
    );
  }

  const minDateTime = new Date().toISOString().slice(0, 16);

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-3">
              <Video className="w-6 h-6 text-indigo-600" />
              <span className="font-bold text-xl text-gray-900">InstaScheduler</span>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <span className="font-medium">{account.username}</span>
                <span className="w-1 h-1 bg-green-500 rounded-full" />
              </div>
              <button
                onClick={() => {
                  fetch("/api/auth/logout", { method: "POST" }).then(() => {
                    window.location.href = "/login";
                  });
                }}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
              >
                Log out
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        {error && (
          <div className="mb-6 p-4 rounded-md bg-red-50 text-sm text-red-700 border border-red-200">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-6 p-4 rounded-md bg-green-50 text-sm text-green-700 border border-green-200">
            {success}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Create Schedule Form */}
          <div className="lg:col-span-1">
            <div className="bg-white shadow rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Plus className="w-5 h-5 text-indigo-600" />
                Schedule New Video
              </h3>

              <form onSubmit={handleCreate} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Video File (MP4/MOV)
                  </label>
                  <input
                    type="file"
                    accept="video/mp4,video/quicktime,video/x-msvideo"
                    onChange={handleFileChange}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                  />
                  {videoFile && (
                    <p className="text-xs text-gray-500 mt-1">
                      {videoFile.name} ({(videoFile.size / 1024 / 1024).toFixed(2)} MB)
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Caption
                  </label>
                  <textarea
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    rows={3}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-500 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    placeholder="Write a caption..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Schedule Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                    min={minDateTime}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  />
                </div>

                <p className="text-xs text-gray-500">
                  Note: The video must be at a publicly accessible URL for Instagram to fetch it.
                </p>

                <button
                  type="submit"
                  disabled={creating || !videoFile || !scheduledAt}
                  className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {creating ? "Scheduling..." : "Schedule Video"}
                </button>
              </form>
            </div>
          </div>

          {/* Schedule List */}
          <div className="lg:col-span-2">
            <div className="bg-white shadow rounded-lg border border-gray-200">
              <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">
                  Scheduled Videos
                </h3>
                <button
                  onClick={loadSchedules}
                  className="text-sm text-indigo-600 hover:text-indigo-500 flex items-center gap-1"
                >
                  <RefreshCw className="w-4 h-4" /> Refresh
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-gray-50 text-gray-600">
                    <tr>
                      <th className="px-6 py-3 font-medium">Video</th>
                      <th className="px-6 py-3 font-medium">Caption</th>
                      <th className="px-6 py-3 font-medium">Scheduled At</th>
                      <th className="px-6 py-3 font-medium">Status</th>
                      <th className="px-6 py-3 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {schedules.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                          No scheduled videos yet. Create your first schedule above.
                        </td>
                      </tr>
                    ) : (
                      schedules.map((schedule) => (
                        <tr key={schedule.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex-shrink-0 h-10 w-10 rounded-lg bg-gray-100 flex items-center justify-center">
                                <Video className="w-5 h-5 text-gray-500" />
                              </div>
                              <div>
                                <p className="text-gray-900 font-medium">{schedule.videoFilename}</p>
                                <p className="text-xs text-gray-500">{schedule.caption || "No caption"}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-gray-600 truncate max-w-xs">
                            {schedule.caption || "—"}
                          </td>
                          <td className="px-6 py-4 text-gray-900">
                            {new Date(schedule.scheduledAt).toLocaleString()}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusColor(schedule.status)}`}>
                              {statusIcon(schedule.status)}
                              {schedule.status}
                            </span>
                            {schedule.status === "failed" && schedule.errorMessage && (
                              <p className="text-xs text-red-600 mt-1">{schedule.errorMessage}</p>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right space-y-2">
                            {schedule.status === "pending" && (
                              <div className="flex justify-end gap-2">
                                <button
                                  onClick={() => handlePublish(schedule.id)}
                                  disabled={uploading}
                                  className="px-3 py-1.5 text-xs font-medium text-green-700 bg-green-50 rounded-md hover:bg-green-100"
                                >
                                  Publish Now
                                </button>
                                <button
                                  onClick={() => handleCancel(schedule.id)}
                                  className="px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 rounded-md hover:bg-red-100"
                                >
                                  Cancel
                                </button>
                              </div>
                            )}
                            {schedule.status === "failed" && (
                              <div className="flex justify-end gap-2">
                                <button
                                  onClick={() => handlePublish(schedule.id)}
                                  disabled={uploading}
                                  className="px-3 py-1.5 text-xs font-medium text-green-700 bg-green-50 rounded-md hover:bg-green-100"
                                >
                                  Retry
                                </button>
                                <button
                                  onClick={() => handleCancel(schedule.id)}
                                  className="px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 rounded-md hover:bg-red-100"
                                >
                                  Remove
                                </button>
                              </div>
                            )}
                            {schedule.status === "published" && (
                              <span className="text-xs text-gray-500">
                                Published {new Date(schedule.publishedAt!).toLocaleDateString()}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}