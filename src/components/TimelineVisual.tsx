/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { TimelineEvent, ProductionStatus } from "../types";
import { 
  CheckCircle2, 
  Circle, 
  Clock, 
  Layers, 
  Hammer, 
  Flame, 
  Sparkles, 
  Truck, 
  CheckSquare,
  PackageCheck
} from "lucide-react";

interface TimelineVisualProps {
  timeline: TimelineEvent[];
  currentStatus: ProductionStatus;
}

export default function TimelineVisual({ timeline, currentStatus }: TimelineVisualProps) {
  // Map statuses to appropriate icons
  const getStatusIcon = (status: ProductionStatus, completed: boolean) => {
    const iconClass = completed 
      ? "w-6 h-6 text-emerald-600 dark:text-emerald-400" 
      : "w-6 h-6 text-slate-300 dark:text-slate-600";

    switch (status) {
      case ProductionStatus.PRODUCING:
        return <Hammer className={iconClass} />;
      case ProductionStatus.PLATING:
        return <Sparkles className={iconClass} />;
      case ProductionStatus.READY_TO_SHIP:
        return <PackageCheck className={iconClass} />;
      case ProductionStatus.COMPLETED:
        return <CheckCircle2 className="w-6 h-6 text-emerald-500" />;
      default:
        return <Circle className={iconClass} />;
    }
  };

  const getStatusBadge = (status: ProductionStatus) => {
    switch (status) {
      case ProductionStatus.COMPLETED:
        return "bg-emerald-100 text-emerald-800 border-emerald-200";
      case ProductionStatus.READY_TO_SHIP:
        return "bg-blue-100 text-blue-800 border-blue-200 animate-pulse";
      case ProductionStatus.PLATING:
        return "bg-amber-100 text-amber-800 border-amber-200";
      case ProductionStatus.PRODUCING:
        return "bg-orange-100 text-orange-800 border-orange-200";
      default:
        return "bg-slate-100 text-slate-800 border-slate-200";
    }
  };

  return (
    <div id="timeline-visual-root" className="space-y-6">
      <div className="flex items-center justify-between border-b pb-4 border-slate-100">
        <div>
          <h4 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-500" />
            สถานะปัจจุบันความคืบหน้างาน
          </h4>
          <p className="text-xs text-slate-500 mt-1">อัพเดทแบบเรียลไทม์จากระบบโรงงาน</p>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${getStatusBadge(currentStatus)}`}>
          {currentStatus}
        </span>
      </div>

      <div className="relative pl-6 space-y-6">
        {/* Connection Line */}
        <div className="absolute left-3 top-2 bottom-3 w-0.5 bg-slate-100" />

        {timeline.map((event, index) => {
          const isActiveStatus = event.status === currentStatus;
          const isPastStatus = event.completed && !isActiveStatus;

          return (
            <div key={event.id} className="relative flex gap-4 items-start">
              {/* Highlight active line connection segment */}
              {isPastStatus && (
                <div 
                  className="absolute left-[-11px] top-6 w-0.5 bg-emerald-500" 
                  style={{ height: "calc(100% + 24px)" }}
                />
              )}

              {/* Status Indicator Icon */}
              <div className="relative z-10 flex items-center justify-center bg-white rounded-full p-1 border border-slate-200 shadow-sm">
                {getStatusIcon(event.status, event.completed)}
              </div>

              {/* Content Card */}
              <div className={`flex-1 p-3 rounded-lg border transition-all ${
                isActiveStatus 
                  ? "bg-slate-50 border-slate-300 ring-2 ring-slate-100 font-medium scale-[1.01]" 
                  : event.completed
                  ? "bg-emerald-50/20 border-emerald-100"
                  : "bg-white border-slate-100 opacity-60"
              }`}>
                <div className="flex items-start justify-between gap-2">
                  <h5 className={`text-xs font-semibold ${
                    isActiveStatus 
                      ? "text-slate-900" 
                      : event.completed 
                      ? "text-emerald-700" 
                      : "text-slate-500"
                  }`}>
                    {event.status}
                  </h5>
                  <span className="text-[10px] font-mono text-slate-400 shrink-0">
                    {event.timestamp}
                  </span>
                </div>
                <p className={`text-xs mt-1 ${
                  isActiveStatus ? "text-slate-700" : "text-slate-500"
                }`}>
                  {event.description}
                </p>

                {isActiveStatus && (
                  <div className="mt-2 flex items-center gap-1.5 text-[10px] text-slate-500">
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-slate-500 animate-ping"></span>
                    <span>กำลังดำเนินการคิวงานช่วงนี้</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
