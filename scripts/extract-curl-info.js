const fs = require("fs");

const text = fs.readFileSync("hoyo.curl", "utf8");

function first(regex) {
  const m = text.match(regex);
  return m ? m[1] : "";
}

const url = first(/https:\/\/[^'"\s\\]+/);
const role_id = first(/[?&]role_id=([0-9]+)/) || first(/[?&]uid=([0-9]+)/);
const server = first(/[?&]server=([^&'"\s\\]+)/) || "os_euro";

let cookie = "";
const cookiePatterns = [
  /-H\s+\$?'Cookie:\s*([^']*)'/i,
  /-H\s+\$?"Cookie:\s*([^"]*)"/i,
  /--cookie\s+\$?'([^']*)'/i,
  /--cookie\s+\$?"([^"]*)"/i,
  /-b\s+\$?'([^']*)'/i,
  /-b\s+\$?"([^"]*)"/i,
];

for (const pattern of cookiePatterns) {
  const m = text.match(pattern);
  if (m) {
    cookie = m[1].trim();
    break;
  }
}

console.log(JSON.stringify({
  url,
  role_id,
  server,
  cookie,
  cookie_length: cookie.length
}, null, 2));
