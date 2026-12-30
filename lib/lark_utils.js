import dayjs from "dayjs";
function extractValue(text, key) {
  if (!text) return null;

  const lines = text.split("\n");

  for (const line of lines) {
    if (line.includes(key)) {
      const parts = line.split("=");
      if (parts.length >= 2) {
        return trim(parts.slice(1).join("="));
      }
    }
  }

  return null;
}

const createExtractor = (key) => (text) => extractValue(text, key);
export const getReporter = createExtractor("REPORTER");
export const getFarm = createExtractor("FARM");
export const getStatus = createExtractor("STATUS");

export function trim(str) {
  if (!str) return str;
  return (str || "").trim();
}

// Lark 可能以 HTTP 200 回傳錯誤，須檢查 body 的 code
export function assertLarkOk(data) {
  if (data?.code) {
    throw new Error(`Lark API 錯誤 ${data.code}: ${data.msg}`);
  }
}

export function formatDateTime(time = new Date(), timeunit = 8) {
  return dayjs(time).add(timeunit, "hour").format("YYYY-MM-DD HH:mm:ss");
}
