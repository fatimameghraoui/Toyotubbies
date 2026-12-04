"use client";

import { useEffect } from "react";
import { useDemo } from "./demo-store";
import { QIcon } from "./icon";

const VISIBLE_MS = 3500;

/** One-line confirmation after an action (payment, top-up, request…), shown at the top so it never covers an action button. */
export function NoticeToast() {
  const { notice, notify } = useDemo();

  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => notify(null), VISIBLE_MS);
    return () => clearTimeout(id);
  }, [notice, notify]);

  if (!notice) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-30 flex justify-center px-5">
      <p
        role="status"
        className="pointer-events-auto flex w-full max-w-[350px] items-center gap-2 rounded-qist-field bg-qist-ink px-3.5 py-3 text-[13px] leading-[17px] font-medium text-white shadow-lg"
      >
        <QIcon name="check-white" size={16} />
        {notice}
      </p>
    </div>
  );
}
