"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  CalendarDays,
  GraduationCap,
  History,
  Home,
  IndianRupee,
  LayoutGrid,
  Menu,
  Pencil,
  RotateCcw,
  UserCheck,
  X,
} from "lucide-react";
import metaractLogo from "@/assets/metaract-logo.png";
import { useSchool } from "@/context/SchoolContext";
import { TodayScreen } from "@/components/screens/TodayScreen";
import { StaffAttendanceScreen } from "@/components/screens/StaffAttendanceScreen";
import { SalaryLeavesScreen } from "@/components/screens/SalaryLeavesScreen";
import { StudentsFeesScreen } from "@/components/screens/StudentsFeesScreen";
import { MoreFeaturesScreen } from "@/components/screens/MoreFeaturesScreen";
import {
  TeacherApplyLeaveScreen,
  TeacherMyClassScreen,
  TeacherMySalaryScreen,
} from "@/components/screens/TeacherViewScreens";
import { ToastBar } from "@/components/ui/ToastBar";
import { SalaryMathModal } from "@/components/modals/SalaryMathModal";
import { PayslipModal } from "@/components/modals/PayslipModal";
import { AssignSubstituteDrawer } from "@/components/modals/AssignSubstituteDrawer";
import { SalaryRulesDrawer } from "@/components/modals/SalaryRulesDrawer";
import { ChangeHistoryDrawer } from "@/components/modals/ChangeHistoryDrawer";
import { SchoolProfileModal } from "@/components/modals/SchoolProfileModal";
import { PrincipalPage, TeacherPage } from "@/types/school";

