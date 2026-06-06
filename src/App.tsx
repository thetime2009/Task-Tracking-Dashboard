/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from "react";
import Navbar from "./components/Navbar";
import AdminPanel from "./components/AdminPanel";
import ClientPortal from "./components/ClientPortal";
import { Order, ProductionStatus, SystemNotification } from "./types";
import { initialOrders, initialClients, generateTimelineForStatus } from "./data";
import { importOrdersFromSheet } from "./lib/sheetsService";
import { 
  Info, 
  ArrowRight, 
  ChevronRight, 
  Sparkles, 
  Maximize2,
  Copy,
  Check,
  Bell,
  RefreshCw
} from "lucide-react";

// Helper to parse Thai/Buddhist or Christian Era dates formatted as "D/M/YYYY" or with times like "D/M/YYYY HH:MM" for descending sort.
function parseDateToSortValue(dateStr: string): number {
  if (!dateStr) return 0;
  
  const cleanStr = dateStr.trim();
  const datePart = cleanStr.split(/\s+/)[0]; // Get the "D/M/YYYY" date part
  const parts = datePart.split("/");
  if (parts.length === 3) {
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10);
    const year = parseInt(parts[2], 10);
    
    if (!isNaN(day) && !isNaN(month) && !isNaN(year)) {
      let hour = 0;
      let minute = 0;
      const timePart = cleanStr.split(/\s+/)[1];
      if (timePart) {
        const timeParts = timePart.split(":");
        if (timeParts.length >= 2) {
          hour = parseInt(timeParts[0], 10) || 0;
          minute = parseInt(timeParts[1], 10) || 0;
        }
      }
      return (year * 100000000) + (month * 100000) + (day * 1000) + (hour * 60) + minute;
    }
  }
  
  const parsed = Date.parse(cleanStr);
  return isNaN(parsed) ? 0 : parsed;
}

// Helper to guarantee that every order has a completely unique ID to prevent React list mapping key collisions and sorted from latest date downward
function sanitizeOrders(ordersList: Order[]): Order[] {
  const seenIds = new Set<string>();
  const mapped = ordersList.map((order, idx) => {
    let checkId = order.id ? String(order.id).trim() : "";
    if (!checkId || checkId === "-") {
      checkId = `ord-${order.quoNo || "quo"}-${idx}`;
    }
    let uniqueId = checkId;
    let suffix = 1;
    while (seenIds.has(uniqueId)) {
      uniqueId = `${checkId}-${suffix}`;
      suffix++;
    }
    seenIds.add(uniqueId);
    return {
      ...order,
      id: uniqueId
    };
  });

  return mapped.sort((a, b) => {
    return parseDateToSortValue(b.date) - parseDateToSortValue(a.date);
  });
}

