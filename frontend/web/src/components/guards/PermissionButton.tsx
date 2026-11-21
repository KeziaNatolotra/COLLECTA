import type { ButtonHTMLAttributes, ReactNode } from "react";

interface PermissionButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  permission: string;
  permissions: string[];
  children: ReactNode;
}

export default function PermissionButton({
  permission,
  permissions,
  children,
  ...buttonProps
}: PermissionButtonProps) {
  if (!permissions.includes(permission)) {
    return null;
  }

  return <button {...buttonProps}>{children}</button>;
}
