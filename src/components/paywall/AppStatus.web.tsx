import type { ComponentProps } from "react";
import type { AccessBadge as AppAccessBadge, AppAccount as AppAppAccount } from "./AppStatus";

// Website build: no purchase state to show (see ResultGate.web.tsx).
export const AccessBadge: (props: ComponentProps<typeof AppAccessBadge>) => null = () => null;
export const AppAccount: (props: ComponentProps<typeof AppAppAccount>) => null = () => null;
