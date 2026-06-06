/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Order, ProductionStatus, TimelineEvent } from "./types";

// Helper to generate realistic timeline events for a given status
export function generateTimelineForStatus(
  quoNo: string,
  status: ProductionStatus,
  baseDateBE: string
): TimelineEvent[] {
  const steps = [
    { status: ProductionStatus.PRODUCING, desc: "เริ่มดำเนินการขั้นตอนตัดเลเซอร์ ประกอบโครงม้วนและเชื่อมโครงสร้าง" },
    { status: ProductionStatus.PLATING, desc: "ส่งไปโรงชุปเคลือบผิวเพื่อป้องกันรอยและกันสนิม" },
    { status: ProductionStatus.READY_TO_SHIP, desc: "ตรวจเช็คขนาด QC ละเอียด แพ็คใส่กล่องโฟมกันกระแทกเพื่อบรรจุส่งมอบ" },
    { status: ProductionStatus.COMPLETED, desc: "หน่วยรถขนส่งถึงที่หมายส่งมอบงานเสร็จสิ้นสมบูรณ์" }
  ];

  const statusOrder = Object.values(ProductionStatus);
  const currentIdx = statusOrder.indexOf(status);

  return steps.map((step, index) => {
    const stepIdx = statusOrder.indexOf(step.status);
    const isCompleted = stepIdx <= currentIdx;
    
    // Generate simple incremental date strings relative to baseDateBE
    const parts = baseDateBE.split("/");
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10);
    const year = parseInt(parts[2], 10);
    
    // Add roughly index * 1.5 days to simulate production duration
    const eventDay = Math.min(30, Math.max(1, day + Math.floor(index * 1.2)));
    const eventDate = `${eventDay}/${month}/${year}`;

    return {
      id: `${quoNo}-step-${index}`,
      status: step.status,
      timestamp: isCompleted ? `${eventDate} 14:30 น.` : "-",
      description: step.desc,
      completed: isCompleted,
    };
  });
}

