const MODEL = "gemini-2.5-flash"; // 模型名稱常會更新，請到官方文件確認目前可用的
const ENDPOINT = (m) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`;

const MAX_OTHER_CHARS = 600;     // 其他 Knot 每個最多帶多少字
const MAX_TOTAL_CHARS = 30000;   // 整體 context 上限

// ---- 把 Knot 樹轉成文字 ----
function serializeTree(root, currentId) {
  const lines = [];
  let total = 0;

  (function walk(knot, depth) {
    for (const k of knot.children) {
      const isCurrent = k.id === currentId;
      let body = k.content || "";
      if (!isCurrent && body.length > MAX_OTHER_CHARS) {
        body = body.slice(0, MAX_OTHER_CHARS) + "…(略)";
      }
      const block =
        `${"#".repeat(depth + 1)} ${k.name}${isCurrent ? "(目前編輯中)" : ""}\n${body}\n`;

      if (total + block.length <= MAX_TOTAL_CHARS || isCurrent) {
        lines.push(block);
        total += block.length;
      }
      walk(k, depth + 1);
    }
  })(root, 0);

  return lines.join("\n");
}

// ---- 呼叫 Gemini ----
async function callGemini(apiKey, systemText, userText) {
  const res = await fetch(ENDPOINT(MODEL), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemText }] },
      contents: [{ role: "user", parts: [{ text: userText }] }],
      generationConfig: { temperature: 0.9 },
    }),
  });

  if (!res.ok) {
    throw new Error(`Gemini ${res.status}: ${await res.text()}`);
  }
  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts
    ?.map((p) => p.text || "")
    .join("");
  if (!text) throw new Error("Gemini 沒有回傳內容(可能被安全機制擋下)");
  return text;
}

// ---- 初始化 ----
export function initAI({ getRoot, getSelectedId, textarea }) {
  const keyInput = document.querySelector("#ai-key");
  const instrInput = document.querySelector("#ai-instruction");
  const genBtn = document.querySelector("#ai_generate_data");
  const fixBtn = document.querySelector("#ai_fix_data");

  // 記住金鑰(僅本機)
  keyInput.value = localStorage.getItem("gemini_key") || "";
  keyInput.addEventListener("change", () =>
    localStorage.setItem("gemini_key", keyInput.value.trim())
  );

  function commit() {
    textarea.dispatchEvent(new Event("input")); // 觸發存檔 + 高亮
  }

  async function run(btn, fn) {
    const key = keyInput.value.trim();
    if (!key) return alert("請先輸入 Gemini 金鑰");
    if (!getSelectedId()) return alert("請先選擇一個 Knot");

    const old = btn.textContent;
    btn.disabled = true;
    btn.textContent = "處理中…";
    try {
      await fn(key);
    } catch (e) {
      console.error(e);
      alert("AI 發生錯誤:" + e.message);
    } finally {
      btn.disabled = false;
      btn.textContent = old;
    }
  }

  // 生成:插入游標處
  genBtn.addEventListener("click", () =>
    run(genBtn, async (key) => {
      const context = serializeTree(getRoot(), getSelectedId());
      const instruction = instrInput.value.trim() || "請接續目前編輯中的內容往下寫";

      const system =
        "你是劇本寫作助手。以下是作者專案的全部章節(Markdown 標題代表階層)。" +
        "請保持人物性格、設定、語氣與前後文一致,只輸出要寫入劇本的正文,不要解釋。\n\n" +
        "=== 專案內容 ===\n" + context;

      const pos = textarea.selectionStart;
      const before = textarea.value.slice(Math.max(0, pos - 1500), pos);
      const user = `游標前的文字:\n${before}\n\n指令:${instruction}`;

      const out = await callGemini(key, system, user);
      textarea.setRangeText(out, pos, textarea.selectionEnd, "end");
      commit();
    })
  );

  // 微調:改寫選取範圍
  fixBtn.addEventListener("click", () =>
    run(fixBtn, async (key) => {
      const s = textarea.selectionStart, e = textarea.selectionEnd;
      if (s === e) return alert("請先選取要微調的文字");

      const selected = textarea.value.slice(s, e);
      const context = serializeTree(getRoot(), getSelectedId());
      const instruction = instrInput.value.trim() || "潤飾文字,使其更流暢";

      const system =
        "你是劇本編輯。依指令改寫「選取文字」,維持與專案設定一致。" +
        "只輸出改寫後的文字,不要任何說明。\n\n=== 專案內容 ===\n" + context;
      const user = `選取文字:\n${selected}\n\n指令:${instruction}`;

      const out = await callGemini(key, system, user);
      textarea.setRangeText(out, s, e, "select");
      commit();
    })
  );
}