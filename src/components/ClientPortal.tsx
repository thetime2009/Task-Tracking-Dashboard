/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { Order, ProductionStatus, SystemNotification } from "../types";
import { initialClients } from "../data";
import { 
  Search, 
  Filter, 
  Bell, 
  Layers, 
  Hash, 
  Clock, 
  ClipboardCheck,
  ChevronRight,
  Package,
  Activity,
  AlertCircle,
  Truck,
  CheckCircle2,
  X,
  Image as ImageIcon,
  Edit2,
  Check,
  Eye,
  Info,
  ExternalLink,
  ChevronDown,
  Settings
} from "lucide-react";

interface ClientPortalProps {
  orders: Order[];
  clientName: string;
  notifications: SystemNotification[];
  onMarkNotificationAsRead: (id: string) => void;
  onClearAllNotifications: () => void;
  onUpdateOrderFields?: (orderId: string, fields: Partial<Order>) => void;
  clients?: Array<{ name: string; id: string; fullName: string }>;
}

// Helper to convert share links (Google Drive, Dropbox) into raw image URLs
function transformShareUrl(url: string | undefined): string {
  if (!url) return "";
  const clean = url.trim();

  // Convert Google Drive share links
  if (clean.includes("drive.google.com")) {
    const match = clean.match(/\/d\/([a-zA-Z0-9-_]+)/) || clean.match(/id=([a-zA-Z0-9-_]+)/);
    if (match && match[1]) {
      // Use lh3.googleusercontent.com which bypasses authorization and embeds perfectly
      return `https://lh3.googleusercontent.com/d/${match[1]}`;
    }
  }

  // Convert Dropbox share link
  if (clean.includes("dropbox.com")) {
    return clean.replace("www.dropbox.com", "dl.dropboxusercontent.com").replace("?dl=0", "").replace("&dl=0", "");
  }

  return clean;
}

interface ImageWithFallbackProps {
  url: string | undefined;
  alt: string;
  className?: string;
  defaultFallback?: string;
}

