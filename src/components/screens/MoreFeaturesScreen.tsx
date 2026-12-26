"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  Award,
  Bus,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Fingerprint,
  LayoutGrid,
  MessageCircle,
  Smartphone,
  X,
} from "lucide-react";
import { MORE_FEATURES_LIST } from "@/data/seedData";
import { RoadmapFeature } from "@/types/school";

function FeatureIcon({ iconKey }: { iconKey: RoadmapFeature["iconKey"] }) {
  const cls = "h-5 w-5 text-[#1B365D]";
  switch (iconKey) {
    case "fingerprint":
      return <Fingerprint className={cls} />;
    case "whatsapp":
      return <MessageCircle className={cls} />;
    case "upi":
      return <LayoutGrid className={cls} />;
    case "reportcard":
      return <Award className={cls} />;
    case "mobile":
      return <Smartphone className={cls} />;
    case "bus":
      return <Bus className={cls} />;
    case "compliance":
      return <ClipboardCheck className={cls} />;
    case "branches":
      return <Building2 className={cls} />;
  }
}

export function MoreFeaturesScreen() {
  const [selectedFeature, setSelectedFeature] =
    useState<RoadmapFeature | null>(null);

  useEffect(() => {
    if (!selectedFeature) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedFeature(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedFeature]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-[22px] font-bold tracking-tight text-[#0F172A]">
          More Features
        </h1>
        <p className="mt-1 text-[15px] text-[#475569] max-w-3xl">
          Everything in this demo works live today. When we build your
          school&apos;s full system, any of these modules can be turned on:
        </p>
      </div>

      {/* Clean 2-Column Grid of 8 Simple Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {MORE_FEATURES_LIST.map((feature) => (
          <button
            key={feature.id}
            type="button"
            onClick={() => setSelectedFeature(feature)}
            className="group flex items-start gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5 text-left transition-colors hover:border-[#1B365D]/40 cursor-pointer"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
              <FeatureIcon iconKey={feature.iconKey} />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-[16px] font-semibold text-[#0F172A] group-hover:text-[#1B365D]">
                {feature.title}
              </h2>
              <p className="mt-1 text-[14px] leading-relaxed text-[#64748B]">
                {feature.shortDescription}
              </p>
              <span className="mt-2.5 inline-flex items-center gap-1 text-[13px] font-semibold text-[#1B365D]">
                See how it works
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </button>
        ))}
      </div>

      {/* Concise 3-Bullet Explanation Modal */}
      {selectedFeature && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          onClick={() => setSelectedFeature(null)}
        >
          <div
            className="w-full max-w-lg rounded-xl border border-[#E2E8F0] bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="roadmap-modal-title"
          >
            <div className="flex items-start justify-between border-b border-[#E2E8F0] px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
                  <FeatureIcon iconKey={selectedFeature.iconKey} />
                </div>
                <div>
                  <h2
                    id="roadmap-modal-title"
                    className="text-[18px] font-semibold text-[#0F172A]"
                  >
                    {selectedFeature.title}
                  </h2>
                  <p className="text-[14px] text-[#64748B]">
                    {selectedFeature.shortDescription}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFeature(null)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 px-6 py-5">
              <p className="text-[13px] font-semibold uppercase tracking-wide text-[#64748B]">
                How it works in your school
              </p>
              <ul className="space-y-3.5">
                {selectedFeature.bullets.map((bullet, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#15803D]" />
                    <span className="text-[15px] leading-relaxed text-[#334155]">
                      {bullet}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex justify-end border-t border-[#E2E8F0] px-6 py-3.5">
              <button
                type="button"
                onClick={() => setSelectedFeature(null)}
                className="rounded-lg bg-[#1B365D] px-5 py-2 text-[15px] font-medium text-white hover:bg-[#152A4A] cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
