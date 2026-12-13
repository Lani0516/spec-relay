// Only the headings appear in notes. Guidance is applied when preparing a prompt.
export const templates = [
  {
    id: "project", name: "專案概述", icon: "folder-open",
    fields: ["目標與使用者", "使用情境", "範圍與限制", "相關規格", "成功條件", "下一步"],
    guide: "釐清誰在什麼情境遇到問題，界定第一版範圍、排除項與可觀察的成功條件。"
  },
  {
    id: "spec", name: "功能規格", icon: "file-check-2",
    fields: ["需求背景", "預期行為", "限制與例外", "待決問題", "已定決策", "驗收條件", "問題與驗證結果"],
    guide: "用一個正常案例和一個例外案例釐清需求。每項行為對應可觀察的結果，列出受影響的既有測試。"
  },
  {
    id: "plan", name: "實作計畫", icon: "list-checks",
    fields: ["依據與範圍", "相依條件", "實作步驟", "驗收方法", "進度與阻礙", "結果與交接"],
    guide: "依已確認的行為安排最小步驟、相依順序、影響範圍和每階段驗收。"
  },
  {
    id: "design", name: "設計規格", icon: "pen-tool",
    fields: ["設計目標", "參考與取捨", "版面與視覺", "互動狀態", "無障礙與動態效果", "驗收方式"],
    guide: "從使用情境比對設計選項，依需求檢查鍵盤、錯誤、空白與載入狀態。註明需要人工檢視的項目。"
  },
  {
    id: "architecture", name: "架構設計", icon: "network",
    fields: ["背景與限制", "元件與責任", "介面與資料流", "替代方案", "故障與復原", "驗證方式"],
    guide: "追到實際資料流與介面，標出信任邊界、相依性和失敗情境。分清現況與提案。"
  },
  {
    id: "decision", name: "技術決策", icon: "git-branch",
    fields: ["問題", "候選方案", "研究依據與權衡", "決定與原因", "影響", "重評條件"],
    guide: "用相同準則比較方案，分開建議與已確認的決定，記錄放棄其他方案的原因。"
  }
];

export type Template = typeof templates[number];

// Existing notes keep their original prompts without adding creation commands.
const legacyGuides = new Map([
  ["research", "將結論連到可核對的來源，指出證據限制、反例和仍需查證的問題。"],
  ["bug", "找出最小重現條件，將推測與已證實的原因分開，提出能覆蓋原問題的回歸檢查。"],
  ["verify", "逐條核對版本、操作和觀察結果，區分已通過、失敗、未測及已過期的證據。"],
  ["handoff", "只留接手者需要的現況、限制、證據和下一步。筆記裡的舊授權不可直接沿用。"],
]);

export function templateGuide(id?: string) {
  if (!id) return;
  return templates.find(t => t.id === id)?.guide ?? legacyGuides.get(id);
}

export const actions = [
  { id: "read", name: "閱讀", instruction: "摘要目標、已知限制與未決事項。只在對話中回答，不改檔。" },
  { id: "brainstorm", name: "探索方案", instruction: "提出少量可行方案，對照成本和風險並給建議。只討論，不改檔。" },
  { id: "interview", name: "需求訪談", instruction: "先從現有資料找答案，再用具體案例詢問會改變結果的決策。給我選項與建議，只討論，不改檔。" },
  { id: "draft", name: "整理並寫回筆記", instruction: "在指定的筆記範圍內整理需求、決策和驗收條件，保留原文意圖與其他內容。尚未決定的項目請標為待確認。只編輯這份筆記，不實作。" },
  { id: "plan", name: "規劃實作", instruction: "根據已確認需求提出實作順序和驗收方法。只在對話中提出計畫，不改檔。" },
  { id: "implement", name: "實作與測試", instruction: "在目前工作專案實作指定範圍內已確認的需求，執行相關檢查。若範圍或關鍵決策不清楚，先詢問。回報證據與未驗項目，不更動筆記、不提交或發布。" },
  { id: "review", name: "審查", instruction: "對照需求和實際產物，依重要程度列出具體問題、影響與證據。只審查，不改檔。" },
  { id: "verify", name: "驗證", instruction: "在適用的範圍執行非破壞性檢查，回報版本、條件和結果，未驗項目須明列。不改程式或筆記。" }
];
