import { useAuth } from "@/_core/hooks/useAuth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { startLogin } from "@/const";
import { useIsMobile } from "@/hooks/useMobile";
import { Bell, Building2, CalendarDays, ClipboardList, FileText, History, LayoutDashboard, LogOut, Menu, PanelLeft, Settings, SlidersHorizontal, Stethoscope, Users, X } from "lucide-react";
import { CSSProperties, useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { DashboardLayoutSkeleton } from './DashboardLayoutSkeleton';
import { Button } from "./ui/button";

const menuItems = [
  { icon: LayoutDashboard, label: "نظرة عامة", path: "/admin" },
  { icon: ClipboardList, label: "المواعيد", path: "/admin/appointments" },
  { icon: CalendarDays, label: "التقويم", path: "/admin/calendar" },
  { icon: SlidersHorizontal, label: "جدول العمل", path: "/admin/schedule" },
  { icon: Stethoscope, label: "الخدمات", path: "/admin/services" },
  { icon: Building2, label: "الفروع", path: "/admin/branches" },
  { icon: Users, label: "المرضى", path: "/admin/patients" },
  { icon: Users, label: "المستخدمون والصلاحيات", path: "/admin/users" },
  { icon: FileText, label: "المحتوى", path: "/admin/content" },
  { icon: Bell, label: "الإشعارات", path: "/admin/notifications" },
  { icon: History, label: "سجل التدقيق", path: "/admin/audit-log" },
  { icon: Settings, label: "الإعدادات", path: "/admin/settings" },
];

const SIDEBAR_WIDTH_KEY = "sidebar-width";
const DEFAULT_WIDTH = 280;
const MIN_WIDTH = 200;
const MAX_WIDTH = 480;

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    const saved = localStorage.getItem(SIDEBAR_WIDTH_KEY);
    return saved ? parseInt(saved, 10) : DEFAULT_WIDTH;
  });
  const { loading, user } = useAuth();

  useEffect(() => {
    localStorage.setItem(SIDEBAR_WIDTH_KEY, sidebarWidth.toString());
  }, [sidebarWidth]);

  if (loading) {
    return <DashboardLayoutSkeleton />
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-8 p-8 max-w-md w-full">
          <div className="flex flex-col items-center gap-6">
                <h1 className="text-2xl font-semibold tracking-tight text-center">سجّل الدخول للمتابعة</h1>
            <p className="text-sm text-muted-foreground text-center max-w-sm">
              تتطلب لوحة الإدارة مصادقة آمنة وصلاحية مخصّصة للحساب.
            </p>
          </div>
          <Button
            onClick={() => startLogin()}
            size="lg"
            className="w-full shadow-lg hover:shadow-xl transition-all"
          >
            تسجيل الدخول
          </Button>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider
      dir="rtl"
      style={
        {
          "--sidebar-width": `${sidebarWidth}px`,
        } as CSSProperties
      }
    >
      <DashboardLayoutContent setSidebarWidth={setSidebarWidth}>
        {children}
      </DashboardLayoutContent>
    </SidebarProvider>
  );
}

type DashboardLayoutContentProps = {
  children: React.ReactNode;
  setSidebarWidth: (width: number) => void;
};

