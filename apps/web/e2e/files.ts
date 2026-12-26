/** A ZIP without compression, enough for a made-up LinkedIn export. */
const crc = (data: Buffer) => {
  let sum = ~0;
  for (const byte of data) {
    sum ^= byte;
    for (let i = 0; i < 8; i++) sum = (sum >>> 1) ^ (sum & 1 ? 0xedb88320 : 0);
  }
  return ~sum >>> 0;
};

export function zip(files: Record<string, string>): Buffer {
  const parts: Buffer[] = [];
  const list: Buffer[] = [];
  let at = 0;
  for (const [name, text] of Object.entries(files)) {
    const title = Buffer.from(name);
    const data = Buffer.from(text);
    const head = Buffer.alloc(26);
    head.writeUInt16LE(20, 0);
    head.writeUInt16LE(0x21, 8); // 1 January 1980
    head.writeUInt32LE(crc(data), 10);
    head.writeUInt32LE(data.length, 14);
    head.writeUInt32LE(data.length, 18);
    head.writeUInt16LE(title.length, 22);
    const entry = Buffer.concat([Buffer.from("PK\x03\x04", "latin1"), head, title, data]);
    const rest = Buffer.alloc(14);
    rest.writeUInt32LE(at, 10);
    list.push(Buffer.concat([Buffer.from("PK\x01\x02\x14\x00", "latin1"), head, rest, title]));
    parts.push(entry);
    at += entry.length;
  }
  const index = Buffer.concat(list);
  const end = Buffer.alloc(18);
  end.writeUInt16LE(list.length, 4);
  end.writeUInt16LE(list.length, 6);
  end.writeUInt32LE(index.length, 8);
  end.writeUInt32LE(at, 12);
  return Buffer.concat([...parts, index, Buffer.from("PK\x05\x06", "latin1"), end]);
}

/** The files LinkedIn puts into "Get a copy of your data", for somebody who does not exist. */
export const linkedin = () =>
  zip({
    "Profile.csv": `First Name,Last Name,Maiden Name,Address,Birth Date,Headline,Summary,Industry,Zip Code,Geo Location,Twitter Handles,Websites,Instant Messengers\nمریم,کریمی,,,,مدیر محصول,هفت سال ساخت محصول‌های آموزشی و پرداخت.,,,"تهران, ایران",,[PORTFOLIO:https://example.com/maryam],\n`,
    "Email Addresses.csv": "Email Address,Confirmed,Primary,Updated On\nmaryam@example.com,Yes,Yes,1/1/2024\n",
    "Positions.csv": `Company Name,Title,Description,Location,Started On,Finished On\nآموزش نیک,مدیر محصول,"نرخ تکمیل دوره‌ها را از ۳۱٪ به ۵۴٪ رساندم.\nنقشهٔ راه سه تیم را هماهنگ کردم.",تهران,Mar 2021,\nکیف پول همراه,کارشناس محصول,مسیر پرداخت قسطی را راه انداختم.,تهران,Jul 2017,Feb 2021\n`,
    "Education.csv": "School Name,Start Date,End Date,Notes,Degree Name,Activities\nدانشگاه تهران,2012,2016,,کارشناسی مهندسی صنایع,\n",
    "Skills.csv": "Name\nتحلیل داده\nSQL\nپژوهش کاربر\n",
    "Languages.csv": "Name,Proficiency\nانگلیسی,Full professional proficiency\n",
    "Projects.csv": "Title,Description,Url,Started On,Finished On\nراهنمای تازه‌واردها,مسیر آشنایی با محصول در سه گام.,https://example.com/guide,Jan 2023,Apr 2023\n",
    "messages.csv": "FROM,TO,CONTENT\nعلی,مریم,این پیام خصوصی است و نباید خوانده شود\n",
  });
