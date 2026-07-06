require("dotenv").config();

const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();

const PORT = Number(process.env.PORT || 3022);
const WIDGET_FILE = path.join(__dirname, "data", "widget.json");

function readWidget() {
  if (!fs.existsSync(WIDGET_FILE)) {
    throw new Error("data/widget.json absent. Lance: bash scripts/fetch-hoyo.sh");
  }

  return JSON.parse(fs.readFileSync(WIDGET_FILE, "utf8"));
}

app.get("/", (req, res) => {
  res.json({
    name: "genshin-widget",
    game: "Genshin Impact",
    endpoints: ["/api/status", "/api/widget", "/api/discord-widget"],
  });
});

app.get("/api/status", (req, res) => {
  const exists = fs.existsSync(WIDGET_FILE);

  res.json({
    status: exists ? "ready" : "waiting_data",
    game: "Genshin Impact",
    widgetFile: WIDGET_FILE,
    port: PORT,
  });
});

app.get("/api/widget", (req, res) => {
  try {
    res.json({ data: readWidget() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/discord-widget", (req, res) => {
  try {
    const w = readWidget();
    const dynamic = [
      { type: 1, name: "title", value: w.username },
      {
        type: 1,
        name: "subtitle",
        value: `UID ${w.uid} • ${w.server} • AR ${w.adventureRank}`,
      },
    ];

    for (let i = 0; i < 7; i++) {
      const stat = w.stats[i] || { label: `Stat ${i + 1}`, value: "?" };
      dynamic.push({ type: 1, name: `stat${i + 1}_label`, value: stat.label });
      dynamic.push({ type: 1, name: `stat${i + 1}_value`, value: String(stat.value) });
    }

    dynamic.push({
      type: 1,
      name: "footer",
      value: `Maj ${w.updatedAt}`,
    });

    res.json({ data: { dynamic } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Genshin widget lancé sur http://0.0.0.0:${PORT}`);
});
