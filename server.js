import express from "express";

const app = express();
app.use(express.json({ limit: "16kb" }));

app.get("/", (req, res) => {
  res.type("html").send(`<!DOCTYPE html>
<html lang="fa" dir="rtl">
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Nexa AI</title>
<style>
body{font-family:Tahoma,sans-serif;background:#f4f5f7;margin:16px}
#chat{white-space:pre-wrap;overflow-wrap:anywhere}
input,button{font:inherit;padding:12px;border:1px solid #ccc;border-radius:8px}
input{width:65%}
</style>
<h2>Nexa AI</h2>
<div id="chat"></div>
<form id="form">
<input id="msg" placeholder="پیام شما" required maxlength="2000">
<button>ارسال</button>
</form>
<script>
const form = document.getElementById("form");
const chat = document.getElementById("chat");
const msg = document.getElementById("msg");
form.onsubmit = async e => {
  e.preventDefault();
  const text = msg.value.trim();
  if (!text) return;
  const button = form.querySelector("button");
  button.disabled = true;
  chat.textContent += "\\nشما: " + text + "\\n";
  msg.value = "";
  try {
    const r = await fetch("/chat", {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify({text})
    });
    const data = await r.json();
    chat.textContent += "هوش مصنوعی: " + data.reply + "\\n";
  } catch {
    chat.textContent += "خطا در اتصال\\n";
  } finally {
    button.disabled = false;
  }
};
</script>
</html>`);
});

app.post("/chat", async (req, res) => {
  const text = req.body?.text;
  if (typeof text !== "string" || !text.trim() || text.length > 2000)
    return res.status(400).json({reply:"پیام نامعتبر است"});
  if (!process.env.ONEXAI_API_KEY)
    return res.status(503).json({reply:"کلید API تنظیم نشده"});
  try {
    const r = await fetch("https://1xai.ir/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + process.env.ONEXAI_API_KEY
      },
      body: JSON.stringify({
        model: "gpt-5.5",
        messages: [{role:"user", content:text}]
      }),
      signal: AbortSignal.timeout(60000)
    });
    if (!r.ok) throw new Error("API");
    const data = await r.json();
    res.json({reply:data.choices?.[0]?.message?.content || "پاسخی دریافت نشد"});
  } catch {
    res.status(502).json({reply:"خطا در دریافت پاسخ از مدل"});
  }
});

app.listen(Number(process.env.PORT || 3000), "0.0.0.0");