export default function App() {
  // Main states
  const [orders, setOrdersState] = useState<Order[]>([]);

  // Wrap setOrders with sanitization helper to guarantee ID uniqueness
  const setOrders = (val: Order[] | ((prev: Order[]) => Order[])) => {
    setOrdersState(prev => {
      const next = typeof val === "function" ? val(prev) : val;
      return sanitizeOrders(next);
    });
  };
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [isAdminMode, setIsAdminMode] = useState<boolean>(true);
  const [currentClientName, setCurrentClientName] = useState<string>("ฟิลเทคพลัส");
  
  // UI indicators
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState<boolean>(true);
  const [copiedLink, setCopiedLink] = useState<string | null>(null);
  const [isAutoSyncing, setIsAutoSyncing] = useState<boolean>(false);
  const [syncStatus, setSyncStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  // 1. Initial State Loading with LocalStorage persistence & Google Sheets Sync
  useEffect(() => {
    const savedOrders = localStorage.getItem("filtech_orders");
    const savedNotifications = localStorage.getItem("filtech_notifications");
    
    if (savedOrders) {
      try {
        setOrders(JSON.parse(savedOrders));
      } catch (e) {
        setOrders(initialOrders);
      }
    } else {
      setOrders(initialOrders);
    }

    if (savedNotifications) {
      try {
        setNotifications(JSON.parse(savedNotifications));
      } catch (e) {
        setNotifications([]);
      }
    } else {
      // Create template initial notifications for demo
      const demoNotifications: SystemNotification[] = [
        {
          id: "notif-1",
          orderId: "ord-q-2969",
          quoNo: "Q-2969",
          clientName: "ฟิลเทคพลัส",
          title: "🚚 สินค้าถูกเริ่มดำเนินการจัดส่งแล้ว",
          message: "ชิ้นงานขนาด 180/186x143x248 ชิ้นงานชุด 2 ชิ้น จัดส่งผ่านระบบรถขนส่งสายเหนือแล้ว",
          timestamp: "6/6/2569 10:22 น.",
          read: false,
          statusType: ProductionStatus.READY_TO_SHIP
        },
        {
          id: "notif-2",
          orderId: "ord-q-3167",
          quoNo: "Q-3167",
          clientName: "ฟิลเทคพลัส",
          title: "⚡ เข้าสู่ขั้นตอนการผลิตชิ้นงาน",
          message: "เริ่มการม้วนตะแกรงในและเชื่อมประกอบฝา SPCC ขอบหนา 1.2 มม.",
          timestamp: "5/6/2569 15:45 น.",
          read: true,
          statusType: ProductionStatus.PRODUCING
        }
      ];
      setNotifications(demoNotifications);
    }

    // Auto sync from Google Sheet
    const defaultSheetUrl = "https://docs.google.com/spreadsheets/d/1LOegV_JXi_kECsIuZLX0WIptCEH5wGp9279whK5Em8o/edit?gid=1630561217#gid=1630561217";
    const performLiveSync = async () => {
      setIsAutoSyncing(true);
      setSyncStatus("loading");
      setAlertMessage("🔄 ระบบกำลังเชื่อมต่อซิงค์ตารางคิวงาน Google Sheets ปัจจุบัน...");
      try {
        const imported = await importOrdersFromSheet(defaultSheetUrl);
        if (imported && imported.length > 0) {
          const resolved = imported.map(o => ({
            ...o,
            timeline: o.timeline && o.timeline.length > 0 ? o.timeline : generateTimelineForStatus(o.quoNo, o.status, o.date)
          }));
          setOrders(resolved);
          setSyncStatus("success");
          setAlertMessage("🟢 ซิงค์ดึงคิวงานจาก Google Sheet ล่าสุดสำเร็จเป็นปัจจุบันแล้ว!");
          setTimeout(() => setAlertMessage(null), 5000);
        } else {
          throw new Error("Empty rows returned");
        }
      } catch (err) {
        console.warn("Auto-sync unauthenticated failed, checking fallback:", err);
        setSyncStatus("error");
        setAlertMessage("🟡 กำลังดึงสำรองข้อมูลท้องถิ่น (ลิงก์ชีตกรุณาตั้งแชร์แบบ 'ทุกคนที่มีลิงก์เข้าดูได้' หรือเข้าแผงกดล็อคอิน)");
        setTimeout(() => setAlertMessage(null), 8000);
      } finally {
        setIsAutoSyncing(false);
      }
    };

    performLiveSync();
  }, []);

  // Sync state fluctuations directly to persistence
  useEffect(() => {
    if (orders.length > 0) {
      localStorage.setItem("filtech_orders", JSON.stringify(orders));
    }
  }, [orders]);

  useEffect(() => {
    localStorage.setItem("filtech_notifications", JSON.stringify(notifications));
  }, [notifications]);

  // 2. Query URL Mapping (for secure custom viewer link simulation)
  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const clientParam = searchParams.get("client");

    if (clientParam) {
      const lowerParam = clientParam.toLowerCase();
      // Match query words
      if (lowerParam === "filtech" || lowerParam.includes("ฟิลเทค")) {
        setCurrentClientName("ฟิลเทคพลัส");
        setIsAdminMode(false);
      } else if (lowerParam === "scg" || lowerParam.includes("เอสซีจี")) {
        setCurrentClientName("บริษัท เอสซีจี เคมีคอลส์");
        setIsAdminMode(false);
      } else if (lowerParam === "siam-craft" || lowerParam.includes("สยามคราฟท์")) {
        setCurrentClientName("โรงงานสยามคราฟท์");
        setIsAdminMode(false);
      } else {
        // Safe customization
        setCurrentClientName(clientParam);
        setIsAdminMode(false);
      }
    }
  }, []);

  // Triggering new progress notifications when an order's status is edited
  const triggerNotification = (
    order: Order, 
    oldStatus: ProductionStatus, 
    newStatus: ProductionStatus
  ) => {
    const timeNowStr = `${new Date().toLocaleDateString("th-TH", {
      day: "numeric",
      month: "numeric",
      year: "numeric"
    })} ${new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })} น.`;

    const statusIcons: Record<string, string> = {
      [ProductionStatus.PRODUCING]: "🛠️",
      [ProductionStatus.PLATING]: "✨",
      [ProductionStatus.READY_TO_SHIP]: "📦",
      [ProductionStatus.COMPLETED]: "✅"
    };

    const emoji = statusIcons[newStatus] || "🔔";

    const newNotif: SystemNotification = {
      id: `notif-${Date.now()}`,
      orderId: order.id,
      quoNo: order.quoNo,
      clientName: order.clientName,
      title: `${emoji} อัพเดตงาน ${order.quoNo} เป็น [${newStatus}]`,
      message: `ชิ้นงานขนาด ${order.size} ได้เลื่อนสถานะการดำเนินงานในสายผลิตเข้าสู่ "${newStatus}" เรียบร้อย`,
      timestamp: timeNowStr,
      read: false,
      statusType: newStatus
    };

    setNotifications(prev => [newNotif, ...prev]);
    
    // Toast Alert notification display
    setAlertMessage(`แจ้งการเปลี่ยนแปลง: ${order.quoNo} ย้ายไปสถานะ "${newStatus}"!`);
    setTimeout(() => setAlertMessage(null), 5000);
  };

  // 3. Status Modification
  const handleUpdateStatus = (orderId: string, newStatus: ProductionStatus) => {
    setOrders(prevOrders => 
      prevOrders.map(order => {
        if (order.id === orderId) {
          const oldStatus = order.status;
          if (oldStatus !== newStatus) {
            // Generate full updated timeline dates
            const updatedTimeline = generateTimelineForStatus(order.quoNo, newStatus, order.date);
            
            // Async trigger notification to prevent hook race conditions
            setTimeout(() => triggerNotification(order, oldStatus, newStatus), 10);

            return {
              ...order,
              status: newStatus,
              timeline: updatedTimeline
            };
          }
        }
        return order;
      })
    );
  };

  // 3.5 Update specific fields (PO. No, Image URL, etc.)
  const handleUpdateOrderFields = (orderId: string, fields: Partial<Order>) => {
    setOrders(prevOrders =>
      prevOrders.map(order => order.id === orderId ? { ...order, ...fields } : order)
    );
  };

  // 4. Create Order
  const handleAddOrder = (newOrder: Order) => {
    // Generate standard timeline first
    newOrder.timeline = generateTimelineForStatus(newOrder.quoNo, newOrder.status, newOrder.date);
    
    setOrders(prev => [newOrder, ...prev]);
    
    // Notify
    const timeNowStr = "6/6/2569 14:30 น.";
    const startNotification: SystemNotification = {
      id: `notif-${Date.now()}`,
      orderId: newOrder.id,
      quoNo: newOrder.quoNo,
      clientName: newOrder.clientName,
      title: "📝 เพิ่มสัญญาสั่งผลิตใหม่เข้าในโคลด์ไลน์",
      message: `รายละเอียดวัตถุกรองขนาด ${newOrder.size} ปริมาณ ${newOrder.unitCount} ลูก พร้อมเข้าตรวจสอบคิวแผ่นงานเลสเซ็ตตามเวลา`,
      timestamp: timeNowStr,
      read: false,
      statusType: ProductionStatus.PRODUCING
    };

    setNotifications(prev => [startNotification, ...prev]);
    setAlertMessage(`สร้างและเตรียมสายผลิต ${newOrder.quoNo} บันทึกเรียบร้อย!`);
    setTimeout(() => setAlertMessage(null), 4000);
  };

  // 5. Delete Order
  const handleDeleteOrder = (orderId: string) => {
    setOrders(prev => prev.filter(o => o.id !== orderId));
  };

  // 5.5 Batch Import/Sync from Google Sheets
  const handleImportOrdersBatch = (imported: Order[], overwrite: boolean) => {
    if (overwrite) {
      // Overwrite current orders
      const resolved = imported.map(o => ({
        ...o,
        timeline: o.timeline && o.timeline.length > 0 ? o.timeline : generateTimelineForStatus(o.quoNo, o.status, o.date)
      }));
      setOrders(resolved);
      setAlertMessage(`นำเข้าทั้งหมดสำเร็จ! เขียนบันทึกทับ ${resolved.length} รายการ`);
    } else {
      // Merge unique of quoNo
      const existingQuoNos = new Set(orders.map(o => o.quoNo));
      const newlyAdded: Order[] = [];
      imported.forEach(o => {
        if (!existingQuoNos.has(o.quoNo)) {
          newlyAdded.push({
            ...o,
            timeline: o.timeline && o.timeline.length > 0 ? o.timeline : generateTimelineForStatus(o.quoNo, o.status, o.date)
          });
        }
      });

      if (newlyAdded.length > 0) {
        setOrders(prev => [...newlyAdded, ...prev]);
        setAlertMessage(`ผสานสำเร็จ! เพิ่มคิวรายการผลิตใหม่จำนวน ${newlyAdded.length} รายการ`);
      } else {
        setAlertMessage(`ไม่มีความเคลื่อนไหว: ทุกรายการไอดีตรวจพบซ้ำเดิมในระบบ`);
      }
    }
  };

  // 6. Notification helpers
  const handleMarkAsRead = (id: string) => {
    setNotifications(prev => 
      prev.map(n => n.id === id ? { ...n, read: true } : n)
    );
  };

  const handleClearAllNotifications = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const resetToFactoryDefaults = () => {
    if (window.confirm("ต้องการรีเซ็ตค่ากลับไปเป็นของเดิมเริ่มแรกใช่หรือไม่?")) {
      localStorage.removeItem("filtech_orders");
      localStorage.removeItem("filtech_notifications");
      setOrders(initialOrders);
      window.location.reload();
    }
  };

  // Dynamically extract and normalize client list from active orders (e.g. loaded from Google Sheets)
  const activeClients = useMemo(() => {
    const names: string[] = Array.from(new Set(orders.map(o => o.clientName || "").filter(Boolean)));
    
    // Fallback to defaults to prevent empty lists if state is clear
    const finalNames = names.length > 0 ? names : initialClients.map(c => c.name);

    return finalNames.map((name, index) => {
      const match = initialClients.find(c => c.name === name);
      if (match) return match;
      return {
        name,
        id: `client-dyn-${index}`,
        fullName: name.startsWith("บริษัท") ? name : `บริษัท ${name} จำกัด`
      };
    });
  }, [orders]);

  // Build simulated client list URL link for copying in instructions card
  const demoUrls = useMemo(() => {
    const origin = window.location.origin;
    return activeClients.map(c => ({
      name: c.name,
      url: `${origin}?client=${encodeURIComponent(c.name)}`
    }));
  }, [activeClients]);

  const copyDemoUrl = (url: string, name: string) => {
    navigator.clipboard.writeText(url);
    setCopiedLink(name);
    setTimeout(() => setCopiedLink(null), 2000);
  };

  return (
    <div id="application-container" className="min-h-screen bg-slate-50 text-slate-800 font-sans tracking-tight">
      {/* Global Brand Navbar */}
      <Navbar 
        isAdminMode={isAdminMode} 
        onTogglePlayMode={(isAdmin) => setIsAdminMode(isAdmin)} 
        currentClient={currentClientName}
      />

      {/* Real-time Dynamic Floating Toast Notifications */}
      {alertMessage && (
        <div className="fixed top-20 right-4 z-50 bg-slate-900 border border-slate-700 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 max-w-sm animate-fadeIn">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
          <div className="text-xs">
            <span className="font-bold text-amber-300 block mb-0.5">📟 แจ้งระบบอัพเดตเข้าพอร์ทัลลูกค้า:</span>
            <span>{alertMessage}</span>
          </div>
        </div>
      )}

      {/* Main Container Core Layout */}
      <main className="max-w-7xl mx-auto px-4 md:px-6 py-6 space-y-6">
        
        {/* DISMISSIBLE INSTRUCTION & SCENARIO GUIDE BOX */}
        {showGuide && (
          <div className="bg-blue-50 border border-blue-100 rounded-xl p-5 relative overflow-hidden">
            <button 
              onClick={() => setShowGuide(false)}
              className="absolute right-3 top-3 text-blue-500 hover:text-blue-700 font-bold text-sm cursor-pointer"
              title="ปิดคำแนะนำกระดานจำลองนี้"
            >
              ✕
            </button>
            
            <div className="flex gap-3">
              <div className="p-2 bg-blue-100 text-blue-700 rounded-lg shrink-0 h-fit hidden sm:block">
                <Info className="w-5 h-5" />
              </div>
              
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-blue-900 flex items-center gap-1.5">
                  ⭐ คำแนะนำการทดสอบระบบพอร์ทัลติดตามงาน (แยกดูของใครของมัน)
                </h3>
                
                <p className="text-xs text-blue-800 leading-relaxed max-w-4xl">
                  ระบบนี้ถูกออกแบบมาเพื่อแบ่งแยกสิทธิ์การดูข้อมูล โดย<strong>พนักงานขายฝั่งโรงงาน (Admin)</strong> สามารถปรับสถานะ อัพเดทไทม์ไลน์ และดูเปอร์เซ็นต์กำไร/ต้นทุนลับ 
                  ในแผงควบคุมหลัก เมื่อมีการปรับสถานะ ความคืบหน้าจะแจ้งเตือนขึ้นที่พอร์ทัลของลูกค้าโดยทันที! <strong>ลูกค้าภายนอก</strong>ที่ได้รับลิงก์จะตรวจสอบได้เฉพาะความสเปคและขั้นตอนความคืบหน้าของตนเองอย่างปลอดภัย
                </p>

                {/* Simulated Link Sender Box */}
                <div className="bg-white/80 rounded-lg p-3 border border-blue-200/60 mt-3 space-y-2.5">
                  <span className="text-[10px] font-bold text-blue-900 block uppercase">
                    🔗 จำลองการคัดลอกส่งลิงก์ส่วนบุคคลให้ลูกค้าตามที่คุณระบุ:
                  </span>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    {demoUrls.map(demo => {
                      const isCopied = copiedLink === demo.name;
                      const isPhiltech = demo.name === "ฟิลเทคพลัส";
                      return (
                        <div key={demo.name} className="bg-slate-50 p-2 rounded border border-slate-200/60 flex items-center justify-between gap-1 text-xs min-w-0">
                          <div className="min-w-0 flex-1 mr-2">
                            <span className={`${isPhiltech ? "font-extrabold italic text-sm text-indigo-700" : "font-bold text-slate-700"} truncate block`} title={demo.name}>
                              {demo.name}
                            </span>
                          </div>
                          <button
                            onClick={() => copyDemoUrl(demo.url, demo.name)}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors shrink-0 ${
                              isCopied 
                                ? "bg-emerald-100 text-emerald-800" 
                                : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                            }`}
                          >
                            {isCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            <span>
                              {isPhiltech 
                                ? (isCopied ? "ก๊อปปี้สำเร็จ" : "ก๊อปปี้") 
                                : (isCopied ? "คัดลอกสำเร็จ" : "คัดลอกลิงก์")}
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-slate-500 italic">
                    💡 คลิกคัดลอกลิงก์ข้างต้น แล้วคุณสามารถเปิดในแท็บเบราว์เซอร์ใหม่ หรือเข้าถึงเมนู "ลูกค้าเข้าใช้งาน" ด้านบนเพื่อดูพอร์ทัลส่วนบุคคลของบริษัทนั้นได้เลย
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* CORE SCREEN SWITCH INJECTOR */}
        {isAdminMode ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">แผงควบคุมสายงานผลิต (Admin Workplace)</h2>
                <p className="text-xs text-slate-500">จัดการข้อมูลประเมิน บันทึกคิวงาน ปรับปรุงสถานะเพื่อส่งต่อความคืบหน้าในระบบ</p>
              </div>
              
              <button
                onClick={resetToFactoryDefaults}
                className="text-xs font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1 border border-slate-200 bg-white hover:bg-slate-100 px-3 py-1.5 rounded-lg cursor-pointer transition-all"
                title="ล้างแคช local state กลับไปเป็นตั้งต้น"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>รีเซ็ตล้างแคชเดิม</span>
              </button>
            </div>

            <AdminPanel 
              orders={orders}
              onAddOrder={handleAddOrder}
              onUpdateStatus={handleUpdateStatus}
              onDeleteOrder={handleDeleteOrder}
              onImportOrdersBatch={handleImportOrdersBatch}
              notifications={notifications}
              onClientSelect={(name) => {
                setCurrentClientName(name);
                setIsAdminMode(false); // Quick hop into client view
              }}
              currentClient={currentClientName}
              clients={activeClients}
            />
          </div>
        ) : (
          <div className="space-y-4 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">พอร์ทัลติดตามงานของลูกค้า (Client Hub Portal)</h3>
              </div>
            </div>

            <ClientPortal 
              orders={orders}
              clientName={currentClientName}
              notifications={notifications}
              onMarkNotificationAsRead={handleMarkAsRead}
              onClearAllNotifications={handleClearAllNotifications}
              onUpdateOrderFields={handleUpdateOrderFields}
              clients={activeClients}
            />
          </div>
        )}
      </main>

      {/* Simplified, elegant layout Footer */}
      <footer className="bg-white border-t border-slate-200 mt-20 py-8 text-center text-xs text-slate-400">
        <div className="max-w-7xl mx-auto px-4 space-y-2">
          <p>© {new Date().getFullYear()} บริษัท ฟิลเทคพลัส จำกัด (ระบบ Task Tracking Platform)</p>
          <p className="text-[10px] text-slate-300">
            ระบบความคืบหน้าจัดทำตามใบเสนอราคา ORDER พ.ศ. 2560 - 2569 (BE) พัฒนาเพื่อแสดงรายงานผ่านบราว์เซอร์ได้สมบูรณ์ในแผงหน้าเดียว
          </p>
        </div>
      </footer>
    </div>
  );
}