const ImageWithFallback: React.FC<ImageWithFallbackProps> = ({ url, alt, className = "object-cover w-full h-full hover:scale-105 transition-transform duration-200", defaultFallback }) => {
  const cleanUrl = url?.trim() || "";
  const googleDriveId = useMemo(() => {
    if (cleanUrl.includes("drive.google.com")) {
      const match = cleanUrl.match(/\/d\/([a-zA-Z0-9-_]+)/) || cleanUrl.match(/id=([a-zA-Z0-9-_]+)/);
      return match && match[1] ? match[1] : null;
    }
    return null;
  }, [cleanUrl]);

  const initialSrc = useMemo(() => {
    if (!cleanUrl) return "";
    if (googleDriveId) {
      return `https://lh3.googleusercontent.com/d/${googleDriveId}`;
    }
    return transformShareUrl(cleanUrl);
  }, [cleanUrl, googleDriveId]);

  const [imgSrc, setImgSrc] = useState<string>(initialSrc);
  const [hasError, setHasError] = useState(!initialSrc);
  const [retryCount, setRetryCount] = useState(0);

  // Sync state with prop updates
  React.useEffect(() => {
    setImgSrc(initialSrc);
    setHasError(!initialSrc);
    setRetryCount(0);
  }, [initialSrc]);

  const handleError = () => {
    if (googleDriveId && retryCount === 0) {
      // Fallback 1: Google Drive thumbnail endpoint
      setImgSrc(`https://drive.google.com/thumbnail?id=${googleDriveId}&sz=w1000`);
      setRetryCount(1);
    } else if (googleDriveId && retryCount === 1) {
      // Fallback 2: Direct uc view URL
      setImgSrc(`https://drive.google.com/uc?export=view&id=${googleDriveId}`);
      setRetryCount(2);
    } else {
      setHasError(true);
      if (defaultFallback) {
        setImgSrc(defaultFallback);
      }
    }
  };

  if (!cleanUrl) {
    return (
      <div className="flex flex-col items-center justify-center py-4 text-center">
        <span className="text-sm font-extrabold text-rose-500 tracking-wide font-sans animate-pulse">
          รอเดท
        </span>
        <span className="text-[9px] text-slate-400 mt-1">ยังไม่มีข้อมูลรูปภาพ</span>
      </div>
    );
  }

  if (hasError && !defaultFallback) {
    return (
      <div className="flex flex-col items-center justify-center p-3 text-center min-h-[100px] bg-slate-50 rounded-lg">
        <ExternalLink className="w-5 h-5 text-indigo-400 mb-1 animate-pulse" />
        <a
          href={cleanUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[10px] text-blue-650 font-bold hover:underline break-all block max-w-full px-1"
        >
          เปิดดูรูปภาพในแถบใหม่ ↗
        </a>
        <span className="text-[8px] text-slate-400 mt-1">รูปความละเอียดสูงปลอดภัย</span>
      </div>
    );
  }

  // Double check to make sure imgSrc is never empty when rendering the img tag
  if (!imgSrc) {
    return null;
  }

  return (
    <div className="relative w-full h-full flex items-center justify-center group/img">
      <img
        src={imgSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        className={className}
        onError={handleError}
      />
      <a
        href={cleanUrl}
        target="_blank"
        rel="noopener noreferrer"
        title="เปิดรูปในแท็บใหม่"
        className="absolute bottom-1 right-1 bg-black/60 hover:bg-black/80 text-white rounded p-1 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center text-[8px] font-sans gap-0.5 cursor-pointer"
      >
        <ExternalLink className="w-3 h-3" />
      </a>
    </div>
  );
};

// 4 Simplified statuses requested by the user
interface SimplifiedStatusInfo {
  step: number; // 0: กำลังผลิต, 1: ส่งชุบ, 2: เตรียมส่ง, 3: สำเร็จ
  label: string;
  color: string;
  borderColor: string;
  textColor: string;
  progressPercent: number;
}

function getSimplifiedStatus(status: ProductionStatus): SimplifiedStatusInfo {
  switch (status) {
    case ProductionStatus.PRODUCING:
      return {
        step: 0,
        label: "กำลังผลิต",
        color: "bg-orange-500",
        borderColor: "border-orange-200",
        textColor: "text-orange-700",
        progressPercent: 25
      };
    case ProductionStatus.PLATING:
      return {
        step: 1,
        label: "ส่งชุป",
        color: "bg-amber-500",
        borderColor: "border-amber-200",
        textColor: "text-amber-700",
        progressPercent: 50
      };
    case ProductionStatus.READY_TO_SHIP:
      return {
        step: 2,
        label: "เตรียมส่ง",
        color: "bg-blue-600",
        borderColor: "border-blue-200",
        textColor: "text-blue-700",
        progressPercent: 75
      };
    case ProductionStatus.COMPLETED:
      return {
        step: 3,
        label: "เสร็จสิ้น",
        color: "bg-emerald-600",
        borderColor: "border-emerald-200",
        textColor: "text-emerald-700",
        progressPercent: 100
      };
    default:
      return {
        step: 0,
        label: "กำลังผลิต",
        color: "bg-orange-400",
        borderColor: "border-orange-100",
        textColor: "text-orange-600",
        progressPercent: 15
      };
  }
}

// SVG cylinder design with exact dimensions parsed
function CylinderSVG({ size, designType }: { size: string; designType?: string }) {
  // Parse dimensions such as "180x140x500" or "180/160x70x500"
  let od = 180;
  let id = 140;
  let height = 500;

  try {
    const parts = size.toLowerCase().split("x");
    if (parts.length >= 3) {
      const parentParts = parts[0].split("/");
      od = parseFloat(parentParts[0]) || 180;
      id = parseFloat(parts[1]) || 140;
      height = parseFloat(parts[2]) || 500;
    }
  } catch (err) {
    // fallback
  }

  return (
    <svg viewBox="0 0 200 180" className="w-full h-full max-h-[220px] mx-auto filter drop-shadow-xs">
      <defs>
        <linearGradient id="metalGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#94a3b8" />
          <stop offset="35%" stopColor="#e2e8f0" />
          <stop offset="75%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
        <pattern id="gridOverlay" width="8" height="8" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="4" r="1.2" fill="#475569" opacity="0.35" />
          <line x1="0" y1="4" x2="8" y2="4" stroke="#cbd5e1" strokeWidth="0.4" opacity="0.5" />
          <line x1="4" y1="0" x2="4" y2="8" stroke="#cbd5e1" strokeWidth="0.4" opacity="0.5" />
        </pattern>
      </defs>

      {/* Main Cylinder body */}
      <rect x="52" y="32" width="96" height="114" fill="url(#metalGrad)" rx="2" />
      <rect x="54" y="34" width="92" height="110" fill="url(#gridOverlay)" rx="2" />

      {/* Top Cap */}
      <ellipse cx="100" cy="32" rx="48" ry="10" fill="#64748b" stroke="#475569" strokeWidth="0.8" />
      <ellipse cx="100" cy="32" rx="36" ry="6" fill="#1e293b" />

      {/* Bottom Cap */}
      <ellipse cx="100" cy="146" rx="48" ry="10" fill="url(#metalGrad)" stroke="#334155" strokeWidth="0.8" />

      {/* Height Ruler Annotation */}
      <line x1="28" y1="32" x2="28" y2="146" stroke="#f43f5e" strokeWidth="1" strokeDasharray="3,3" />
      <path d="M25,36 L28,32 L31,36" fill="none" stroke="#f43f5e" strokeWidth="1" />
      <path d="M25,142 L28,146 L31,142" fill="none" stroke="#f43f5e" strokeWidth="1" />
      <text x="10" y="93" fill="#f43f5e" className="text-[9px] font-mono font-bold">H: {height}m</text>

      {/* Outer Diameter Ruler */}
      <line x1="52" y1="165" x2="148" y2="162" stroke="#2563eb" strokeWidth="1" strokeDasharray="3,3" />
      <path d="M58,162 L52,165 L58,168" fill="none" stroke="#2563eb" strokeWidth="1" />
      <path d="M142,159 L148,162 L142,165" fill="none" stroke="#2563eb" strokeWidth="1" />
      <text x="100" y="176" fill="#2563eb" textAnchor="middle" className="text-[9px] font-mono font-bold">OD: ø{od}mm</text>

      {/* Inner diameter circle dashed indicator */}
      <ellipse cx="100" cy="32" rx="28" ry="4.5" fill="none" stroke="#059669" strokeWidth="1" strokeDasharray="2,2" />
      <text x="100" y="20" fill="#059669" textAnchor="middle" className="text-[8px] font-mono font-bold">ID: ø{id}mm</text>

      {/* Center metadata */}
      <text x="100" y="90" fill="#1e293b" textAnchor="middle" className="text-[7px] font-mono font-bold bg-white/70 py-0.5 px-1 rounded">
        {designType && designType.length > 20 ? designType.substring(0, 18) + "..." : designType}
      </text>
    </svg>
  );
}

export default function ClientPortal({
  orders,
  clientName,
  notifications,
  onMarkNotificationAsRead,
  onClearAllNotifications,
  onUpdateOrderFields,
  clients
}: ClientPortalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [expandedDetails, setExpandedDetails] = useState<Record<string, boolean>>({});
  
  // Custom states added for visual uploads/switches
  const [isEditingImage, setIsEditingImage] = useState<Record<string, boolean>>({});
  const [tempImageUrls, setTempImageUrls] = useState<Record<string, string>>({});
  
  const [isEditingImage1, setIsEditingImage1] = useState<Record<string, boolean>>({});
  const [tempImageUrls1, setTempImageUrls1] = useState<Record<string, string>>({});
  
  const [isEditingImage2, setIsEditingImage2] = useState<Record<string, boolean>>({});
  const [tempImageUrls2, setTempImageUrls2] = useState<Record<string, string>>({});
  
  // PO editing states for clients/admins convenience
  const [isEditingPo, setIsEditingPo] = useState<Record<string, boolean>>({});
  const [tempPoNos, setTempPoNos] = useState<Record<string, string>>({});

  // Default to false to satisfy "ไม่ต้องแสดงงานเสร็จ" (do not show completed items by default)
  const [showCompleted, setShowCompleted] = useState(false);

  // Filter client-specific orders
  const clientOrders = useMemo(() => {
    return orders.filter(o => o.clientName.toLowerCase().includes(clientName.toLowerCase()));
  }, [orders, clientName]);

  // Handle live search & status filtering & completed suppression
  const filteredOrders = useMemo(() => {
    return clientOrders.filter(order => {
      // 1. PO Number or Quo number or Design Type search matching
      const matchesSearch = 
        order.quoNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.size.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (order.poNo && order.poNo.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (order.designType && order.designType.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (order.remarks && order.remarks.toLowerCase().includes(searchQuery.toLowerCase()));
      
      // 2. 4-Simplified Status selection filtering
      const simp = getSimplifiedStatus(order.status);
      const matchesStatus = selectedStatus === "ALL" || simp.label === selectedStatus;
      
      // 3. Implements "ไม่ต้องแสดงงานเสร็จ" unless the showCompleted flag is toggled on inside the dashboard
      const isFinished = order.status === ProductionStatus.COMPLETED;
      const matchesCompletionFilter = showCompleted || !isFinished;

      return matchesSearch && matchesStatus && matchesCompletionFilter;
    });
  }, [clientOrders, searchQuery, selectedStatus, showCompleted]);

  // Client metrics calculations
  const metrics = useMemo(() => {
    const total = clientOrders.length;
    
    // We map internal state values to calculate correct simplified metrics
    const ongoing = clientOrders.filter(o => o.status !== ProductionStatus.COMPLETED).length;
    const completed = clientOrders.filter(o => o.status === ProductionStatus.COMPLETED).length;

    return { total, ongoing, completed };
  }, [clientOrders]);

  // Client notifications specific to them
  const clientNotifications = useMemo(() => {
    return notifications.filter(n => n.clientName.toLowerCase().includes(clientName.toLowerCase()));
  }, [notifications, clientName]);

  const unreadNotificationsCount = useMemo(() => {
    return clientNotifications.filter(n => !n.read).length;
  }, [clientNotifications]);

  const toggleExpand = (id: string) => {
    setExpandedDetails(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleEditImageInitiate = (orderId: string, currentVal: string) => {
    setTempImageUrls(prev => ({ ...prev, [orderId]: currentVal }));
    setIsEditingImage(prev => ({ ...prev, [orderId]: true }));
  };

  const handleSaveImage = (orderId: string) => {
    if (onUpdateOrderFields) {
      onUpdateOrderFields(orderId, { imageUrl: tempImageUrls[orderId] || "" });
    }
    setIsEditingImage(prev => ({ ...prev, [orderId]: false }));
  };

  const handleEditImage1Initiate = (orderId: string, currentVal: string) => {
    setTempImageUrls1(prev => ({ ...prev, [orderId]: currentVal }));
    setIsEditingImage1(prev => ({ ...prev, [orderId]: true }));
  };

  const handleSaveImage1 = (orderId: string) => {
    if (onUpdateOrderFields) {
      onUpdateOrderFields(orderId, { imageUrl1: tempImageUrls1[orderId] || "" });
    }
    setIsEditingImage1(prev => ({ ...prev, [orderId]: false }));
  };

  const handleEditImage2Initiate = (orderId: string, currentVal: string) => {
    setTempImageUrls2(prev => ({ ...prev, [orderId]: currentVal }));
    setIsEditingImage2(prev => ({ ...prev, [orderId]: true }));
  };

  const handleSaveImage2 = (orderId: string) => {
    if (onUpdateOrderFields) {
      onUpdateOrderFields(orderId, { imageUrl2: tempImageUrls2[orderId] || "" });
    }
    setIsEditingImage2(prev => ({ ...prev, [orderId]: false }));
  };

  const handleEditPoInitiate = (orderId: string, currentVal: string) => {
    setTempPoNos(prev => ({ ...prev, [orderId]: currentVal }));
    setIsEditingPo(prev => ({ ...prev, [orderId]: true }));
  };

  const handleSavePo = (orderId: string) => {
    if (onUpdateOrderFields) {
      onUpdateOrderFields(orderId, { poNo: tempPoNos[orderId] || "" });
    }
    setIsEditingPo(prev => ({ ...prev, [orderId]: false }));
  };

  // Safe fallback profile matching or generic placeholder
  const clientInfo = useMemo(() => {
    const displayClients = clients && clients.length > 0 ? clients : initialClients;
    return displayClients.find(c => c.name.toLowerCase() === clientName.toLowerCase()) || {
      name: clientName,
      fullName: `บริษัท ${clientName}`
    };
  }, [clientName, clients]);

  return (
    <div id="visual-client-portal-root" className="space-y-6 font-sans w-full">
      {/* FULL-WIDTH MAIN FLOW DESIGN (Hides finished by default, displays big product image) */}
      <div className="space-y-6">
        {/* Dynamic header panel */}
        <div className="bg-white rounded-2xl p-6 border border-slate-300 shadow-xs relative overflow-hidden">
          <div className="absolute right-0 top-0 w-36 h-36 bg-indigo-50 rounded-full blur-3xl opacity-60 -z-10" />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-950 mt-2">
                {clientInfo.fullName}
              </h2>
              <p className="text-xs text-slate-800 font-semibold mt-1">
                หน้าควบคุมติดตามความคืบงานผลิตตะแกรงกรองอุตสาหกรรม และดาวน์โหลดสเปค
              </p>
            </div>

            {/* Switch option to show completed tasks */}
            <div className="flex items-center gap-2 bg-slate-100 p-2.5 rounded-xl border border-slate-300 shrink-0 self-start shadow-xs">
              <input 
                id="show-completed-toggle"
                type="checkbox" 
                checked={showCompleted}
                onChange={(e) => setShowCompleted(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-700 focus:ring-indigo-500 cursor-pointer border-slate-400"
              />
              <label htmlFor="show-completed-toggle" className="text-xs font-black text-slate-900 cursor-pointer select-none">
                แสดงงานที่สำเร็จแล้ว
              </label>
            </div>
          </div>
        </div>

        {/* Quick Portal Metrics Box */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-300 shadow-xs">
            <div className="flex items-center gap-2 text-[10px] font-black text-slate-700 uppercase">
              <Layers className="w-3.5 h-3.5 text-indigo-600" />
              <span>งานสั่งทำทั้งหมด</span>
            </div>
            <p className="text-lg font-black text-slate-950 mt-1">{metrics.total} <span className="text-xs font-bold text-slate-600">รายการ</span></p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-300 shadow-xs bg-amber-50/40">
            <div className="flex items-center gap-2 text-[10px] font-black text-amber-900 uppercase">
              <Activity className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
              <span>กำลังผลิต-ส่งมอบ</span>
            </div>
            <p className="text-lg font-black text-amber-950 mt-1">{metrics.ongoing} <span className="text-xs font-bold text-amber-800">รายการ</span></p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-300 shadow-xs bg-emerald-50/40">
            <div className="flex items-center gap-2 text-[10px] font-black text-emerald-900 uppercase">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>เสร็จสมบูรณ์แล้ว</span>
            </div>
            <p className="text-lg font-black text-emerald-950 mt-1">{metrics.completed} <span className="text-xs font-bold text-emerald-800">รายการ</span></p>
          </div>
        </div>

        {/* Filters and search box */}
        <div className="bg-white p-4 rounded-xl border border-slate-300 shadow-xs flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-600" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="🔍 ค้นหาด้วย เลขที่ใบสั่งซื้อ (Quo), เลข PO, หรือขนาดตะแกรง..."
              className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-9 pr-4 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none placeholder-slate-500 text-slate-900 font-bold"
            />
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 border border-slate-300 px-2 py-0.5 rounded-lg shrink-0">
            <span className="text-[10px] font-black text-slate-700 uppercase flex items-center gap-1">
              <Filter className="w-3 h-3" /> สถานะ:
            </span>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="bg-transparent border-0 text-xs text-slate-900 font-extrabold pr-5 py-1.5 focus:ring-0 focus:outline-none cursor-pointer"
            >
              <option value="ALL">แสดงทุกขั้นตอน</option>
              <option value="กำลังผลิต">🛠️ กำลังผลิต</option>
              <option value="ส่งชุป">⚡ ส่งชุป</option>
              <option value="เตรียมส่ง">📦 เตรียมส่ง</option>
              <option value="เสร็จสิ้น">✅ เสร็จสิ้น</option>
            </select>
          </div>
        </div>
        {/* CARD GRID OF PORTAL ORDERS */}
        <div className="space-y-6">
          {filteredOrders.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-slate-200/60 shadow-xs">
              <Package className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <h4 className="text-sm font-bold text-slate-800">ไม่พบคิวผลิตที่ท่านตรวจสอบ</h4>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                {showCompleted 
                  ? "กรุณาลองป้อนสเปค ค้นหาด้วยตัวอักษรอื่น หรือกดยกเลิกการกรอง"
                  : "ไม่พบคิวงานที่ค้างผลิต ระบบซ่อนใบสั่งซื้อที่สำเร็จแล้วโดยอัตโนมัติ คลิกปุ่ม 'แสดงงานที่สำเร็จแล้ว' ด้านบนเพื่อดูรายการประวัติของท่าน"}
              </p>
            </div>
          ) : (
            filteredOrders.map(order => {
              const simp = getSimplifiedStatus(order.status);
              const isDetailsOpen = !!expandedDetails[order.id];
              const isEditingLink = !!isEditingImage[order.id];
              const isEditingLink1 = !!isEditingImage1[order.id];
              const isEditingLink2 = !!isEditingImage2[order.id];
              const isEditingPoActive = !!isEditingPo[order.id];
              const showsPhoto = !!order.imageUrl;

              // Parsing dates dynamically and matching layout
              const parseThaiDate = (dateStr: string) => {
                const parts = dateStr.split("/");
                const d = Number(parts[0]) || 1;
                const m = Number(parts[1]) || 1;
                const y = Number(parts[2]) || 2567;
                const ceYear = y > 2400 ? y - 543 : y;
                return new Date(ceYear, m - 1, d);
              };

              const formatThaiDate = (date: Date) => {
                const months = [
                  "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.",
                  "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."
                ];
                return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear() + 543}`;
              };

              const orderDate = parseThaiDate(order.date);
              orderDate.setHours(0, 0, 0, 0);

              const parseFieldDate = (fText: string | undefined): Date => {
                if (!fText) return new Date(orderDate.getTime() + 14 * 24 * 60 * 60 * 1000);
                const parsed = parseThaiDate(fText);
                if (!fText.includes("/") || fText.split("/").length < 3) {
                  return new Date(orderDate.getTime() + 14 * 24 * 60 * 60 * 1000);
                }
                return parsed;
              };

              const requiredDate = parseFieldDate(order.requiredDate);
              requiredDate.setHours(0, 0, 0, 0);

              const deliveryDate = parseFieldDate(order.deliveryDate);
              deliveryDate.setHours(0, 0, 0, 0);

              const today = new Date();
              today.setHours(0, 0, 0, 0);

              // 1. Total Lead Time: วันที่ต้องการ - วันที่สั่งซื้อ
              const totalLeadTimeDiff = requiredDate.getTime() - orderDate.getTime();
              const totalLeadTimeDays = Math.max(1, Math.ceil(totalLeadTimeDiff / (1000 * 60 * 60 * 24)));

              // 2. Remaining Days: วันส่งงาน (หรือวันที่ต้องการ) - วันนี้ปัจจุบัน
              const isFinished = order.status === ProductionStatus.COMPLETED;
              const activeTargetDate = order.deliveryDate ? deliveryDate : requiredDate;
              const timeDiffTodayToTarget = activeTargetDate.getTime() - today.getTime();
              const daysRemaining = isFinished ? 0 : Math.max(0, Math.ceil(timeDiffTodayToTarget / (1000 * 60 * 60 * 24)));
              const hoursRemaining = daysRemaining * 24;

              // Fallback mockup photo to show realistic wire mesh filter cylinder screen
              const defaultVisualImage = "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=500&auto=format&fit=crop&q=60";
              const currentImageUrl = order.imageUrl ? transformShareUrl(order.imageUrl) : defaultVisualImage;

              return (
                <div 
                  key={order.id} 
                  id={`order-card-${order.id}`}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition-all duration-200 flex flex-col"
                >
                  
                  {/* Top Color strip corresponding to status */}
                  <div className={`h-1.5 w-full ${simp.color}`} />

                  {/* Primary Item Panel split: Left (Image), Middle (Specs), and Right (Step Tracker) */}
                  <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                    
                    {/* COLUMN 1: PRODUCT IMAGE VIEW (Spans 3 of 12 columns for a compact view) */}
                    <div className="md:col-span-3 space-y-4">
                      
                      {/* Image Frame Container */}
                      <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/80 relative overflow-hidden group min-h-[320px] flex items-center justify-center">
                        {showsPhoto ? (
                          <div className="relative w-full h-[290px] overflow-hidden rounded-lg bg-black/5 flex items-center justify-center">
                            <ImageWithFallback
                              url={order.imageUrl}
                              alt="ภาพชิ้นงานจากใบสั่งผลิต"
                              className="object-cover w-full h-full hover:scale-105 transition-transform duration-200"
                              defaultFallback={defaultVisualImage}
                            />
                          </div>
                        ) : (
                          <div className="w-full h-[290px] flex items-center justify-center bg-slate-100/50 rounded-lg">
                            <CylinderSVG size={order.size} designType={order.designType} />
                          </div>
                        )}
                      </div>

                      {/* Image edit link component */}
                      <div className="bg-slate-50/60 p-2.5 rounded-lg border border-slate-200 flex flex-col gap-1.5">
                        {isEditingLink ? (
                          <div className="space-y-2">
                            <span className="text-[10px] font-bold text-[#0066cc] block leading-none">🔗 วางลิงก์ภาพที่แชร์ไว้ (เช่น Google Drive, Dropbox, หรือเว็บทั่วไป):</span>
                            <div className="flex gap-1.5">
                              <input 
                                type="text"
                                value={tempImageUrls[order.id] || ""}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setTempImageUrls(prev => ({ ...prev, [order.id]: val }));
                                }}
                                placeholder="https://drive.google.com/file/d/..."
                                className="bg-white border border-slate-300 rounded text-[11px] p-1.5 flex-1 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800"
                              />
                              <button
                                onClick={() => handleSaveImage(order.id)}
                                className="bg-indigo-650 hover:bg-indigo-700 text-white font-bold text-[10px] px-3.5 py-1.5 rounded-md cursor-pointer transition-colors"
                              >
                                ตกลง
                              </button>
                            </div>
                            <span className="text-[9px] text-slate-400 block leading-tight">ระบบแปลงและแสดงลิงก์อัตโนมัติ</span>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between text-[11px] text-slate-500">
                            <span className="truncate max-w-[140px]">
                              {order.imageUrl ? "📁 แชร์รูปงานแล้ว" : "❔ ยังไม่ได้เพิ่มลิงก์รูปถ่ายส่วนตัว"}
                            </span>
                            <button
                              onClick={() => handleEditImageInitiate(order.id, order.imageUrl || "")}
                              className="text-[#0066cc] hover:underline font-bold flex items-center gap-0.5 cursor-pointer text-[10px]"
                            >
                              <Edit2 className="w-2.5 h-2.5" /> แนบลิงก์รูปชิ้นงาน
                            </button>
                          </div>
                        )}
                      </div>

                    </div>

                    {/* COLUMN 2: CORE PRODUCT SPECS (Spans 4 of 12 columns - middle layout) */}
                    <div className="md:col-span-4 space-y-4">
                      
                      {/* Flex wrapper for PO block and Status */}
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                        {/* PO. NO display section */}
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">
                            1. เลขที่ PO. สั่งซื้อ
                          </span>
                          
                          {isEditingPoActive ? (
                            <div className="flex items-center gap-1.5 mt-1">
                              <input
                                type="text"
                                value={tempPoNos[order.id] || ""}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setTempPoNos(prev => ({ ...prev, [order.id]: val }));
                                }}
                                className="bg-white border border-slate-350 rounded font-mono text-[11px] px-1 py-0.5 w-[110px]"
                                placeholder="PO-XXXXX"
                              />
                              <button
                                onClick={() => handleSavePo(order.id)}
                                className="bg-emerald-600 text-white p-1 rounded hover:bg-emerald-700"
                              >
                                <Check className="w-3 h-3" />
                              </button>
                              <button
                                onClick={() => setIsEditingPo(prev => ({ ...prev, [order.id]: false }))}
                                className="bg-slate-200 text-slate-600 p-1 rounded"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5 mt-1.5">
                              <span 
                                className="bg-slate-900 text-white font-mono font-extrabold text-[12px] px-3 py-1 rounded-lg shadow-xs text-center inline-block"
                                style={{ fontSize: "19px", width: "195px" }}
                              >
                                {order.poNo || "ยังไม่มีเลข PO"}
                              </span>
                              <button
                                onClick={() => handleEditPoInitiate(order.id, order.poNo || "")}
                                className="text-slate-400 hover:text-slate-700 p-1 text-[10px] flex items-center gap-0.5 cursor-pointer"
                                title="แก้ไขเลข PO"
                              >
                                <Edit2 className="w-2.5 h-2.5" /> <span>แก้</span>
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Status label display tag */}
                        <div className="text-right">
                          <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">
                            รหัสสัญญาโรงงาน
                          </span>
                          <span className="text-xs font-mono font-bold text-slate-650 block mt-1 bg-slate-100/80 px-2 py-0.5 rounded-md">
                            {order.quoNo}
                          </span>
                        </div>
                      </div>

                      {/* Info grid requested: 2.แบบบงาน / รายการสินค้า / จำนวน / หมายเหตุ */}
                      <div className="space-y-4 text-xs">
                        
                        <div>
                          <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">
                            2. รายการสินค้า และแบบงาน
                          </span>
                          <p 
                            className="text-[17px] font-extrabold italic text-slate-900 mt-1.5 leading-snug"
                            style={{ fontSize: "24px" }}
                          >
                            {order.designType}
                          </p>
                          <div className="mt-2 bg-indigo-50/50 border border-indigo-100/40 rounded-lg p-2.5">
                            <span className="text-[9.5px] text-slate-400 font-bold block uppercase tracking-wider">
                              ขนาดชิ้นงานผลิต (Size)
                            </span>
                            <p 
                              className="text-[18px] font-extrabold text-indigo-700 font-mono mt-1 leading-none tracking-wide"
                              style={{ fontSize: "23px" }}
                            >
                              📐 {order.size}
                            </p>
                          </div>
                        </div>

                        <div>
                          <span 
                            className="text-[10px] text-slate-400 font-bold block bg-slate-100/40 p-1 rounded inline-block px-2"
                            style={{ fontSize: "12px" }}
                          >
                            จำนวนสั่งทำ
                          </span>
                          <p 
                            className="text-slate-900 font-extrabold text-[17px] mt-1 pl-1"
                            style={{ fontSize: "27px" }}
                          >
                            {order.unitCount}
                          </p>
                        </div>

                        {/* Beautifully dynamic and synchronized delivery estimation dates */}
                        <div className="grid grid-cols-3 gap-3 border-t border-b border-slate-100 py-3">
                          <div>
                            <span className="text-[10px] text-slate-450 font-bold block bg-slate-100/40 p-1 rounded">
                              วันที่สั่งซื้อ (Order Date)
                            </span>
                            <p className="text-slate-800 font-bold text-[11px] mt-1.5 tracking-tight font-sans">
                              📅 {order.date}
                            </p>
                          </div>

                          <div>
                            <span className="text-[10px] text-slate-450 font-bold block bg-blue-50/70 p-1 rounded text-blue-700">
                              วันที่ต้องการ (Required Date)
                            </span>
                            <p className="text-blue-800 font-bold text-[12px] mt-1.5 tracking-tight font-sans">
                              🎯 {order.requiredDate || "ด่วนที่สุด"}
                            </p>
                          </div>

                          <div>
                            <span className="text-[10px] text-slate-455 font-bold block bg-indigo-50/70 p-1 rounded text-indigo-700">
                              วันที่ส่งงาน (Delivery Date)
                            </span>
                            <p className="text-indigo-800 font-bold text-[12px] mt-1.5 tracking-tight font-sans">
                              🚚 {order.deliveryDate || "รอยืนยันส่ง"}
                            </p>
                          </div>
                        </div>

                        <div 
                          className="bg-amber-50/40 p-3 rounded-lg border border-amber-100/50 space-y-1"
                          style={{ width: "890px", marginLeft: "0px" }}
                        >
                          <span className="font-semibold text-amber-800 text-[10px] block uppercase tracking-wider">
                            หมายเหตุข้อกำหนด:
                          </span>
                          <p className="text-slate-600 text-xs leading-relaxed italic">
                            {order.remarks || "— ไม่มีหมายเหตุข้อสั่งทำเพิ่มเติมสำรองไว้ —"}
                          </p>
                        </div>
                      </div>

                    </div>

                    {/* COLUMN 3: PRODUCTION STATUS PROGRESS SLIDER (Spans 5 of 12 columns - tracker layout) */}
                    <div className="md:col-span-5 space-y-4 w-full">
                      
                      {/* PRODUCTION STATUS PROGRESS SLIDER (4 steps: กำลังผลิต, ส่งชุบ, เตรียมส่ง, สำเร็จ) */}
                      <div 
                        className="bg-slate-50 rounded-xl p-4 border border-slate-200"
                        style={{ paddingBottom: "46px", height: "382.5px" }}
                      >
                        <span 
                          className="text-[10px] font-bold text-slate-450 uppercase tracking-widest block mb-4"
                          style={{ fontSize: "13px" }}
                        >
                          3. สถานะการผลิต (PRODUCTION STEP TRACKER)
                        </span>

                        <div className="bg-white p-5 rounded-2xl border border-orange-100/80 shadow-md flex flex-col gap-5">
                          
                          {/* Circular progress gauge container row */}
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 pb-4 border-b border-slate-100">
                            
                            {/* Circular progress ring and title */}
                            <div className="flex items-center gap-4">
                              <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
                                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                                  <circle
                                    cx="18"
                                    cy="18"
                                    r="16"
                                    className="stroke-slate-100"
                                    strokeWidth="3.5"
                                    fill="none"
                                  />
                                  <circle
                                    cx="18"
                                    cy="18"
                                    r="16"
                                    className="stroke-orange-400 transition-all duration-555"
                                    strokeWidth="3.5"
                                    strokeDasharray="100"
                                    strokeDashoffset={100 - (simp.step === 0 ? 25 : simp.step === 1 ? 50 : simp.step === 2 ? 75 : 100)}
                                    strokeLinecap="round"
                                    fill="none"
                                  />
                                </svg>
                                <div className="absolute inset-0 flex items-center justify-center">
                                  <Clock className="w-5 h-5 text-orange-500/80" />
                                </div>
                              </div>
                              <div>
                                <span className="text-[10px] font-black text-slate-500 block uppercase tracking-wider">
                                  เวลาคงเหลือผลิต-ส่งมอบ (TIME TO DELIVERY)
                                </span>
                                <p 
                                  className="text-[20px] font-black text-slate-900 mt-1 leading-none"
                                  style={{ fontSize: "33px", width: "169.328px", height: "46px" }}
                                >
                                  {daysRemaining} วัน <span className="text-sm font-bold text-slate-500">/ {hoursRemaining} ชั่วโมง</span>
                                </p>
                              </div>
                            </div>

                            {/* Lead time */}
                            <div 
                              className="flex items-center justify-between sm:justify-end gap-3 sm:border-l border-slate-100 sm:pl-4 flex-1"
                              style={{ height: "95px", width: "139.5px" }}
                            >
                              <div>
                                <span 
                                  className="text-[10px] font-black text-blue-600 block uppercase tracking-wider text-left sm:text-right"
                                  style={{ fontSize: "11px" }}
                                >
                                  LEAD TIME
                                </span>
                                <p 
                                  className="text-[19px] font-black text-[#0066cc] mt-1 text-left sm:text-right leading-none"
                                  style={{ width: "63.5156px", fontSize: "28px" }}
                                >
                                  {totalLeadTimeDays} วัน
                                </p>
                              </div>
                              <div className="w-9 h-9 rounded-full bg-blue-50 flex items-center justify-center border border-blue-100 text-[#0066cc] shrink-0">
                                <Clock className="w-4.5 h-4.5" />
                              </div>
                            </div>

                          </div>

                          {/* Horizontal Stepper */}
                          <div 
                            className="relative pt-2"
                            style={{ width: "405.828px", height: "70px" }}
                          >
                            {/* Outer Line Connecting dots */}
                            <div className="absolute top-[11px] left-3 right-3 h-[3px] bg-slate-100 -z-0" />
                            
                            {/* Inner Progress filled line */}
                            <div 
                              className="absolute top-[11px] left-3 h-[3px] bg-indigo-600 transition-all duration-300"
                              style={{ 
                                width: 
                                  simp.step === 0 ? "10%" : 
                                  simp.step === 1 ? "43%" :
                                  simp.step === 2 ? "76%" : "100%"
                              }}
                            />

                            {/* Steps loop */}
                            <div className="relative z-10 flex justify-between">
                              {[
                                { label: "กำลังผลิต", desc: "กระบวนการขึ้นรูป" },
                                { label: "ส่งชุบ", desc: "ชุบเคลือบผิวโลหะ" },
                                { label: "เตรียมส่ง", desc: "QC & บรรจุหีบห่อ" },
                                { label: "สำเร็จ", desc: "ส่งมอบงานเรียบร้อย" }
                              ].map((s, idx) => {
                                const isActive = simp.step === idx;
                                const isCompleted = simp.step > idx;

                                let statusLabelText = "ขั้นตอนถัดไป";
                                if (idx === 0) {
                                  statusLabelText = isCompleted ? "Completed (5 days)" : isActive ? "กำลังผลิต" : "รอเข้าคิวผลิต";
                                } else if (idx === 1) {
                                  statusLabelText = isCompleted ? "Completed (3 days)" : isActive ? "กำลังดำเนินการ" : "รอคิวกระบวนการ";
                                } else if (idx === 2) {
                                  statusLabelText = isCompleted ? "Completed" : isActive ? "In-Progress (estimated 10 days)" : "รอดำเนินงาน";
                                } else if (idx === 3) {
                                  statusLabelText = isCompleted ? "สำเร็จเรียบร้อย" : isActive ? "รอยืนยันส่งมอบ" : "เสร็จสิ้นตามเกณฑ์";
                                }

                                return (
                                  <div key={s.label} className="flex flex-col items-center flex-1 text-center px-0.5">
                                    {/* Visual circle bullet */}
                                    <div 
                                      className={`w-5.5 h-5.5 rounded-full flex items-center justify-center transition-all duration-200 border-2 font-mono text-[9px] font-extrabold ${
                                        isActive 
                                          ? "bg-indigo-600 border-indigo-600 text-white shadow-sm ring-4 ring-indigo-50" 
                                          : isCompleted 
                                            ? "bg-emerald-500 border-emerald-500 text-white" 
                                            : "bg-white border-slate-300 text-slate-400"
                                      }`}
                                      style={
                                        idx === 0 
                                          ? { paddingLeft: "0px", paddingTop: "0px", marginTop: "-6px" }
                                          : { marginTop: "-6px" }
                                      }
                                    >
                                      {isCompleted ? "✓" : idx + 1}
                                    </div>
                                    
                                    {/* Label text */}
                                    <span className={`text-[10px] font-bold mt-1.5 leading-none ${isActive ? "text-indigo-600" : isCompleted ? "text-emerald-600" : "text-slate-500"}`}>
                                      {s.label}
                                    </span>

                                    {/* Small helper description below step */}
                                    <span className={`text-[8px] font-medium mt-1 leading-none font-mono tracking-tight block ${isActive ? "text-indigo-500 font-semibold animate-pulse" : isCompleted ? "text-emerald-600" : "text-slate-400"}`}>
                                      {statusLabelText}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                        </div>

                        {/* Text summary of state */}
                        <div className="flex items-center gap-2 mt-4 bg-white/70 px-3 py-2 rounded-lg border border-slate-200/50 text-[10px] text-slate-550 leading-relaxed">
                          <Info className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                          <span>ขั้นตอนขณะนี้: <strong>{simp.label}</strong> — ทางทีมวิศวกรรมและโรงงาน ฟิลเทคพลัส ดำเนินการคิวงานอย่างระมัดระวังสูงสุดตามข้อกฎหมายและสเปคของลูกค้า</span>
                        </div>
                      </div>

                    </div>

                  </div>
                  {/* BOTTOM REVEAL BUTTON: อย่างอื่นคงไว้เหมือนเดิม (Raw Engineering specs, step timestamps) */}
                  <div className="border-t border-slate-100 bg-slate-50/60 p-3.5 flex items-center justify-between text-xs">
                    <span className="text-slate-450 font-medium font-mono text-[10px]">
                      คลิกดูรายละเอียดเชิงโครงสร้างและคิวโรงงานเพื่อความโปร่งใส
                    </span>

                    <button 
                      onClick={() => toggleExpand(order.id)}
                      className="bg-white hover:bg-slate-50 text-slate-700 font-bold border border-slate-250 py-1 px-3 rounded-lg text-[10px] flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span>{isDetailsOpen ? "▲ ซ่อนสเปคละเอียด" : "▼ แสดงข้อมูลเชิงลึก & คิวโรงงาน"}</span>
                    </button>
                  </div>

                  {/* EXPANDED SYSTEM SPECS & DETAILED FACTORY TIMELINE */}
                  {isDetailsOpen && (
                    <div className="bg-slate-50/20 border-t border-slate-200 p-5 grid grid-cols-1 md:grid-cols-2 gap-6 animate-fadeIn">
                      
                      {/* Structure Specification Table */}
                      <div className="bg-white p-4 rounded-xl border border-slate-200/60 space-y-3.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block border-b pb-2">
                          ⚙️ ข้อมูลทางเทคนิคตะกรังคุมคุณภาพ (Engineering Matrix)
                        </span>

                        <div className="space-y-2 text-xs">
                          <div className="flex justify-between p-1 hover:bg-slate-50 rounded">
                            <span className="text-slate-500 font-medium">เกรดส่วนบน/ฝาปิดด้านบน:</span>
                            <span className="text-slate-800 font-semibold">{order.rawMaterialTop || "ไม่ระบุ"}</span>
                          </div>
                          
                          <div className="flex justify-between p-1 hover:bg-slate-50 rounded">
                            <span className="text-slate-500 font-medium">เกรดส่วนล่าง/ฝาปิดด้านล่าง:</span>
                            <span className="text-slate-800 font-semibold">{order.rawMaterialBottom || "ไม่ระบุ"}</span>
                          </div>

                          <div className="flex justify-between p-1 hover:bg-slate-50 rounded">
                            <span className="text-slate-500 font-medium">ประเภทตะแกรงรูเหล็กแกนกลาง:</span>
                            <span className="text-slate-800 font-mono font-semibold">{order.gridInner || "ไม่ระบุ"}</span>
                          </div>

                          {order.gapSpace !== undefined && (
                            <div className="flex justify-between p-1 hover:bg-slate-50 rounded">
                              <span className="text-slate-500 font-medium">ระยะเว้นความห่างช่องว่าง (Gap Space):</span>
                              <span className="text-indigo-650 font-bold font-mono">{order.gapSpace} / mm</span>
                            </div>
                          )}

                          <div className="pt-2 border-t border-slate-100 flex justify-between font-bold text-slate-800">
                            <span>สถานะราคาสั่งทำ:</span>
                            <span className="text-slate-500 font-medium">ข้อมูลความลับบริษัท (Confidential)</span>
                          </div>
                        </div>

                        <div className="p-3 bg-indigo-50/30 rounded-lg text-[10px] text-slate-500 leading-relaxed border border-indigo-100/50">
                          ℹ️ ข้อมูลขนาดที่แสดงในแบบจำลอง (ID/OD/H) คำนวณจากใบสเปคมิลลิเมตรสำหรับการม้วนแผ่นแร่โลหะเกรดอุตสาหกรรมชิ้นต่อชิ้น
                        </div>
                      </div>

                      {/* Detailed factory sub-timestamps */}
                      <div className="bg-white p-4 rounded-xl border border-slate-200/60 space-y-4">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block border-b pb-2">
                          📋 ลำดับสแตมป์พนักงานโรงงาน (Factory Logs Timeline)
                        </span>

                        <div className="relative pl-6 space-y-5 text-xs">
                          {/* timeline line indicator */}
                          <div className="absolute left-2 top-2 bottom-2 w-[1.5px] bg-slate-200" />

                          {order.timeline && order.timeline.length > 0 ? (
                            order.timeline.map((event, eventIdx) => {
                              const isCompletedLog = event.completed;
                              
                              return (
                                <div key={eventIdx} className="relative">
                                  {/* bullet */}
                                  <div 
                                    className={`absolute -left-[20px] top-1 w-2.5 h-2.5 rounded-full border-2 ${
                                      isCompletedLog 
                                        ? "bg-emerald-500 border-white shadow-xs" 
                                        : "bg-white border-slate-300"
                                    }`}
                                  />
                                  <div>
                                    <div className="flex items-center justify-between">
                                      <span className={`font-bold ${isCompletedLog ? "text-slate-800" : "text-slate-400"}`}>
                                        {event.status}
                                      </span>
                                      <span className="text-[10px] text-slate-400 font-mono font-medium">
                                        {event.date}
                                      </span>
                                    </div>
                                    <p className={`text-[10px] mt-0.5 ${isCompletedLog ? "text-slate-500" : "text-slate-400 italic"}`}>
                                      {event.notes || "ยังไม่เข้าถึงขั้นตอนสายพัฒนานี้"}
                                    </p>
                                  </div>
                                </div>
                              );
                            })
                          ) : (
                            <p className="text-xs text-slate-400 italic py-4 text-center">ไม่มีข้อมูลไทม์ไลน์บันทึกขณะนี้</p>
                          )}
                        </div>
                      </div>

                    </div>
                  )}

                </div>
              );
            })
          )}
        </div>

      </div>

    </div>
  );
}
