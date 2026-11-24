"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Activity,
  CheckCircle2,
  XCircle,
  Database,
  Download,
  Eye,
  FileText,
  Clock,
  ArrowRight,
  ShieldAlert,
  Loader2,
  HardDrive,
  RefreshCw,
} from "lucide-react";
import { adminFetch } from "@/lib/adminApi";

export default function AdminDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminFetch("/api/admin/dashboard");
      if (!res.ok) throw new Error("Failed to load dashboard metrics");
      const json = await res.json();
      setData(json);
    } catch (err: any) {
      setError(err.message || "Failed to load metrics");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-muted gap-3">
        <Loader2 className="w-5 h-5 animate-spin text-accent" strokeWidth={1.5} />
        <span className="text-sm">Loading dashboard metrics...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-5 rounded-card bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-sm flex items-center justify-between">
        <span>{error || "Could not retrieve dashboard data."}</span>
        <button
          onClick={fetchDashboard}
          className="px-3 py-1.5 rounded-card bg-rose-500/20 hover:bg-rose-500/30 text-xs font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  const { metrics_7d, system_health, content_counts, recent_audit_logs } = data;

  return (
    <div className="space-y-8">
      {/* Title & Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text">System Dashboard</h1>
          <p className="text-xs sm:text-sm text-muted mt-1">
            Real-time platform status, download analytics, and system audit logs.
          </p>
        </div>
        <button
          onClick={fetchDashboard}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-card text-xs font-medium bg-surface hover:bg-border/40 border border-border text-text transition-colors w-fit"
        >
          <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>Refresh Metrics</span>
        </button>
      </div>

      {/* System Health Indicators */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* ffmpeg status */}
        <div className="p-5 rounded-card bg-surface border border-border space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">ffmpeg Engine</span>
            {system_health.ffmpeg ? (
              <span className="px-2 py-0.5 rounded-card text-xs font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" strokeWidth={1.5} /> Ready
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-card text-xs font-semibold bg-rose-500/10 text-rose-500 border border-rose-500/20 flex items-center gap-1">
                <XCircle className="w-3 h-3" strokeWidth={1.5} /> Missing
              </span>
            )}
          </div>
          <div className="text-xl font-bold text-text">
            {system_health.ffmpeg ? "Available & Verified" : "Not Found"}
          </div>
          <p className="text-xs text-muted">Auto-merges 1080p video + audio streams</p>
        </div>

        {/* yt-dlp version */}
        <div className="p-5 rounded-card bg-surface border border-border space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">yt-dlp Core</span>
            <Activity className="w-4 h-4 text-accent" strokeWidth={1.5} />
          </div>
          <div className="text-xl font-bold text-text font-mono">{system_health.ytdlp_version}</div>
          <p className="text-xs text-muted">Pure Python API extraction engine</p>
        </div>

        {/* Database Size */}
        <div className="p-5 rounded-card bg-surface border border-border space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">SQLite Database</span>
            <HardDrive className="w-4 h-4 text-accent" strokeWidth={1.5} />
          </div>
          <div className="text-xl font-bold text-text">{system_health.database_size_kb} KB</div>
          <p className="text-xs text-muted">{content_counts.total_pages} Pages • {content_counts.total_faqs} FAQs</p>
        </div>

        {/* Sitemap Status */}
        <div className="p-5 rounded-card bg-surface border border-border space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">Last Sitemap Run</span>
            <Clock className="w-4 h-4 text-muted" strokeWidth={1.5} />
          </div>
          <div className="text-sm font-semibold text-text truncate">
            {system_health.last_sitemap_run ? new Date(system_health.last_sitemap_run).toLocaleDateString() : "Pending"}
          </div>
          <p className="text-xs text-muted">{content_counts.active_pages} indexed public landing pages</p>
        </div>
      </div>

      {/* Analytics Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Download Metrics */}
        <div className="lg:col-span-2 p-6 rounded-card bg-surface border border-border space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-text flex items-center gap-2">
              <Download className="w-4 h-4 text-accent" strokeWidth={1.5} />
              <span>7-Day Media Extraction Activity</span>
            </h2>
            <span className="text-xs text-muted">Zero PII Collected</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-card bg-bg border border-border">
              <span className="text-xs text-muted block">Page Views</span>
              <span className="text-2xl font-bold text-text mt-1 block">{metrics_7d.total_page_views}</span>
            </div>
            <div className="p-4 rounded-card bg-bg border border-border">
              <span className="text-xs text-muted block">Clicks</span>
              <span className="text-2xl font-bold text-accent mt-1 block">{metrics_7d.download_clicks}</span>
            </div>
            <div className="p-4 rounded-card bg-bg border border-border">
              <span className="text-xs text-muted block">Completed</span>
              <span className="text-2xl font-bold text-emerald-500 mt-1 block">{metrics_7d.successful_downloads}</span>
            </div>
            <div className="p-4 rounded-card bg-bg border border-border">
              <span className="text-xs text-muted block">Success Rate</span>
              <span className="text-2xl font-bold text-text mt-1 block">{metrics_7d.success_rate_percent}%</span>
            </div>
          </div>

          {/* Platform breakdown */}
          <div className="space-y-3">
            <span className="text-xs font-semibold text-muted block">Platform Distribution</span>
            {Object.keys(metrics_7d.platform_breakdown).length === 0 ? (
              <p className="text-xs text-muted py-3 italic">No platform downloads recorded in the past 7 days yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {Object.entries(metrics_7d.platform_breakdown).map(([platform, count]: any) => (
                  <div
                    key={platform}
                    className="px-3 py-1.5 rounded-pill bg-bg border border-border flex items-center gap-2 text-xs"
                  >
                    <span className="font-medium text-text capitalize">{platform}</span>
                    <span className="px-1.5 py-0.2 rounded-full bg-accent/10 text-accent font-mono text-xs">
                      {count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Content Quick Status */}
        <div className="p-6 rounded-card bg-surface border border-border flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-text flex items-center gap-2">
              <FileText className="w-4 h-4 text-accent" strokeWidth={1.5} />
              <span>Content & Monetization</span>
            </h2>

            <div className="space-y-3">
              <div className="flex items-center justify-between py-2 border-b border-border text-xs">
                <span className="text-muted">Active Landing Pages</span>
                <span className="font-semibold text-text">{content_counts.active_pages} / {content_counts.total_pages}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-border text-xs">
                <span className="text-muted">Total FAQs Hosted</span>
                <span className="font-semibold text-text">{content_counts.total_faqs}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-border text-xs">
                <span className="text-muted">Active Ad Slots</span>
                <span className={`font-semibold ${content_counts.active_ads > 0 ? "text-emerald-500" : "text-muted"}`}>
                  {content_counts.active_ads > 0 ? `${content_counts.active_ads} Active` : "Disabled (Safe Empty)"}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-border text-xs">
                <span className="text-muted">Active Overlays</span>
                <span className={`font-semibold ${content_counts.active_overlays > 0 ? "text-emerald-500" : "text-muted"}`}>
                  {content_counts.active_overlays > 0 ? `${content_counts.active_overlays} Active` : "Disabled"}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Link
              href="/admin/pages"
              className="flex items-center justify-between w-full p-2.5 rounded-card bg-bg hover:bg-border/30 border border-border text-xs font-medium text-text transition-colors"
            >
              <span>Manage SEO Pages</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
            </Link>
            <Link
              href="/admin/ads"
              className="flex items-center justify-between w-full p-2.5 rounded-card bg-bg hover:bg-border/30 border border-border text-xs font-medium text-text transition-colors"
            >
              <span>Manage Ad Placements</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Audit Logs */}
      <div className="p-6 rounded-card bg-surface border border-border space-y-4">
        <h2 className="text-base font-semibold text-text flex items-center gap-2">
          <Clock className="w-4 h-4 text-muted" strokeWidth={1.5} />
          <span>Recent Security & Audit Logs</span>
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-text">
            <thead className="bg-bg text-xs font-semibold uppercase tracking-wider text-muted border-b border-border">
              <tr>
                <th className="py-2.5 px-4 rounded-l-card">Timestamp</th>
                <th className="py-2.5 px-4">User</th>
                <th className="py-2.5 px-4">Action</th>
                <th className="py-2.5 px-4">IP Address</th>
                <th className="py-2.5 px-4 rounded-r-card">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {recent_audit_logs.map((log: any) => (
                <tr key={log.id} className="hover:bg-bg/60 transition-colors">
                  <td className="py-3 px-4 font-mono text-xs text-muted">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="py-3 px-4 font-semibold text-text">{log.user}</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-pill text-xs font-mono bg-bg text-accent border border-border">
                      {log.action}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-muted">{log.ip}</td>
                  <td className="py-3 px-4 text-muted max-w-xs truncate">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
