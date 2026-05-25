// import { UserMenu } from "@/components/auth/user-menu";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { ThemeToggle } from "@/components/theme-toggle";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen flex-col overflow-hidden md:flex-row">
      <AppSidebar />
      <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <header className="border-border bg-background/80 sticky top-0 z-30 hidden h-12 shrink-0 items-center justify-end gap-2 border-b px-6 backdrop-blur-sm md:flex">
          <ThemeToggle />
          {/* <UserMenu /> */}
        </header>
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {children}
        </div>
      </main>
    </div>
  );
}
