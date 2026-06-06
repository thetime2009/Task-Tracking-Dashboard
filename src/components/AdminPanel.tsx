/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from "react";
import { Order, ProductionStatus, SystemNotification } from "../types";
import { initialClients } from "../data";
import { 
  googleSignIn, 
  logout, 
  initAuth, 
  exportOrdersToSheet, 
  importOrdersFromSheet,
  getCachedUser
} from "../lib/sheetsService";
import { 
  Plus, 
  Trash2, 
  TrendingUp, 
  Coins, 
  Settings, 
  Copy, 
  Check, 
  ExternalLink, 
  Database, 
  Sparkles, 
  Grid,
  FileSpreadsheet,
  Layers,
  Edit3,
  Flame,
  Wrench,
  TrendingDown,
  Percent,
  Package
} from "lucide-react";

interface AdminPanelProps {
  orders: Order[];
  onAddOrder: (newOrder: Order) => void;
  onUpdateStatus: (orderId: string, status: ProductionStatus) => void;
  onDeleteOrder: (orderId: string) => void;
  onUpdateOrderFields?: (orderId: string, fields: Partial<Order>) => void;
  onImportOrdersBatch?: (imported: Order[], overwrite: boolean) => void;
  notifications: SystemNotification[];
  onClientSelect: (clientName: string) => void;
  currentClient: string;
  clients?: Array<{ name: string; id: string; fullName: string }>;
}

