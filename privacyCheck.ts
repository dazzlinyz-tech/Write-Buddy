export type PiiReason = 'name' | 'school' | 'phone' | 'address';

export interface PiiCheckResult {
  hasPii: boolean;
  reasons: PiiReason[];
  message: string;
  koreanMessage: string;
}

const NAME_PATTERNS: RegExp[] = [
  /\bmy\s+name\s+is\s+[a-z가-힣]{2,}/i,
  /\bcall\s+me\s+[a-z가-힣]{2,}/i,
  /\bi['’]?m\s+(?:[A-Z][a-z]+\s+[A-Z][a-z]+)\b/,
  /\bi\s+am\s+(?:[A-Z][a-z]+\s+[A-Z][a-z]+)\b/,
  /(?:내\s*이름은|제\s*이름은)\s*[가-힣a-zA-Z]{2,}/i,
];

const SCHOOL_PATTERNS: RegExp[] = [
  /\b[a-zA-Z0-9\s'-]{2,30}\s+(?:middle|high|elementary|junior\s+high)\s+school\b/i,
  /\bi\s+go\s+to\s+[a-zA-Z0-9\s'-]{2,30}\s+school\b/i,
  /\bmy\s+school\s+is\s+[a-zA-Z0-9\s'-]{2,}/i,
  /[가-힣]{1,12}(?:초등학교|중학교|고등학교)/,
];

const PHONE_PATTERNS: RegExp[] = [
  /\b01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}\b/,
  /\b\d{2,3}[-\s.]\d{3,4}[-\s.]\d{4}\b/,
  /\bmy\s+phone\s+(?:number\s+)?is\b/i,
  /(?:전화번호|연락처|핸드폰\s*번호)/,
];

const ADDRESS_PATTERNS: RegExp[] = [
  /\bmy\s+(?:home\s+)?address\s+is\b/i,
  /\bi\s+live\s+(?:at|in)\s+\d{1,5}\s+[a-zA-Z0-9\s]+(?:street|st|road|rd|avenue|ave|lane|ln|dong|gu)\b/i,
  /[가-힣0-9]+(?:시|구)\s+[가-힣0-9]+(?:동|로|길)\s*\d*/,
  /(?:우리\s*집\s*주소는|주소는)/,
];

export function detectPii(text: string): PiiCheckResult {
  const cleaned = text.trim();
  if (!cleaned) {
    return { hasPii: false, reasons: [], message: '', koreanMessage: '' };
  }

  const reasons: PiiReason[] = [];

  if (NAME_PATTERNS.some((re) => re.test(cleaned))) {
    reasons.push('name');
  }
  if (SCHOOL_PATTERNS.some((re) => re.test(cleaned))) {
    reasons.push('school');
  }
  if (PHONE_PATTERNS.some((re) => re.test(cleaned))) {
    reasons.push('phone');
  }
  if (ADDRESS_PATTERNS.some((re) => re.test(cleaned))) {
    reasons.push('address');
  }

  if (reasons.length === 0) {
    return { hasPii: false, reasons: [], message: '', koreanMessage: '' };
  }

  const hasNameOrSchool = reasons.includes('name') || reasons.includes('school');
  const hasPhoneOrAddress = reasons.includes('phone') || reasons.includes('address');

  let message = 'Please do not write your real name or school. Rewrite without them.';
  let koreanMessage = '실명이나 학교 이름을 쓰지 마세요. 개인정보를 빼고 다시 써 주세요.';

  if (!hasNameOrSchool && hasPhoneOrAddress) {
    message = 'Please do not write your phone number or home address. Rewrite without them.';
    koreanMessage = '전화번호나 집 주소를 쓰지 마세요. 개인정보를 빼고 다시 써 주세요.';
  } else if (hasNameOrSchool && hasPhoneOrAddress) {
    message = 'Please do not write your real name, school, phone number, or address. Rewrite without them.';
    koreanMessage = '실명, 학교 이름, 전화번호, 주소는 쓰지 마세요. 빼고 다시 써 주세요.';
  }

  return {
    hasPii: true,
    reasons,
    message,
    koreanMessage,
  };
}
