import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: { absolute: "PEVG admin" },
  robots: { index: false, follow: false },
};

// Each page checks the session itself, because layouts do not run again on every navigation.
export default function AdminLayout({ children }: { children: ReactNode }) {
  return <div className="font-sans">{children}</div>;
}
