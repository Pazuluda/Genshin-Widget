const fs = require("fs");

function readJson(path, fallback = {}) {
  try {
    return JSON.parse(fs.readFileSync(path, "utf8"));
  } catch {
    return fallback;
  }
}

function toRoman(value) {
  const map = {
    1: "I",
    2: "II",
    3: "III",
    4: "IV",
    5: "V",
    6: "VI",
    7: "VII",
    8: "VIII",
    9: "IX",
    10: "X",
  };

  const n = Number(value);
  return map[n] || "-";
}

const index = readJson("data/index.json");
const hardChallenge = readJson("data/hardChallenge.json");
const widget = readJson("data/widget.json");

const difficulty =
  index?.data?.stats?.hard_challenge?.difficulty ??
  hardChallenge?.data?.data?.find?.((x) => x?.schedule?.is_valid)?.single?.best?.difficulty ??
  hardChallenge?.data?.data?.[0]?.single?.best?.difficulty ??
  null;

const carnage = toRoman(difficulty);

if (!Array.isArray(widget.stats)) {
  widget.stats = [];
}

const stat = widget.stats.find((s) => s.label === "Carnage chtonien");

if (stat) {
  stat.value = carnage;
} else {
  widget.stats.push({
    label: "Carnage chtonien",
    value: carnage,
  });
}

if (!widget.bilan) {
  widget.bilan = {};
}

widget.bilan.carnageChtonien = carnage;

fs.writeFileSync("data/widget.json", JSON.stringify(widget, null, 2));

console.log(`OK: Carnage chtonien = ${carnage} depuis difficulty=${difficulty}`);