function DashboardLayoutContent({
  children,
  setSidebarWidth,
}: DashboardLayoutContentProps) {
  const { user, logout } = useAuth();
  const [location, setLocation] = useLocation();
  const { state, toggleSidebar, openMobile, setOpenMobile } = useSidebar();
  const isCollapsed = state === "collapsed";
  const [isResizing, setIsResizing] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const activeMenuItem = menuItems.find(item => item.path === location);
  const isMobile = useIsMobile();

  useEffect(() => {
    if (isCollapsed) {
      setIsResizing(false);
    }
  }, [isCollapsed]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;

      const sidebarLeft = sidebarRef.current?.getBoundingClientRect().left ?? 0;
      const newWidth = e.clientX - sidebarLeft;
      if (newWidth >= MIN_WIDTH && newWidth <= MAX_WIDTH) {
        setSidebarWidth(newWidth);
      }
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    if (isResizing) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizing, setSidebarWidth]);

  return (
    <>
      <div className="relative" ref={sidebarRef}>
        {!isMobile && <Sidebar
          side="right"
          collapsible="icon"
          className="border-r-0"
          disableTransition={isResizing}
        >
          <SidebarHeader className="h-16 justify-center">
            <div className="flex items-center gap-3 px-2 transition-all w-full">
              <button
                onClick={toggleSidebar}
                className="h-8 w-8 flex items-center justify-center hover:bg-accent rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring shrink-0"
                aria-label="Toggle navigation"
              >
                <PanelLeft className="h-4 w-4 text-muted-foreground" />
              </button>
              {!isCollapsed ? (
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-semibold tracking-tight truncate">
                    إدارة العيادة
                  </span>
                </div>
              ) : null}
            </div>
          </SidebarHeader>

          <SidebarContent className="gap-0">
            <SidebarMenu className="px-2 py-1">
              {menuItems.map(item => {
                const isActive = location === item.path;
                return (
                  <SidebarMenuItem key={item.path}>
                    <SidebarMenuButton
                      isActive={isActive}
                      onClick={() => setLocation(item.path)}
                      tooltip={item.label}
                      className={`h-10 transition-all font-normal`}
                    >
                      <item.icon
                        className={`h-4 w-4 ${isActive ? "text-primary" : ""}`}
                      />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarContent>

          <SidebarFooter className="p-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-3 rounded-lg px-1 py-1 hover:bg-accent/50 transition-colors w-full text-left group-data-[collapsible=icon]:justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <Avatar className="h-9 w-9 border shrink-0">
                    <AvatarFallback className="text-xs font-medium">
                      {user?.name?.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
                    <p className="text-sm font-medium truncate leading-none">
                      {user?.name || "-"}
                    </p>
                    <p className="text-xs text-muted-foreground truncate mt-1.5">
                      {user?.email || "-"}
                    </p>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem
                  onClick={logout}
                  className="cursor-pointer text-destructive focus:text-destructive"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>تسجيل الخروج</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarFooter>
        </Sidebar>}
        {isMobile && <MobileAdminDrawer
          open={openMobile}
          activePath={location}
          userName={user?.name || "مدير العيادة"}
          onClose={() => setOpenMobile(false)}
          onNavigate={(path) => { setLocation(path); setOpenMobile(false); }}
          onLogout={logout}
        />}
        {!isMobile && <div
          className={`absolute top-0 left-0 w-1 h-full cursor-col-resize hover:bg-primary/20 transition-colors ${isCollapsed ? "hidden" : ""}`}
          onMouseDown={() => {
            if (isCollapsed) return;
            setIsResizing(true);
          }}
          style={{ zIndex: 50 }}
        />}
      </div>

      <SidebarInset>
        {isMobile && (
          <div className="admin-mobile-bar flex border-b h-15 items-center justify-between bg-background/95 px-3 backdrop-blur supports-[backdrop-filter]:backdrop-blur sticky top-0 z-40">
            <div className="flex items-center gap-2">
              <button className="admin-mobile-menu-button" onClick={() => setOpenMobile(true)} aria-label="فتح قائمة الإدارة"><Menu size={21} /></button>
              <div className="flex items-center gap-3">
                <div className="flex flex-col gap-1">
                  <span className="tracking-tight text-foreground font-semibold text-sm">
                    {activeMenuItem?.label ?? "الإدارة"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
        <main className="admin-main flex-1 p-4 md:p-6">{children}</main>
      </SidebarInset>
    </>
  );
}

function MobileAdminDrawer({
  open,
  activePath,
  userName,
  onClose,
  onNavigate,
  onLogout,
}: {
  open: boolean;
  activePath: string;
  userName: string;
  onClose: () => void;
  onNavigate: (path: string) => void;
  onLogout: () => void;
}) {
  if (!open) return null;
  return <div className="admin-mobile-drawer" dir="rtl">
    <button className="admin-mobile-drawer__scrim" onClick={onClose} aria-label="إغلاق قائمة الإدارة" />
    <aside className="admin-mobile-drawer__panel" aria-label="تنقل الإدارة">
      <header className="admin-mobile-drawer__header"><div><span>إدارة العيادة</span><small>{userName}</small></div><button onClick={onClose} aria-label="إغلاق القائمة"><X size={21}/></button></header>
      <nav className="admin-mobile-drawer__nav">{menuItems.map(item => { const active = activePath === item.path; return <button key={item.path} className={active ? "active" : ""} onClick={() => onNavigate(item.path)}><item.icon size={19}/><span>{item.label}</span></button>; })}</nav>
      <footer className="admin-mobile-drawer__footer"><button onClick={onLogout}><LogOut size={18}/><span>تسجيل الخروج</span></button></footer>
    </aside>
  </div>;
}