export default function AdminPanel({
  orders,
  onAddOrder,
  onUpdateStatus,
  onDeleteOrder,
  onUpdateOrderFields,
  onImportOrdersBatch,
  onClientSelect,
  currentClient,
  clients
}: AdminPanelProps) {
  const displayClients = clients && clients.length > 0 ? clients : initialClients;
  // Local state for adding order form
  const [showAddForm, setShowAddForm] = useState(false);
  const [copiedClientId, setCopiedClientId] = useState<string | null>(null);

  // Google Sheets state
  const [googleUser, setGoogleUser] = useState<any>(() => getCachedUser());
  const [isSheetsLoading, setIsSheetsLoading] = useState(false);
  const [sheetUrl, setSheetUrl] = useState("https://docs.google.com/spreadsheets/d/1LOegV_JXi_kECsIuZLX0WIptCEH5wGp9279whK5Em8o/edit?gid=1630561217#gid=1630561217");
  const [exportedSheetUrl, setExportedSheetUrl] = useState<string | null>(null);
  const [sheetsError, setSheetsError] = useState<string | null>(null);
  const [importMode, setImportMode] = useState<"merge" | "overwrite">("overwrite");

  // Form Fields
  const [newQuoNo, setNewQuoNo] = useState("Q-3872");
  const [newPoNo, setNewPoNo] = useState("PO-20092");
  const [newImageUrl, setNewImageUrl] = useState("");
  const [newClientName, setNewClientName] = useState("ฟิลเทคพลัส");
  const [newDate, setNewDate] = useState("6/6/2569");
  const [newRequiredDate, setNewRequiredDate] = useState("10/6/2569");
  const [newDeliveryDate, setNewDeliveryDate] = useState("15/6/2569");
  const [newSize, setNewSize] = useState("180x140x500");
  const [newUnitCount, setNewUnitCount] = useState<number>(2);
  const [newSellingPrice, setNewSellingPrice] = useState<number>(1650);
  const [newCostTotal, setNewCostTotal] = useState<number>(1130);
  const [newDesignType, setNewDesignType] = useState("โครงหัวทะลุ-ท้ายปิดเรียบ (SUS304)");
  const [newRemarks, setNewRemarks] = useState("เกลียวนอก 1.5 นิ้ว");
  const [newRawMaterialTop, setNewRawMaterialTop] = useState("SUS-0.6");
  const [newRawMaterialBottom, setNewRawMaterialBottom] = useState("SUS-0.6");
  const [newGridInner, setNewGridInner] = useState("S-5-0.7");
  const [newGapSpace, setNewGapSpace] = useState<number>(16.7);

  // Initialize Auth state
  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setGoogleUser(user);
        setSheetsError(null);
      },
      () => {
        setGoogleUser(null);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleGoogleLogin = async () => {
    setIsSheetsLoading(true);
    setSheetsError(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setGoogleUser(result.user);
      }
    } catch (err: any) {
      setSheetsError(err.message || "ล้มเหลวในการเชื่อมต่อบัญชี Google");
    } finally {
      setIsSheetsLoading(false);
    }
  };

  const handleGoogleLogout = async () => {
    setIsSheetsLoading(true);
    try {
      await logout();
      setGoogleUser(null);
      setExportedSheetUrl(null);
    } catch (err: any) {
      setSheetsError(err.message || "เกิดข้อผิดพลาดในการยกเลิกเชื่อมต่อ");
    } finally {
      setIsSheetsLoading(false);
    }
  };

  const handleExportToSheets = async () => {
    setIsSheetsLoading(true);
    setSheetsError(null);
    setExportedSheetUrl(null);
    try {
      const result = await exportOrdersToSheet(orders);
      setExportedSheetUrl(result.spreadsheetUrl);
    } catch (err: any) {
      setSheetsError(err.message || "พบข้อผิดพลาดขณะส่งออกข้อมูลไปยัง Google Sheets");
    } finally {
      setIsSheetsLoading(false);
    }
  };

  const handleImportFromSheets = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sheetUrl.trim()) return;

    setIsSheetsLoading(true);
    setSheetsError(null);
    try {
      const imported = await importOrdersFromSheet(sheetUrl);
      if (onImportOrdersBatch) {
        onImportOrdersBatch(imported, importMode === "overwrite");
        setSheetUrl("");
      }
    } catch (err: any) {
      setSheetsError(err.message || "ไม่สามารถดึงข้อมูลคอกิฟต์งานผลิตได้ กรุณาลองตรวจสอบลิงก์สเปรดชีตและสิทธิ์แชร์หรือลิ้งก์ที่สร้างขึ้น");
    } finally {
      setIsSheetsLoading(false);
    }
  };

  // Status summary calculations for dashboard metrics
  const statusMetrics = useMemo(() => {
    let producing = 0;
    let plating = 0;
    let readyToShip = 0;
    let completed = 0;

    orders.forEach((o) => {
      switch (o.status) {
        case ProductionStatus.PRODUCING:
          producing++;
          break;
        case ProductionStatus.PLATING:
          plating++;
          break;
        case ProductionStatus.READY_TO_SHIP:
          readyToShip++;
          break;
        case ProductionStatus.COMPLETED:
          completed++;
          break;
      }
    });

    return {
      producing,
      plating,
      readyToShip,
      completed,
    };
  }, [orders]);

  // Handle Form Submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const createdOrder: Order = {
      id: `ord-${Date.now()}`,
      itemNo: orders.length + 1,
      status: ProductionStatus.PRODUCING,
      quoNo: newQuoNo,
      poNo: newPoNo,
      imageUrl: newImageUrl,
      date: newDate,
      requiredDate: newRequiredDate,
      deliveryDate: newDeliveryDate,
      size: newSize,
      unitCount: Number(newUnitCount),
      sellingPrice: Number(newSellingPrice),
      designType: newDesignType,
      remarks: newRemarks,
      clientName: newClientName,
      costTotal: Number(newCostTotal),
      profitPerUnit: Number(newSellingPrice) - Number(newCostTotal),
      profitJob: (Number(newSellingPrice) - Number(newCostTotal)) * Number(newUnitCount),
      rawMaterialTop: newRawMaterialTop,
      rawMaterialBottom: newRawMaterialBottom,
      gridInner: newGridInner,
      gapSpace: Number(newGapSpace),
      timeline: [] // Form parent helper will generate timeline
    };

    onAddOrder(createdOrder);
    setShowAddForm(false);

    // Reset default form counters
    setNewQuoNo(`Q-${Math.floor(Math.random() * 1000) + 3000}`);
  };

  const copyUrlToClipboard = (clientName: string, id: string) => {
    const origin = window.location.origin;
    const clientSlug = encodeURIComponent(clientName);
    const fullUrl = `${origin}?client=${clientSlug}`;
    
    navigator.clipboard.writeText(fullUrl);
    setCopiedClientId(id);
    setTimeout(() => setCopiedClientId(null), 3000);
  };

  return (
    <div id="admin-workspace-root" className="space-y-6">
      
      {/* KPI METRICS OVERVIEW BOARD (Production Status Aggregates) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        
        {/* Metric 1: กำลังผลิต */}
        <div className="bg-white rounded-xl p-5 border border-slate-100 shadow-xs relative overflow-hidden border-l-4 border-l-orange-500">
          <div className="absolute right-3 top-3 bg-orange-50 p-2 rounded-lg text-orange-500">
            <Wrench className="w-4 h-4" />
          </div>
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">กำลังผลิต</span>
          <h3 className="text-2xl font-extrabold mt-2 font-mono text-slate-800">
            {statusMetrics.producing} <span className="text-xs font-normal text-slate-500">รายการ</span>
          </h3>
          <p className="text-[10px] text-slate-400 mt-1 font-sans">
            รอสรุป, เตรียมวัตถุดิบ, ตัดเลเซอร์, ประกอบ, QC
          </p>
        </div>

        {/* Metric 2: ส่งชุบ */}
        <div className="bg-white rounded-xl p-5 border border-slate-100 shadow-xs relative overflow-hidden border-l-4 border-l-amber-400">
          <div className="absolute right-3 top-3 bg-amber-50 p-2 rounded-lg text-amber-500">
            <Sparkles className="w-4 h-4" />
          </div>
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">ส่งชุบ</span>
          <h3 className="text-2xl font-extrabold mt-2 font-mono text-slate-800">
            {statusMetrics.plating} <span className="text-xs font-normal text-slate-500">รายการ</span>
          </h3>
          <p className="text-[10px] text-slate-400 mt-1 font-sans">
            ขั้นตอนส่งชุบ และทำสีกันสนิม
          </p>
        </div>

        {/* Metric 3: เตรียมส่งงาน */}
        <div className="bg-white rounded-xl p-5 border border-slate-100 shadow-xs relative overflow-hidden border-l-4 border-l-blue-500">
          <div className="absolute right-3 top-3 bg-blue-50 p-2 rounded-lg text-blue-600">
            <Package className="w-4 h-4" />
          </div>
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">เตรียมส่งงาน</span>
          <h3 className="text-2xl font-extrabold mt-2 font-mono text-slate-800">
            {statusMetrics.readyToShip} <span className="text-xs font-normal text-slate-500">รายการ</span>
          </h3>
          <p className="text-[10px] text-slate-400 mt-1 font-sans">
            บรรจุกล่องเตรียมจัดส่ง & ระหว่างจัดส่ง
          </p>
        </div>

        {/* Metric 4: เรียบร้อย */}
        <div className="bg-white rounded-xl p-5 border border-slate-100 shadow-xs relative overflow-hidden border-l-4 border-l-emerald-500">
          <div className="absolute right-3 top-3 bg-emerald-50 p-2 rounded-lg text-emerald-500">
            <Check className="w-4 h-4" />
          </div>
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">เรียบร้อย</span>
          <h3 className="text-2xl font-extrabold mt-2 font-mono text-slate-800">
            {statusMetrics.completed} <span className="text-xs font-normal text-slate-500">รายการ</span>
          </h3>
          <p className="text-[10px] text-slate-400 mt-1 font-sans">
            งานผลิตและจัดส่งมอบเสร็จสิ้นสมบูรณ์
          </p>
        </div>
      </div>

      {/* 2-Column Dashboard Segment: Portal Managers and Google Sheets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* SECURE CLIENT PORTS GENERATOR RAILS */}
        <div className="bg-white rounded-xl p-6 border border-slate-100 shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-850 flex items-center gap-2">
              <Settings className="w-4 h-4 text-slate-500" />
              ผู้จัดการลิงก์พอร์ทัลติดตามงานของลูกค้า (แยกของใครของมันชัดเจน)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              สลับเพื่อดูมุมมองพอร์ทัลของแต่ละบริษัท และส่งคัดลอกลิงก์ส่วนบุคคลให้ลูกค้าตรวจสอบความคืบหน้าได้ทันทีโดยไม่ต้องเข้าสู่ระบบ
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3 mt-2">
            {displayClients.map((client) => {
              const isSelected = currentClient === client.name;
              const origin = window.location.origin;
              const shareUrl = `${origin}?client=${encodeURIComponent(client.name)}`;
              const isCopied = copiedClientId === client.id;

              return (
                <div 
                  key={client.id}
                  className={`p-3.5 rounded-xl border transition-all ${
                    isSelected 
                      ? "bg-slate-50 border-slate-450 shadow-xs scale-[1.01]" 
                      : "bg-white border-slate-150 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-start justify-between gap-1">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">{client.name}</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed">
                        {client.fullName}
                      </p>
                    </div>
                    <span className={`w-2 h-2 rounded-full mt-1 shrink-0 ${isSelected ? "bg-emerald-500 animate-pulse" : "bg-slate-350"}`} />
                  </div>

                  <div className="flex items-center gap-2 mt-4">
                    {/* Select View */}
                    <button
                      type="button"
                      onClick={() => onClientSelect(client.name)}
                      className={`flex-1 text-[11px] font-bold py-1.5 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        isSelected 
                          ? "bg-slate-900 text-white" 
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      <span className="text-[10px]">สลับดูพอร์ทัล</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>

                    {/* Copy Link */}
                    <button
                      type="button"
                      onClick={() => copyUrlToClipboard(client.name, client.id)}
                      title="คัดลอกลิงก์ส่วนตัว"
                      className={`p-1.5 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                        isCopied 
                          ? "bg-emerald-50 text-emerald-600 border-emerald-300" 
                          : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {isCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                  
                  {/* Dynamic mini label of URL */}
                  <span className="text-[9px] text-slate-450 font-mono block mt-2 overflow-hidden text-ellipsis whitespace-nowrap bg-slate-100 p-1 rounded">
                    {shareUrl}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* GOOGLE SPREADSHEETS SYNC PLATFORM */}
        <div id="google-sheets-dashboard" className="bg-white rounded-xl p-6 border border-slate-100 shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-850 flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-emerald-600 animate-pulse" />
              ระบบเชื่อมผสาน Google Sheets (Google Sheets Smart Sync)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              เชื่อมโยงเพื่อส่งออกตารางเสนอราคาหรืองานจัดส่ง หรือซิงค์ดึงข้อมูลคิวงานของโรงงานจากระยแผ่นงานสเปรดชีตของคุณ
            </p>
          </div>

          {/* Setup / Authentication Row */}
          <div className="bg-slate-50 border border-slate-150 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className={`w-3 h-3 rounded-full ${googleUser ? "bg-emerald-500 animate-ping" : "bg-amber-400"}`} />
                <span className="text-xs font-bold text-slate-700">
                  {googleUser ? `เชื่อมต่อ Google สำเร็จ: ${googleUser.displayName || googleUser.email}` : "ยังไม่ได้เชื่อมต่อบัญชี Google ใดๆ"}
                </span>
              </div>
              {googleUser && (
                <button
                  type="button"
                  onClick={handleGoogleLogout}
                  disabled={isSheetsLoading}
                  className="text-[10px] text-rose-500 hover:text-rose-700 font-bold bg-white border border-rose-200 hover:bg-rose-50 px-2 py-1 rounded transition-colors cursor-pointer"
                >
                  ยกเลิกอนุญาตสิทธิ์
                </button>
              )}
            </div>

            {/* If not logged in, show polished sign in button */}
            {!googleUser ? (
              <div className="py-2 flex flex-col items-center">
                <button 
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={isSheetsLoading}
                  className="flex items-center justify-center gap-2 px-5 py-2.5 border border-slate-300 rounded-lg bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs transition-all cursor-pointer shadow-xs"
                >
                  <svg className="w-4 h-4 shrink-0" version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                    <path fill="none" d="M0 0h48v48H0z"></path>
                  </svg>
                  <span>เชื่อมต่อกับบัญชี Google</span>
                </button>
                <span className="text-[10px] text-slate-450 mt-2 text-center block leading-relaxed font-sans">
                  ระบบจะขอเข้าสิทธิ์ Google Sheets เพื่อดำเนินงานจัดการตารางและส่งข้อมูลแบบปลอดภัยสุทธิ
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                {/* Export Column */}
                <div className="bg-white p-3 rounded-lg border border-slate-200/80 flex flex-col justify-between">
                  <div>
                    <span className="text-[9.5px] uppercase font-extrabold text-indigo-500 block">EXPORT SERVICE</span>
                    <p className="text-[10.5px] text-slate-500 mt-1 leading-tight">เขียนตารางงานปัจจุบันในชีตจัดสร้างขึ้นใหม่ทันควัน</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleExportToSheets}
                    disabled={isSheetsLoading || orders.length === 0}
                    className="w-full mt-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold text-[11px] py-1.5 rounded-md flex items-center justify-center gap-1 cursor-pointer transition-colors"
                  >
                    {isSheetsLoading ? "กำลังสร้างชีต..." : "สร้าง & ส่งออกแบบ Google Sheet"}
                  </button>
                </div>

                {/* Import/Sync Option Column */}
                <div className="bg-white p-3 rounded-lg border border-slate-200/80 flex flex-col justify-between">
                  <div>
                    <span className="text-[9.5px] uppercase font-extrabold text-emerald-600 block">SYNC IMPORT MODE</span>
                    <p className="text-[10.5px] text-slate-500 mt-1 leading-tight">เลือกลักษณะการนำเข้าสเปรดชีตหลัก</p>
                  </div>
                  <div className="flex flex-col gap-1.5 mt-2.5">
                    <label className="flex items-center gap-1.5 text-[10px] font-bold text-slate-650 cursor-pointer">
                      <input 
                        type="radio" 
                        name="importMode" 
                        value="merge" 
                        checked={importMode === "merge"} 
                        onChange={() => setImportMode("merge")}
                        className="text-emerald-600 focus:ring-emerald-500 w-3 h-3" 
                      />
                      <span>สะสมเฉพาะคิวใหม่</span>
                    </label>
                    <label className="flex items-center gap-1.5 text-[10px] font-bold text-slate-650 cursor-pointer">
                      <input 
                        type="radio" 
                        name="importMode" 
                        value="overwrite" 
                        checked={importMode === "overwrite"} 
                        onChange={() => setImportMode("overwrite")}
                        className="text-emerald-605 focus:ring-emerald-500 w-3 h-3" 
                      />
                      <span>เขียนบันทึกข้อมูลทับทั้งหมด</span>
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Sheet Import URL Input Form */}
          {googleUser && (
            <form onSubmit={handleImportFromSheets} className="space-y-1.5">
              <label className="text-[10.5px] font-bold text-slate-600 block">
                ป้อนรหัส หรือวางลิ้งก์ URL ของ Google Sheet เพื่อซิงค์ดึงคิวงานแผ่นเหล็ก:
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  required
                  value={sheetUrl}
                  onChange={(e) => setSheetUrl(e.target.value)}
                  placeholder="ตัวอย่าง https://docs.google.com/spreadsheets/d/XXXXXXXXX/edit..."
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs font-mono text-slate-700 focus:outline-indigo-500"
                />
                <button
                  type="submit"
                  disabled={isSheetsLoading || !sheetUrl.trim()}
                  className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold text-xs px-3.5 py-2 rounded-lg transition-colors cursor-pointer shrink-0"
                >
                  {isSheetsLoading ? "กำลังดึงชีต..." : "ซิงค์ดึงข้อมูล"}
                </button>
              </div>
            </form>
          )}

          {/* Success / Error notification badges */}
          {sheetsError && (
            <div className="bg-rose-50 border border-rose-150 p-2.5 rounded-lg text-[10.5px] text-rose-600 font-medium">
              ⚠️ {sheetsError}
            </div>
          )}

          {exportedSheetUrl && (
            <div className="bg-emerald-50 border border-emerald-100 p-3 rounded-lg flex flex-col sm:flex-row items-center justify-between gap-2.5 animate-fadeIn">
              <div className="text-left">
                <span className="text-[10px] uppercase font-bold text-emerald-800 block">ข้อมูลส่งออกเรียบร้อยแล้ว</span>
                <span className="text-[10.5px] text-slate-600">สเปรดชีตใหม่ของคุณจัดเตรียมและบันทึกเสร็จสมบูรณ์</span>
              </div>
              <a
                href={exportedSheetUrl}
                target="_blank"
                rel="noreferrer"
                className="bg-emerald-600 hover:bg-emerald-700 font-bold text-white text-[11px] py-1.5 px-3.5 rounded-md flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs"
              >
                <span>เปิดตาราง Google Sheet ของคุณ 🟢</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}
        </div>

      </div>

      {/* MANUFACTURING MASTER SPREADSHEET (TECHNICAL DATA VIEW WITH COST REVELATION) */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
        
        {/* Grid Title Bar */}
        <div className="p-4 bg-slate-50 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
              <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
              ตารางรวมข้อมูลสายผลิต & จัดส่ง (ความลับพนักงานขาย/วิศวกร)
            </h3>
            <p className="text-[11px] text-slate-500">
              ตารางแสดงข้อมูลสถานะและรายละเอียดการจัดส่งที่ซิงค์ดึงข้อมูลโดยตรงจากระบบ Google Sheets แบบเรียลไทม์ (โหมดแสดงผลอย่างเดียว ไม่สามารถเปลี่ยนแปลงข้อมูลได้)
            </p>
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded-lg py-1.5 px-3 flex items-center gap-2 text-amber-800 font-sans text-[11px] font-bold">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            <span>โหมดดึงข้อมูลเพื่อแสดงผลเท่านั้น (Read-Only)</span>
          </div>
        </div>

        {/* Master Table Grid */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs text-slate-600">
            <thead className="bg-slate-100 text-slate-700 uppercase font-semibold text-[10px] border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-bold text-slate-800"># (Item)</th>
                <th className="py-3 px-3 font-bold text-slate-900">Quotation ID</th>
                <th className="py-3 px-3 font-bold text-slate-900">ชื่อลูกค้า</th>
                <th className="py-3 px-3 font-bold text-slate-900">ขนาดชิ้นงาน</th>
                <th className="py-3 px-3 font-bold text-slate-900">แบบงาน</th>
                <th className="py-3 px-3">วันที่รับOrder</th>
                <th className="py-3 px-3">วันที่ต้องการ</th>
                <th className="py-3 px-3">วันที่ส่งงาน</th>
                <th className="py-3 px-3">หมายเหตุ</th>
                <th className="py-3 px-4 text-center font-bold text-slate-900">สถานะส่งงาน</th>
              </tr>
            </thead>
            
            <tbody className="divide-y divide-slate-100">
              {orders.map((order, idx) => {
                return (
                  <tr key={order.id} className="hover:bg-slate-50/60 transition-colors">
                    {/* Item No */}
                    <td className="py-3.5 px-4 font-semibold text-slate-800 font-mono">
                      {order.itemNo || idx + 1}
                    </td>

                    {/* Quo No */}
                    <td className="py-3.5 px-3">
                      <div className="flex flex-col gap-1">
                        <span className="font-mono font-bold text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded text-center">
                          {order.quoNo}
                        </span>
                        {order.poNo ? (
                          <span className="text-[9px] font-mono font-extrabold text-white bg-slate-800 px-1.5 py-0.5 rounded-sm text-center">
                            {order.poNo}
                          </span>
                        ) : (
                          <span className="text-[9px] text-slate-400 font-medium italic text-center">ไร้เลข PO</span>
                        )
                        }
                      </div>
                    </td>

                    {/* Client (ชื่อลูกค้า) */}
                    <td className="py-3.5 px-3 font-bold text-slate-800">
                      {order.clientName}
                    </td>

                    {/* Size */}
                    <td className="py-3.5 px-3 font-mono font-bold text-slate-900">
                      {order.size}
                    </td>

                    {/* Design Type (แบบงาน) */}
                    <td className="py-3.5 px-3 text-xs text-slate-800 font-medium max-w-[150px] truncate" title={order.designType || ""}>
                      {order.designType || "-"}
                    </td>

                    {/* Date */}
                    <td className="py-3.5 px-3 font-mono text-slate-500">
                      {order.date}
                    </td>

                    {/* Required Date */}
                    <td className="py-3.5 px-3 font-mono text-xs text-slate-700">
                      {order.requiredDate || "ด่วนที่สุด"}
                    </td>

                    {/* Delivery Date */}
                    <td className="py-3.5 px-3 font-mono text-xs text-indigo-700 font-semibold">
                      {order.deliveryDate || "รอยืนยันส่ง"}
                    </td>

                    {/* Remarks */}
                    <td className="py-3.5 px-3 text-xs text-slate-600 max-w-[150px] truncate" title={order.remarks || ""}>
                      {order.remarks || "-"}
                    </td>

                    {/* Delivery / Production Status (สถานะส่งงาน) */}
                    <td className="py-3.5 px-4 text-center">
                      <span className={`inline-flex items-center gap-1.5 border rounded-full px-3 py-1 font-bold text-[11px] select-none ${
                        order.status === ProductionStatus.COMPLETED ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                        order.status === ProductionStatus.READY_TO_SHIP ? "bg-blue-50 text-blue-700 border-blue-200" :
                        order.status === ProductionStatus.PLATING ? "bg-amber-50 text-amber-700 border-amber-200" :
                        order.status === ProductionStatus.PRODUCING ? "bg-orange-50 text-orange-700 border-orange-200" :
                        "bg-slate-50 text-slate-700 border-slate-200"
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${
                          order.status === ProductionStatus.COMPLETED ? "bg-emerald-500" :
                          order.status === ProductionStatus.READY_TO_SHIP ? "bg-blue-500" :
                          order.status === ProductionStatus.PLATING ? "bg-amber-500" :
                          order.status === ProductionStatus.PRODUCING ? "bg-orange-500" :
                          "bg-slate-400"
                        }`} />
                        {order.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
