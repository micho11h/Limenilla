import type { ReactNode } from "react";

/**
 * Auth layout — clean full-page layout without sidebar/navbar.
 * The Providers (theme, language, auth) are inherited from the root layout.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
