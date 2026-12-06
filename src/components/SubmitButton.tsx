"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { btnPrimaryCls } from "./ui";

export function SubmitButton({
  children,
  className = btnPrimaryCls,
  pendingText = "Salvando...",
  "aria-label": ariaLabel,
  title,
}: {
  children: ReactNode;
  className?: string;
  pendingText?: string;
  "aria-label"?: string;
  title?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className} aria-label={ariaLabel} title={title ?? ariaLabel}>
      {pending ? pendingText : children}
    </button>
  );
}
