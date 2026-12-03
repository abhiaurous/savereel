"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  HelpCircle,
  Search,
  Key,
  BarChart3,
  Megaphone,
  Layers,
  Settings,
  LogOut,
  ExternalLink,
  Shield,
  Loader2,
  Menu,
  X,
} from "lucide-react";
import Logo from "@/components/Logo";
import { adminFetch } from "@/lib/adminApi";

interface AdminUser {
  id: number;
  username: string;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AdminUser | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const isLoginPage = pathname === "/admin/login";

  useEffect(() => {
    if (isLoginPage) {
      setIsCheckingAuth(false);
      return;
    }

    const checkAuth = async () => {
      try {
        const res = await adminFetch("/api/admin/me");
        if (res.ok) {
          const data = await res.json();
          setUser(data);
        } else {
          router.replace("/admin/login");
        }
      } catch {
        router.replace("/admin/login");
      } finally {
        setIsCheckingAuth(false);
      }
    };

    checkAuth();
  }, [pathname, isLoginPage, router]);

  const handleLogout = async () => {
    try {
      await adminFetch("/api/admin/logout", { method: "POST" });
    } catch {
      // Continue client cleanup
    }
    localStorage.removeItem("savereel_admin_token");
    localStorage.removeItem("mediasaver_admin_token");
    setUser(null);
    router.replace("/admin/login");
  };

  if (isLoginPage) {
    return <div className="min-h-screen bg-bg text-text">{children}</div>;
  }

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg text-text">
        <div className="flex items-center gap-3">
          <Loader2 className="w-5 h-5 animate-spin text-accent" strokeWidth={1.5} />
          <span className="text-sm font-medium text-muted">Verifying session...</span>
        </div>
      </div>
    );
  }

  const navItems = [
    { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
    { label: "Pages & Content", href: "/admin/pages", icon: FileText },
    { label: "FAQ Manager", href: "/admin/faqs", icon: HelpCircle },
    { label: "SEO Settings", href: "/admin/seo", icon: Search },
    { label: "Indexing", href: "/admin/indexing", icon: Key },
    { label: "Tracking & Scripts", href: "/admin/tracking", icon: BarChart3 },
    { label: "Ad Management", href: "/admin/ads", icon: Megaphone },
    { label: "Overlays & Popups", href: "/admin/overlays", icon: Layers },
    { label: "Settings", href: "/admin/settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-bg text-text antialiased font-sans">
      {/* Mobile Header */}
      <header className="md:hidden h-14 px-4 border-b border-border bg-surface flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <Logo variant="icon" size={24} asLink={false} />
          <span className="font-semibold text-sm tracking-tight text-text">
            SaveReel<span className="text-accent font-normal">.pro</span>{" "}
            <span className="text-xs font-normal text-muted">Admin</span>
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileNavOpen(!mobileNavOpen)}
          aria-label="Toggle admin menu"
          className="w-10 h-10 flex items-center justify-center rounded-card border border-border bg-bg text-text"
        >
          {mobileNavOpen ? <X className="w-5 h-5" strokeWidth={1.5} /> : <Menu className="w-5 h-5" strokeWidth={1.5} />}
        </button>
      </header>

      {/* Mobile Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed md:static inset-y-0 left-0 z-40 w-64 border-r border-border bg-surface flex flex-col justify-between shrink-0 transition-transform duration-150 ${
          mobileNavOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div>
          {/* Admin Header */}
          <div className="h-16 px-5 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Logo variant="icon" size={28} asLink={false} />
              <div>
                <span className="font-semibold text-sm tracking-tight text-text block">
                  SaveReel<span className="text-accent font-normal">.pro</span>
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider text-muted block -mt-0.5">Admin Center</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close menu"
              className="md:hidden p-1.5 rounded-card text-muted hover:text-text"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>

          {/* Nav Links */}
          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileNavOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-card text-xs font-medium transition-colors duration-150 ${
                    isActive
                      ? "bg-accent/10 text-accent font-semibold"
                      : "text-muted hover:text-text hover:bg-border/30"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* User Footer */}
        <div className="p-4 border-t border-border space-y-3">
          <div className="flex items-center justify-between px-2">
            <div className="min-w-0">
              <span className="text-xs font-semibold text-text block truncate">{user?.username || "Admin"}</span>
              <span className="text-xs text-muted block truncate">Administrator</span>
            </div>
            <button
              onClick={handleLogout}
              title="Logout"
              className="p-1.5 rounded-card text-muted hover:text-rose-500 hover:bg-border/30 transition-colors"
            >
              <LogOut className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>

          <Link
            href="/"
            target="_blank"
            className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-card text-xs font-medium bg-bg hover:bg-border/40 border border-border text-muted hover:text-text transition-colors duration-150"
          >
            <span>View Public Site</span>
            <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <main className="p-4 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