export function AppShell() {
  const {
    data,
    viewRole,
    setViewRole,
    principalPage,
    setPrincipalPage,
    teacherPage,
    setTeacherPage,
    pendingLeavesCount,
    currentTeacher,
    setIsChangeHistoryOpen,
    setIsSchoolCustomizerOpen,
    resetDemo,
  } = useSchool();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const principalNavTop: {
    id: PrincipalPage;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    { id: "today", label: "Today", icon: <Home className="h-[18px] w-[18px]" /> },
    {
      id: "attendance",
      label: "Staff Attendance",
      icon: <UserCheck className="h-[18px] w-[18px]" />,
    },
    {
      id: "salary",
      label: "Salary & Leaves",
      icon: <IndianRupee className="h-[18px] w-[18px]" />,
      badge: pendingLeavesCount,
    },
    {
      id: "students",
      label: "Students & Fees",
      icon: <GraduationCap className="h-[18px] w-[18px]" />,
    },
  ];

  const teacherNavItems: {
    id: TeacherPage;
    label: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: "my-salary",
      label: "My Attendance & Salary",
      icon: <UserCheck className="h-[18px] w-[18px]" />,
    },
    {
      id: "apply-leave",
      label: "Apply for Leave",
      icon: <CalendarDays className="h-[18px] w-[18px]" />,
    },
    {
      id: "my-class",
      label: "My Class Attendance",
      icon: <GraduationCap className="h-[18px] w-[18px]" />,
    },
  ];

  const handleNavClick = (fn: () => void) => {
    fn();
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#334155]">
      {/* Mobile / Tablet Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="no-print fixed inset-0 z-40 bg-slate-900/35 min-[1180px]:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar — Strictly 240px wide, collapsible on tablet/mobile */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 flex w-[240px] flex-col border-r border-[#E2E8F0] bg-white transition-transform duration-200 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        } min-[1180px]:translate-x-0`}
        aria-label="Main navigation"
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-[#E2E8F0] px-5">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-[11px] bg-[#F6F1EB] shadow-[0_1px_2px_rgba(15,23,42,0.08)] ring-1 ring-[#E7DCCB]">
              <Image
                src={metaractLogo}
                alt="Metaract logo"
                width={40}
                height={40}
                priority
                className="h-10 w-10 object-cover"
              />
            </div>
            <div className="leading-tight">
              <p className="text-[15px] font-bold tracking-tight text-[#1B365D]">
                Metaract
              </p>
              <p className="text-[12px] font-semibold text-[#64748B]">
                SchoolDesk
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu"
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 min-[1180px]:hidden cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {viewRole === "principal" ? (
            <div className="space-y-1">
              {principalNavTop.map((item) => {
                const active = principalPage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      handleNavClick(() => setPrincipalPage(item.id))
                    }
                    aria-current={active ? "page" : undefined}
                    className={`flex w-full items-center justify-between rounded-lg px-3.5 py-3 text-[15px] font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-[#1B365D] text-white"
                        : "text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {item.badge && item.badge > 0 ? (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[12px] font-semibold tabular-nums ${
                          active
                            ? "bg-white text-[#1B365D]"
                            : "border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"
                        }`}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}

              {/* Subtle divider separating More Features */}
              <div className="my-4 border-t border-[#E2E8F0]" />

              <button
                type="button"
                onClick={() => handleNavClick(() => setPrincipalPage("more"))}
                aria-current={principalPage === "more" ? "page" : undefined}
                className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-3 text-[15px] font-medium transition-colors cursor-pointer ${
                  principalPage === "more"
                    ? "bg-[#1B365D] text-white"
                    : "text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                }`}
              >
                <LayoutGrid className="h-[18px] w-[18px]" />
                <span>More Features</span>
              </button>
            </div>
          ) : (
            <div className="space-y-1">
              <div className="mb-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
                <p className="text-[12px] font-medium text-[#64748B]">
                  Teacher Portal
                </p>
                <p className="mt-0.5 text-[14px] font-semibold text-[#0F172A]">
                  {currentTeacher.name}
                </p>
                <p className="text-[12px] text-[#64748B]">
                  {currentTeacher.subject}
                </p>
              </div>
              {teacherNavItems.map((item) => {
                const active = teacherPage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      handleNavClick(() => setTeacherPage(item.id))
                    }
                    aria-current={active ? "page" : undefined}
                    className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-3 text-[15px] font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-[#1B365D] text-white"
                        : "text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </nav>

        {/* Subtle Sidebar Footer */}
        <div className="border-t border-[#E2E8F0] px-4 py-3.5 text-[12px] text-[#64748B] leading-relaxed">
          <p className="font-medium text-[#475569]">Metaract SchoolDesk</p>
          <p>Demo Prototype by Metaract Studio • metaract.studio</p>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-h-screen flex-col min-[1180px]:pl-[240px]">
        {/* Minimal Top Header Bar (64px high) */}
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#E2E8F0] bg-white px-4 sm:px-6 lg:px-8">
          {/* Left: Menu Button + Clickable School & Principal Name */}
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg border border-[#E2E8F0] p-2 text-[#334155] hover:bg-[#F8FAFC] min-[1180px]:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setIsSchoolCustomizerOpen(true)}
              title="Click to customize School Name & Principal Name"
              className="group flex min-w-0 items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-[#F8FAFC] cursor-pointer"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-[15px] font-bold text-[#0F172A]">
                    {data.schoolName}
                  </span>
                  <Pencil className="h-3.5 w-3.5 shrink-0 text-[#94A3B8] opacity-70 group-hover:text-[#1B365D] group-hover:opacity-100" />
                </div>
                <p className="truncate text-[13px] text-[#64748B]">
                  {viewRole === "principal"
                    ? data.principalName
                    : `${currentTeacher.name} (${currentTeacher.subject}) · ${data.principalName}`}
                </p>
              </div>
            </button>
          </div>

          {/* Right: Segmented Toggle + Change History + Reset Demo */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {/* 2-Option Segmented Toggle: Principal | Teacher */}
            <div
              className="inline-flex rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5"
              role="group"
              aria-label="Switch view role"
            >
              <button
                type="button"
                onClick={() => setViewRole("principal")}
                aria-pressed={viewRole === "principal"}
                className={`rounded-md px-3.5 py-1.5 text-[14px] font-semibold transition-colors cursor-pointer ${
                  viewRole === "principal"
                    ? "bg-[#1B365D] text-white"
                    : "text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                Principal
              </button>
              <button
                type="button"
                onClick={() => setViewRole("teacher")}
                aria-pressed={viewRole === "teacher"}
                className={`rounded-md px-3.5 py-1.5 text-[14px] font-semibold transition-colors cursor-pointer ${
                  viewRole === "teacher"
                    ? "bg-[#1B365D] text-white"
                    : "text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                Teacher
              </button>
            </div>

            {/* Change History Button */}
            <button
              type="button"
              onClick={() => setIsChangeHistoryOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-[14px] font-medium text-[#334155] hover:bg-[#F8FAFC] hover:border-[#CBD5E1] cursor-pointer whitespace-nowrap"
            >
              <History className="h-4 w-4 text-[#64748B]" />
              <span className="hidden sm:inline">Change History</span>
            </button>

            {/* Subtle Reset Demo Icon Button */}
            <button
              type="button"
              onClick={resetDemo}
              title="Reset Demo Data"
              aria-label="Reset Demo"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="no-print flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-[1140px]">
            {viewRole === "principal" ? (
              <>
                {principalPage === "today" && <TodayScreen />}
                {principalPage === "attendance" && <StaffAttendanceScreen />}
                {principalPage === "salary" && <SalaryLeavesScreen />}
                {principalPage === "students" && <StudentsFeesScreen />}
                {principalPage === "more" && <MoreFeaturesScreen />}
              </>
            ) : (
              <>
                {teacherPage === "my-salary" && <TeacherMySalaryScreen />}
                {teacherPage === "apply-leave" && <TeacherApplyLeaveScreen />}
                {teacherPage === "my-class" && <TeacherMyClassScreen />}
              </>
            )}
          </div>
        </main>

        {/* Subtle Bottom Footer */}
        <footer className="no-print border-t border-[#E2E8F0] bg-white/60 px-6 py-3.5 text-center text-[13px] text-[#64748B]">
          <span className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <Image
              src={metaractLogo}
              alt=""
              width={20}
              height={20}
              className="h-5 w-5 rounded-[5px] ring-1 ring-[#E7DCCB]"
            />
            <span>
              Demo Prototype by{" "}
              <span className="font-medium text-[#475569]">Metaract Studio</span>{" "}
              • metaract.studio
            </span>
          </span>
        </footer>
      </div>

      {/* Global Overlays, Modals, Drawers, Toast */}
      <ToastBar />
      <SalaryMathModal />
      <PayslipModal />
      <AssignSubstituteDrawer />
      <SalaryRulesDrawer />
      <ChangeHistoryDrawer />
      <SchoolProfileModal />
    </div>
  );
}
