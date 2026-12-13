# Spec Relay

[English](README.md) · [安裝與使用外掛](obsidian-plugin/README.zh-TW.md)

用一份可讀、可修改的筆記串起需求、設計決策、實際檢查與交接。這個專案維護 [`planning-with-file`](skills/planning-with-file/SKILL.md)，保留原本的 skill 名稱和既有狀態檔。執行時只需要能處理 Markdown 的 agent。

## 怎麼用

下面三段可以各自使用。只有第二段授權改筆記，第三段才授權實作。

**訪談。** 先給一個使用情境。讓 agent 從現有資料找出會影響結果、必須由你決定的問題。

> $planning-with-file 我想把課程名單依學號去重。先看 sample.csv，拿實際會衝突的兩列讓我看不同選擇會留下什麼。先討論，不改檔。

**規格。** 直接指定可編輯範圍。重要的是回答改變了哪一條行為，以及舊測試還能證明什麼。

> $planning-with-file 同學號有不同姓名時，整組先留待人工確認。只改「匯入規格」筆記的「重複資料」小節，保留其他文字。補上決策理由與可驗收的輸入、輸出，先不實作。

**實作與交接。** 指定權威來源、工作範圍與驗收方式。交接時把同一個路徑帶給下一個 session。

> $planning-with-file 依剛確認的規格實作匯入器，跑對應測試。把結果記回同一段，列出仍缺的證據。真實資料等我提供，先別發布。

也可以從 [功能規格範本](skills/planning-with-file/assets/SPEC.template.md) 或 [已填寫的範例](examples/import.md) 開始。教材、研究或設計任務可以把測試換成逐頁檢查、資料來源或人工審閱。

## 什麼時候需要檔案

| 情境 | 做法 |
| --- | --- |
| 日常修正、問答 | 直接處理。未啟用追蹤時不額外建檔。 |
| 訪談、討論或明說不寫檔 | 在對話中整理缺口與選項。 |
| 指定一則筆記 | 只改獲准的範圍。單次編輯不會啟用整個專案的追蹤。 |
| 已進入正式 Plan Mode 的專案、執行已核准計畫、延續啟用中的工作 | 在允許寫入時維護一份可恢復的狀態。 |
| 尚有大量工作且有上下文壓力 | 依宿主政策判斷。可信的目前用量約達 35% 時適用。缺乏遙測時要同時有大量跨模組探索、多項相依決策及大量未完工作。 |

專案已有規格時，狀態檔只需附上連結、目前證據和下一步。沒有指定路徑時，沿用 `AGENT_STATE.md`。根檔屬於別的任務時，使用 `.agent-state/<stable-task-id>/AGENT_STATE.md`。舊檔可以直接沿用，無須批次轉換。百分比是既有政策的提示值，沒有量測它是否對特定模型最佳。

## 搭配 Obsidian

桌面版可用 [Spec Relay](obsidian-plugin/README.zh-TW.md) 建立範本筆記，準備整篇、小節或選取文字的提示詞。開啟 Obsidian 並啟用 [官方 CLI](https://obsidian.md/help/cli) 後，agent 可以從任何專案目錄拿本機連結定位筆記。

```sh
python3 ~/.agents/skills/planning-with-file/scripts/obsidian_note.py 'obsidian://open?vault=Notes&file=Projects%2FExample.md%23Design'
```

這個唯讀工具輸出 vault、庫內相對路徑、本機完整路徑和小節名稱。範例中的 vault 和筆記請換成實際連結。工具只解析系統已登記的具名 vault 和完整檔案位置，對找不到的檔案、重名的 vault、不安全的路徑或非開啟動作會報錯。解析器的測試可用 `python3 -B -m unittest discover -s tests` 執行。

只提供這次任務需要的筆記路徑與可存取的參考資料。能讀寫本機檔案時就能使用，無須安裝外掛。保留原本的 YAML、標籤與 `[[筆記#標題|別名]]`。如果筆記位於無權存取的位置，可以貼上所需片段，先在對話中校訂。詳見 [筆記編輯規則](skills/planning-with-file/references/notes.md)。

## 維護與驗證

維護來源是 `skills/planning-with-file/`。安裝時，把整個目錄複製到支援 Agent Skills 的宿主目錄，保留目錄名稱。全域安裝與這個專案是兩份獨立檔案，修改來源後需重新同步。更新前先比較現有版本、另存備份，避免蓋掉本機修改。

在專案根目錄用 Python 3 執行下列檢查。第一項檢查套件和案例結構，第二項逐檔比對已安裝版本。實際行為測試請看 [測試說明](skills/planning-with-file/evals/README.md)。

```sh
python3 check.py
python3 check.py --installed ~/.agents/skills/planning-with-file
```

## 設計參考

[Inkdrop 的筆記式開發流程](https://docs.inkdrop.app/start-guide/note-driven-agentic-coding)示範了從粗略需求、決策訪談到成果檢查的順序。[Obsidian 的本機 Markdown 儲存方式](https://obsidian.md/help/data-storage)讓筆記能由使用者和不同 agent 共用。這份 skill 沒有綁定任何筆記應用程式。
