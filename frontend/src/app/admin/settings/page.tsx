"use client";

import { useState } from "react";
import {
  Settings,
  Lock,
  Download,
  Upload,
  Database,
  Save,
  Loader2,
  CheckCircle,
  AlertCircle,
  FileDown,
  X,
} from "lucide-react";
import { adminFetch } from "@/lib/adminApi";

export default function AdminSettingsPage() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  const [importJson, setImportJson] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setNotification({ type: "error", message: "New passwords do not match." });
      return;
    }

    if (newPassword.length < 8) {
      setNotification({ type: "error", message: "New password must be at least 8 characters long." });
      return;
    }

    setIsUpdatingPassword(true);
    setNotification(null);
    try {
      const res = await adminFetch("/api/admin/settings/password", {
        method: "PUT",
        body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to update password");

      setNotification({ type: "success", message: "Admin password updated successfully!" });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setNotification({ type: "error", message: err.message });
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleExport = async () => {
    setIsExporting(true);
    setNotification(null);
    try {
      const res = await adminFetch("/api/admin/settings/export");
      if (!res.ok) throw new Error("Failed to export settings");
      const data = await res.json();

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `savereel_settings_${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);

      setNotification({ type: "success", message: "Settings JSON exported successfully!" });
    } catch (err: any) {
      setNotification({ type: "error", message: err.message });
    } finally {
      setIsExporting(false);
    }
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importJson.trim()) return;

    setIsImporting(true);
    setNotification(null);
    try {
      let parsed = {};
      try {
        parsed = JSON.parse(importJson);
      } catch {
        throw new Error("Invalid JSON format. Please check the payload.");
      }

      const res = await adminFetch("/api/admin/settings/import", {
        method: "POST",
        body: JSON.stringify(parsed),
      });

      if (!res.ok) throw new Error("Failed to import settings");
      setNotification({ type: "success", message: "Settings imported and applied successfully!" });
      setImportJson("");
    } catch (err: any) {
      setNotification({ type: "error", message: err.message });
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-white">Security & Maintenance</h1>
        <p className="text-xs sm:text-sm text-zinc-400 mt-1">
          Manage administrator passwords, export/import JSON configurations, and create database backups.
        </p>
      </div>

      {notification && (
        <div
          className={`p-4 rounded-2xl flex items-center justify-between text-xs font-semibold ${
            notification.type === "success"
              ? "bg-emerald-950/40 text-emerald-300 border border-emerald-800/50"
              : "bg-red-950/40 text-red-300 border border-red-800/50"
          }`}
        >
          <span>{notification.message}</span>
          <button onClick={() => setNotification(null)} className="text-zinc-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Change Password Card */}
      <div className="p-6 rounded-3xl bg-zinc-900 border border-zinc-800 space-y-4">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <Lock className="w-4 h-4 text-indigo-400" />
          <span>Change Administrator Password</span>
        </h2>
        <p className="text-xs text-zinc-400">
          Passwords must be at least 8 characters long and are salted and hashed using bcrypt.
        </p>

        <form onSubmit={handlePasswordChange} className="space-y-4 max-w-md">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300">Current Password</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-sm text-white focus:outline-none focus:border-indigo-500"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300">New Password (Min 8 Characters)</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-sm text-white focus:outline-none focus:border-indigo-500"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300">Confirm New Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-sm text-white focus:outline-none focus:border-indigo-500"
              required
            />
          </div>

          <button
            type="submit"
            disabled={isUpdatingPassword}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white shadow-lg shadow-indigo-600/30 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            {isUpdatingPassword ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Update Password</span>
          </button>
        </form>
      </div>

      {/* Database Backup & Export Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Full SQLite DB Backup */}
        <div className="p-6 rounded-3xl bg-zinc-900 border border-zinc-800 space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Database className="w-4 h-4 text-violet-400" />
              <span>Full Database Backup (.db)</span>
            </h2>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Download the complete self-contained SQLite binary database file containing all pages, FAQs, audit logs,
              and tracking configurations.
            </p>
          </div>

          <a
            href={`${API_BASE}/api/admin/settings/backup`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2.5 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-white transition-colors flex items-center justify-center gap-2"
          >
            <FileDown className="w-4 h-4" />
            <span>Download SQLite Database Backup</span>
          </a>
        </div>

        {/* JSON Export */}
        <div className="p-6 rounded-3xl bg-zinc-900 border border-zinc-800 space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Download className="w-4 h-4 text-indigo-400" />
              <span>Configuration Export (JSON)</span>
            </h2>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Export all page copy, FAQs, SEO templates, and monetization parameters as a portable JSON document.
            </p>
          </div>

          <button
            onClick={handleExport}
            disabled={isExporting}
            className="w-full py-2.5 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-white transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            <span>Export Settings JSON</span>
          </button>
        </div>
      </div>

      {/* JSON Import Card */}
      <div className="p-6 rounded-3xl bg-zinc-900 border border-zinc-800 space-y-4">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <Upload className="w-4 h-4 text-emerald-400" />
          <span>Import Configuration JSON</span>
        </h2>
        <p className="text-xs text-zinc-400">
          Paste previously exported JSON settings to bulk-restore or synchronize configuration settings across environments.
        </p>

        <form onSubmit={handleImport} className="space-y-4">
          <textarea
            rows={5}
            value={importJson}
            onChange={(e) => setImportJson(e.target.value)}
            placeholder='{ "seo": { "site_name": "SaveReel.pro", ... } }'
            className="w-full p-4 rounded-2xl bg-zinc-950 border border-zinc-800 font-mono text-xs text-zinc-200 focus:outline-none focus:border-indigo-500 leading-relaxed"
            required
          />

          <button
            type="submit"
            disabled={isImporting}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white shadow-lg shadow-emerald-600/30 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            {isImporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            <span>Import and Apply Settings</span>
          </button>
        </form>
      </div>
    </div>
  );
}
