/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum ProductionStatus {
  PRODUCING = "กำลังผลิต",
  PLATING = "ส่งชุป",
  READY_TO_SHIP = "เตรียมส่ง",
  COMPLETED = "เสร็จสิ้น",
}

export interface TimelineEvent {
  id: string;
  status: ProductionStatus;
  timestamp: string; // ISO string or local date-time string
  description: string;
  completed: boolean;
}

export interface Order {
  id: string; // Internal unique uuid/id
  itemNo: number; // Row order matching spreadsheet
  status: ProductionStatus;
  quoNo: string; // Q-XXX
  date: string;
  size: string;
  unitCount: number; // Quantity
  sellingPrice: number; // ราคาเสนอขาย
  designType: string; // แบบงาน
  remarks: string; // หมายเหตุ
  clientName: string; // ผู้ติดต่อ (e.g. ฟิลเทคพลัส)
  requiredDate?: string; // วันที่ต้องการ
  deliveryDate?: string; // วันที่ส่งงาน
  
  // Internal manufacturing technical fields (Visible only to Admin or if checked)
  costTotal?: number; // Cost รวม
  profitPerUnit?: number; // กำไร/ลูก
  profitJob?: number; // กำไร/JOB
  rawMaterialTop?: string; // MATฝาบน
  rawMaterialBottom?: string; // MATฝาล่าง
  gridOuter?: string; // ตะแกรงนอก
  gridInner?: string; // ตะแกรงใน
  outsourceWork?: string; // จ้างข้างนอก
  laserCost?: number; // Cเลเซอร์
  platingCost?: number; // Cชุป
  moldCost?: number; // Cแม่พิมพ์
  laborCostPerDay?: number; // Cค่าแรง/วัน
  shippingCost?: number; // Cค่าขนส่ง
  machineCost?: number; // Cค่าเครื่องจักร
  otherCost1?: number; // Cอื่นๆ1
  otherCostLabel1?: string; // อื่นๆ1
  otherCost2?: number; // Cอื่นๆ2
  otherCostLabel2?: string; // อื่นๆ2
  gapSpace?: number; // เว้นช่องว่าง (mm)
  refNo?: string; // เลขอ้างอิง
  poNo?: string; // เลขที่ PO.
  imageUrl?: string; // ลิงก์รูปภาพงาน
  imageUrl1?: string; // ลิงก์รูปงาน 1
  imageUrl2?: string; // ลิงก์รูปงาน 2
  
  // Tracking timelines
  timeline: TimelineEvent[];
}

export interface SystemNotification {
  id: string;
  orderId: string;
  quoNo: string;
  clientName: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  statusType: ProductionStatus;
}
