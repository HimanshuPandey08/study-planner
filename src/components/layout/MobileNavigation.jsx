"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { SidebarNavContent } from "./Sidebar";

export function MobileNavigation({ isOpen, onClose }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 lg:hidden flex"
      role="dialog"
      aria-modal="true"
      aria-label="Mobile navigation"
    >
      <div
        className="fixed inset-0 bg-[#202538]/40 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-[264px] max-w-[82vw] bg-white h-full border-r border-[#E9ECF3] shadow-xl flex flex-col">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation menu"
          className="absolute top-4 right-3 p-1.5 rounded-lg text-[#788197] hover:text-[#202538] hover:bg-[#F7F8FC] cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
        <SidebarNavContent onNavigate={onClose} />
      </div>
    </div>
  );
}