export const initialOrders: Order[] = [
  {
    id: "ord-q-2389",
    itemNo: 16,
    status: ProductionStatus.PRODUCING,
    quoNo: "Q-2389",
    date: "6/6/2569", // Today!
    size: "180x140x500",
    unitCount: 2,
    sellingPrice: 1650,
    designType: "โครงหัวทะลุ-ท้ายปิดเรียบ (SUS304)",
    remarks: "เว้นช่องว่าง 16.7 mm, เกลียวนอก 1.5 นิ้ว",
    clientName: "ฟิลเทคพลัส",
    costTotal: 1130,
    profitPerUnit: 520,
    profitJob: 1040,
    rawMaterialTop: "SUS-0.6",
    rawMaterialBottom: "SUS-0.6",
    gridOuter: "ไม่มี",
    gridInner: "S-5-0.7",
    outsourceWork: "กั้นกาวฝาล่าง, เกลียวนอก 1.5 นิ้ว",
    laserCost: 290,
    platingCost: 70,
    moldCost: 0,
    laborCostPerDay: 245,
    shippingCost: 300,
    machineCost: 50,
    otherCost1: 70,
    otherCostLabel1: "กั้นกาวฝาล่าง",
    gapSpace: 16.7,
    refNo: "3871",
    timeline: [], // Will populate in initializer or client
  },
  {
    id: "ord-q-3167",
    itemNo: 15,
    status: ProductionStatus.PRODUCING,
    quoNo: "Q-3167",
    date: "10/4/2568",
    size: "180/145x85x1500",
    unitCount: 25,
    sellingPrice: 800,
    designType: "ฝาปีกซ้อน + กั้นกาว (ฝาบนหนา 1.2 มม)",
    remarks: "วัตถุดิบ SUS304 เกรดเทียบเท่าสำหรับการม้วนกรองความถี่",
    clientName: "ฟิลเทคพลัส",
    costTotal: 752,
    profitPerUnit: 48,
    profitJob: 1205,
    rawMaterialTop: "SPCC-0.6",
    rawMaterialBottom: "SPCC-0.6",
    gridOuter: "ไม่มี",
    gridInner: "L-16-0.7",
    outsourceWork: "ฝาบนหนา 1.2 มม",
    gapSpace: 24,
    timeline: [],
  },
  {
    id: "ord-q-2969",
    itemNo: 14,
    status: ProductionStatus.READY_TO_SHIP,
    quoNo: "Q-2969",
    date: "18/12/2567",
    size: "180/186x143x248",
    unitCount: 2,
    sellingPrice: 1000,
    designType: "โครงหัวทะลุ-ท้ายบุ๋มเจาะรู 10 มม (ฝา 2 สเต็ป)",
    remarks: "ก้นบุ๋ม 2 สเต็ป เจาะรู 10 มิล",
    clientName: "ฟิลเทคพลัส",
    costTotal: 600,
    profitPerUnit: 400,
    profitJob: 800,
    rawMaterialTop: "SPCC-0.6",
    rawMaterialBottom: "SPCC-0.6",
    gridOuter: "ไม่มี",
    gridInner: "L-5-0.7",
    timeline: [],
  },
  {
    id: "ord-q-2558",
    itemNo: 13,
    status: ProductionStatus.COMPLETED,
    quoNo: "Q-2558",
    date: "10/4/2567",
    size: "180/145x85x1500",
    unitCount: 25,
    sellingPrice: 800,
    designType: "โครงหัวทะลุ-ท้ายบุ๋มปิด",
    remarks: "ฝากลางหนา 1.2 มม, กั้นกาวฝาบน 20 มม",
    clientName: "ฟิลเทคพลัส",
    costTotal: 702,
    profitPerUnit: 98,
    profitJob: 2460,
    rawMaterialTop: "SPCC-0.6",
    rawMaterialBottom: "SPCC-0.6",
    gridOuter: "ไม่มี",
    gridInner: "L-16-0.7",
    timeline: [],
  },
  {
    id: "ord-q-2423",
    itemNo: 12,
    status: ProductionStatus.COMPLETED,
    quoNo: "Q-2423",
    date: "22/1/2567",
    size: "180x81x500",
    unitCount: 1,
    sellingPrice: 650,
    designType: "โครง หัว-ท้ายทะลุ",
    remarks: "เชื่อมแบบสปอตถี่",
    clientName: "ฟิลเทคพลัส",
    costTotal: 539,
    profitPerUnit: 111,
    profitJob: 222,
    rawMaterialTop: "SPCC-0.6",
    rawMaterialBottom: "SPCC-0.6",
    gridOuter: "ไม่มี",
    gridInner: "CT-20",
    timeline: [],
  },
  {
    id: "ord-q-2406",
    itemNo: 11,
    status: ProductionStatus.COMPLETED,
    quoNo: "Q-2406",
    date: "11/1/2567",
    size: "180x115x180",
    unitCount: 6,
    sellingPrice: 600,
    designType: "โครงหัวทะลุ-ท้ายปิดเรียบ",
    remarks: "กั้นกาว 20 มม",
    clientName: "ฟิลเทคพลัส",
    costTotal: 445,
    profitPerUnit: 155,
    profitJob: 931,
    rawMaterialTop: "SPCC-0.6",
    rawMaterialBottom: "SPCC-0.6",
    gridOuter: "#L-1x1-0.6",
    gridInner: "#L-1x1-0.6",
    timeline: [],
  },
  {
    id: "ord-q-1941",
    itemNo: 10,
    status: ProductionStatus.COMPLETED,
    quoNo: "Q-1941",
    date: "20/1/2566",
    size: "180x81x500",
    unitCount: 2,
    sellingPrice: 650,
    designType: "โครงหัว-ท้ายทะลุ",
    remarks: "กลึงฝาและเชื่อมลอนแข็งแกร่งพิเศษ",
    clientName: "ฟิลเทคพลัส",
    costTotal: 442,
    profitPerUnit: 208,
    profitJob: 417,
    rawMaterialTop: "SPCC-0.6",
    rawMaterialBottom: "SPCC-0.6",
    gridOuter: "ไม่มี",
    gridInner: "CT-20",
    timeline: [],
  },
  {
    id: "ord-q-1890",
    itemNo: 9,
    status: ProductionStatus.COMPLETED,
    quoNo: "Q-1890",
    date: "15/12/2565",
    size: "180/145x85x1500",
    unitCount: 25,
    sellingPrice: 900,
    designType: "ฝาปีกซ้อน + กั้นกาว",
    remarks: "กั้นกาวหนา 1.2 มม ฝาบนกั้น 50 มม",
    clientName: "ฟิลเทคพลัส",
    costTotal: 871,
    profitPerUnit: 29,
    profitJob: 735,
    rawMaterialTop: "SPCC-0.6",
    rawMaterialBottom: "SPCC-0.6",
    gridOuter: "ไม่มี",
    gridInner: "L-16-0.7",
    timeline: [],
  },
  {
    id: "ord-q-1712",
    itemNo: 8,
    status: ProductionStatus.COMPLETED,
    quoNo: "Q-1712",
    date: "20/8/2565",
    size: "180x140x500",
    unitCount: 1,
    sellingPrice: 1400,
    designType: "โครง หัว-ท้ายทะลุ (SUS304)",
    remarks: "ผลิตตามแบบวิศวกรรมโครงตาข่ายเดี่ยว",
    clientName: "ฟิลเทคพลัส",
    costTotal: 960,
    profitPerUnit: 440,
    profitJob: 440,
    rawMaterialTop: "SUS-0.6",
    rawMaterialBottom: "SUS-0.6",
    gridOuter: "ไม่มี",
    gridInner: "S-5-0.7",
    timeline: [],
  },
  {
    id: "ord-q-594",
    itemNo: 1,
    status: ProductionStatus.COMPLETED,
    quoNo: "Q-594",
    date: "22/6/2560",
    size: "180/160x70x500",
    unitCount: 6,
    sellingPrice: 650,
    designType: "หัวทะลุ-ท้ายบุ๋มปิด",
    remarks: "ตาข่ายถี่แนวตั้งพิเศษ",
    clientName: "ฟิลเทคพลัส",
    costTotal: 480,
    profitPerUnit: 170,
    profitJob: 1020,
    rawMaterialTop: "SPCC-0.6",
    rawMaterialBottom: "SPCC-0.6",
    gridOuter: "ไม่มี",
    gridInner: "CT-20",
    timeline: [],
  },
  {
    id: "ord-demo-scg",
    itemNo: 17,
    status: ProductionStatus.PRODUCING,
    quoNo: "Q-3882",
    date: "5/6/2569",
    size: "200x150x800",
    unitCount: 10,
    sellingPrice: 2200,
    designType: "ฝาบนครอบสองชั้น-ท้ายปิดเรียบ",
    remarks: "สั่งทำพิเศษเจาะตาข่ายรังผึ้ง",
    clientName: "บริษัท เอสซีจี เคมีคอลส์",
    costTotal: 1500,
    profitPerUnit: 700,
    profitJob: 7000,
    rawMaterialTop: "SUS316",
    rawMaterialBottom: "SUS316",
    gridOuter: "ไม่มี",
    gridInner: "S-10-1.0",
    timeline: [],
  }
];

