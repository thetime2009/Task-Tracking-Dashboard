/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { User, ShieldAlert, FileText, Share2, Copy, Check } from "lucide-react";

interface NavbarProps {
  isAdminMode: boolean;
  onTogglePlayMode: (isAdmin: boolean) => void;
  currentClient: string;
}

export default function Navbar({ isAdminMode, onTogglePlayMode, currentClient }: NavbarProps) {
  const [copiedLink, setCopiedLink] = React.useState(false);

  const copyDemoPortalLink = () => {
    const origin = window.location.origin;
    const clientPath = `${origin}?client=${encodeURIComponent(currentClient)}`;
    navigator.clipboard.writeText(clientPath);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  return (
    <header className="bg-white border-b border-slate-200/80 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-4">
        {/* Left Brand Identity */}
        <div className="flex items-center gap-3">
          {/* Logo Brand Symbol */}
          <div className="w-10 h-10 rounded-lg bg-indigo-650 flex items-center justify-center text-white font-extrabold text-sm shadow-sm">
            FP
          </div>
          <div className="space-y-0.5">
            <h1 className="text-sm font-bold text-slate-900 tracking-tight flex items-center gap-1.5">
              FILTECH PLUS CO., LTD.
            </h1>
            <p className="text-[10px] text-slate-500 font-medium">
              ระบบติดตามงานผลิตตะแกรงกรองแบบวิศวกรรมเฉพาะบุคคล (Real-time Task Tracker)
            </p>
          </div>
        </div>

        {/* Right Nav Options: Toggle Mode and Deep Link Helpers */}
        <div className="flex items-center gap-2">
          {/* Active Mode indicator badge */}
          <div className="hidden md:flex items-center gap-1 bg-slate-50 border border-slate-200 p-1.5 rounded-lg text-xs font-semibold mr-2 text-slate-500">
            <span className="text-[10px] text-slate-400 mr-1">มุมมองจำลอง:</span>
            {isAdminMode ? (
              <span className="text-violet-650 flex items-center gap-1 font-bold">
                <ShieldAlert className="w-3.5 h-3.5" />
                แผงเจ้าหน้าที่โรงงาน (Admin)
              </span>
            ) : (
              <span className="text-emerald-700 flex items-center gap-1 font-bold">
                <User className="w-3.5 h-3.5" />
                ลูกค้า: {currentClient}
              </span>
            )}
          </div>

          {/* Quick toggle tab buttons */}
          <div className="inline-flex rounded-lg p-0.5 bg-slate-100 border border-slate-200 text-xs font-semibold">
            <button
              onClick={() => onTogglePlayMode(false)}
              className={`px-3 py-1.5 rounded-md flex items-center gap-1 transition-all cursor-pointer ${
                !isAdminMode 
                  ? "bg-white text-slate-800 shadow-xs" 
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>ลูกค้าเข้าใช้งาน</span>
            </button>
            <button
              onClick={() => onTogglePlayMode(true)}
              className={`px-3 py-1.5 rounded-md flex items-center gap-1 transition-all cursor-pointer ${
                isAdminMode 
                  ? "bg-indigo-600 text-white shadow-xs" 
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>ระบบหลังบ้าน</span>
            </button>
          </div>

          {/* Copy simulated share link */}
          {!isAdminMode && (
            <button
              onClick={copyDemoPortalLink}
              title="คัดลอกลิงก์ส่วนบุคคลสำหรับส่งให้ลูกค้าท่านนี้"
              className={`hidden sm:flex items-center gap-1.5 text-xs font-bold py-2 px-3 border rounded-lg transition-all cursor-pointer ${
                copiedLink 
                  ? "bg-emerald-50 text-emerald-600 border-emerald-300" 
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {copiedLink ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>คัดลอกพอร์ทัล {currentClient} สำเร็จ</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  <span>แชร์ลิงก์ด่วน</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
