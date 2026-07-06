const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");

function readJson(file, fallback = {}) {
  try {
    return JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
  } catch {
    return fallback;
  }
}

const info = readJson("data/curl-info.json");
const index = readJson("data/index.json");
const daily = readJson("data/dailyNote.json");
const hardChallenge = readJson("data/hardChallenge.json");

const data = index.data || {};
const stats = data.stats || {};
const role = data.role || {};

function serverName(server) {
  return {
    os_euro: "Europe",
    os_usa: "America",
    os_asia: "Asia",
    os_cht: "TW/HK/MO",
  }[server] || server || "?";
}

function val(value, fallback = "?") {
  return value === undefined || value === null || value === "" ? fallback : value;
}

function hardChallengeValue(raw) {
  if (!raw || raw.retcode !== 0 || !raw.data) return "-";

  const d = raw.data;

  const candidates = [
    d.max_round,
    d.max_round_id,
    d.max_difficulty,
    d.difficulty,
    d.difficulty_name,
    d.best_score,
    d.score,
    d.record?.max_round,
    d.record?.max_difficulty,
    d.record?.difficulty,
    d.record?.difficulty_name,
    d.best?.max_round,
    d.best?.max_difficulty,
    d.best?.difficulty,
    d.best?.difficulty_name,
    d.challenge?.max_round,
    d.challenge?.max_difficulty,
    d.challenge?.difficulty,
    d.challenge?.difficulty_name,
  ];

  for (const c of candidates) {
    if (c !== undefined && c !== null && c !== "" && c !== 0 && c !== "0") {
      return String(c);
    }
  }

  return "-";
}

const nickname = role.nickname || data.nickname || "Voyageur";
const adventureRank = role.level || data.level || "?";
const uid = info.role_id || role.game_uid || "?";
const server = info.server || role.region || "os_euro";

const theatre =
  stats.role_combat?.max_round_id ||
  stats.role_combat_max_round ||
  stats.role_combat?.max_round_name ||
  "?";

const hardValue = hardChallengeValue(hardChallenge);

const widget = {
  game: "Genshin Impact",
  username: nickname,
  uid,
  server: serverName(server),
  serverCode: server,
  adventureRank,

  stats: [
    { label: "Jours activité", value: String(val(stats.active_day_number)) },
    { label: "Succès", value: String(val(stats.achievement_number)) },
    { label: "Personnages", value: String(val(stats.avatar_number)) },
    { label: "Affinité max", value: String(val(stats.full_fetter_avatar_num)) },
    { label: "Abîme", value: String(val(stats.spiral_abyss)) },
    { label: "Théâtre", value: theatre === "?" ? "?" : "Acte " + theatre },
    { label: "Carnage chtonien", value: hardValue },
  ],

  bilan: {
    joursActivite: val(stats.active_day_number),
    succes: val(stats.achievement_number),
    personnages: val(stats.avatar_number),
    affiniteMax: val(stats.full_fetter_avatar_num),
    abyme: val(stats.spiral_abyss),
    theatre,
    carnageChtonien: hardValue,
    teleports: val(stats.way_point_number),
    donjons: val(stats.domain_number),
    anemoculus: val(stats.anemoculus_number),
    geoculus: val(stats.geoculus_number),
    electroculus: val(stats.electroculus_number),
    dendroculus: val(stats.dendroculus_number),
    hydroculus: val(stats.hydroculus_number),
    pyroculus: val(stats.pyroculus_number),
    coffresLuxueux: val(stats.luxurious_chest_number),
    coffresPrecieux: val(stats.precious_chest_number),
    coffresDelicats: val(stats.exquisite_chest_number),
    coffresOrdinaires: val(stats.common_chest_number),
    coffresEtranges: val(stats.magic_chest_number),
  },

  live: {
    resin: daily.data?.current_resin !== undefined
      ? `${daily.data.current_resin}/${daily.data.max_resin}`
      : null,
    royaume: daily.data?.current_home_coin !== undefined
      ? `${daily.data.current_home_coin}/${daily.data.max_home_coin}`
      : null,
  },

  updatedAt: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
};

fs.writeFileSync(
  path.join(root, "data/widget.json"),
  JSON.stringify(widget, null, 2),
  "utf8"
);

console.log("OK: data/widget.json créé avec Carnage chtonien");
