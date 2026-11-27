export interface DiffSegment {
  type: 'same' | 'added' | 'removed';
  text: string;
}

/**
 * Computes a clean word-level diff between `before` and `after` using LCS.
 * Helps CEFR A2 learners clearly see what they added or changed.
 */
export function computeWordDiff(before: string, after: string): DiffSegment[] {
  const aTokens = before.trim().split(/\s+/).filter(Boolean);
  const bTokens = after.trim().split(/\s+/).filter(Boolean);

  if (aTokens.length === 0 && bTokens.length === 0) return [];
  if (aTokens.length === 0) return [{ type: 'added', text: bTokens.join(' ') }];
  if (bTokens.length === 0) return [{ type: 'removed', text: aTokens.join(' ') }];

  const m = aTokens.length;
  const n = bTokens.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array<number>(n + 1).fill(0));

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (aTokens[i - 1] === bTokens[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = dp[i - 1][j] >= dp[i][j - 1] ? dp[i - 1][j] : dp[i][j - 1];
      }
    }
  }

  const raw: DiffSegment[] = [];
  let i = m;
  let j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && aTokens[i - 1] === bTokens[j - 1]) {
      raw.push({ type: 'same', text: aTokens[i - 1] });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      raw.push({ type: 'added', text: bTokens[j - 1] });
      j--;
    } else if (i > 0) {
      raw.push({ type: 'removed', text: aTokens[i - 1] });
      i--;
    }
  }

  raw.reverse();

  const merged: DiffSegment[] = [];
  for (const seg of raw) {
    const prev = merged[merged.length - 1];
    if (prev && prev.type === seg.type) {
      prev.text = `${prev.text} ${seg.text}`;
    } else {
      merged.push({ ...seg });
    }
  }
  return merged;
}
