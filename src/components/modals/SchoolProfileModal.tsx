"use client";

import React, { useEffect, useState } from "react";
import { Building2, X } from "lucide-react";
import { useSchool } from "@/context/SchoolContext";

export function SchoolProfileModal() {
  const { data, isSchoolCustomizerOpen } = useSchool();

  if (!isSchoolCustomizerOpen) return null;

  return (
    <SchoolProfileForm
      initialSchoolName={data.schoolName}
      initialPrincipalName={data.principalName}
    />
  );
}

function SchoolProfileForm({
  initialSchoolName,
  initialPrincipalName,
}: {
  initialSchoolName: string;
  initialPrincipalName: string;
}) {
  const { setIsSchoolCustomizerOpen, updateSchoolProfile } = useSchool();

  const [schoolName, setSchoolName] = useState(initialSchoolName);
  const [principalName, setPrincipalName] = useState(initialPrincipalName);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsSchoolCustomizerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setIsSchoolCustomizerOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateSchoolProfile(schoolName, principalName);
    setIsSchoolCustomizerOpen(false);
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      onClick={() => setIsSchoolCustomizerOpen(false)}
    >
      <div
        className="w-full max-w-md rounded-xl border border-[#E2E8F0] bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="school-profile-title"
      >
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Building2 className="h-5 w-5 text-[#1B365D]" />
            <h2
              id="school-profile-title"
              className="text-[17px] font-semibold text-[#0F172A]"
            >
              Customize School Details
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsSchoolCustomizerOpen(false)}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          <p className="text-[14px] text-[#64748B]">
            Update the school name and principal name live before showing this demo.
          </p>

          <div>
            <label
              htmlFor="custom-school-name"
              className="block text-[14px] font-medium text-[#334155]"
            >
              School Name
            </label>
            <input
              id="custom-school-name"
              type="text"
              required
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-[15px] text-[#0F172A] focus:border-[#1B365D] focus:outline-none"
              placeholder="e.g. Delhi Public School, Jaipur"
            />
          </div>

          <div>
            <label
              htmlFor="custom-principal-name"
              className="block text-[14px] font-medium text-[#334155]"
            >
              Principal Name
            </label>
            <input
              id="custom-principal-name"
              type="text"
              required
              value={principalName}
              onChange={(e) => setPrincipalName(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-[15px] text-[#0F172A] focus:border-[#1B365D] focus:outline-none"
              placeholder="e.g. Principal R.K. Verma"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setIsSchoolCustomizerOpen(false)}
              className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-[15px] font-medium text-[#334155] hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#1B365D] px-5 py-2 text-[15px] font-medium text-white hover:bg-[#152A4A] cursor-pointer"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
