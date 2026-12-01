import { AuthControls } from "@/components/AuthControls";
import { isClerkConfigured } from "@/lib/clerk-config";

export function AuthNavigation() {
  return isClerkConfigured() ? <AuthControls /> : null;
}