// Initialize timelines and dates for all orders
initialOrders.forEach((order) => {
  order.timeline = generateTimelineForStatus(order.quoNo, order.status, order.date);
  
  if (!order.requiredDate) {
    const parts = order.date.split("/");
    const d = parseInt(parts[0], 10) || 6;
    const m = parseInt(parts[1], 10) || 6;
    const y = parseInt(parts[2], 10) || 2569;
    const reqDay = (d + 14) % 28 || 28;
    const reqMonth = d + 14 > 28 ? (m % 12) + 1 : m;
    order.requiredDate = `${reqDay}/${reqMonth}/${y}`;
  }
  
  if (!order.deliveryDate) {
    const parts = order.date.split("/");
    const d = parseInt(parts[0], 10) || 6;
    const m = parseInt(parts[1], 10) || 6;
    const y = parseInt(parts[2], 10) || 2569;
    const delDay = (d + 20) % 28 || 28;
    const delMonth = d + 20 > 28 ? (m % 12) + 1 : m;
    order.deliveryDate = `${delDay}/${delMonth}/${y}`;
  }
});

// Clients active list representing the accounts
export const initialClients = [
  { name: "ฟิลเทคพลัส", id: "filtech", fullName: "บริษัท ฟิลเทคพลัส จำกัด (Filtech Plus Co., Ltd.)" },
  { name: "บริษัท เอสซีจี เคมีคอลส์", id: "scg", fullName: "บริษัท เอสซีจี เคมีคอลส์ จำกัด (มหาชน)" },
  { name: "โรงงานสยามคราฟท์", id: "siam-craft", fullName: "บริษัท สยามคราฟท์อุตสาหกรรม จำกัด" }
];
