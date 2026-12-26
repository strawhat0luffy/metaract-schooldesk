import { SchoolProvider } from "@/context/SchoolContext";
import { AppShell } from "@/components/layout/AppShell";

export default function HomePage() {
  return (
    <SchoolProvider>
      <AppShell />
    </SchoolProvider>
  );
}
