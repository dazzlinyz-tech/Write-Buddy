import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { detectPii } from './src/utils/privacyCheck.ts';
import type {
  BrainstormPromptResult,
  CoachFeedback,
  CoachingMode,
  FinishSummaryResult,
  RewriteCheckResult,
  WritingLevel,
} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function sanitizeCoachLanguage(text: string): string {
  return text
    .replace(/\bwrong\b/gi, 'needs a small change')
    .replace(/\bmistakes?\b/gi, 'parts to improve')
    .replace(/\bbad\b/gi, 'tricky')
    .trim();
}

function splitSentences(text: string): string[] {
  const matches = text
    .trim()
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return matches.length > 0 ? matches : [text.trim()].filter(Boolean);
}

function recommendCoachingMode(draft: string): { mode: CoachingMode; reason: string } {
  const sentences = splitSentences(draft);
  const hasGrammarPattern = /\b(?:is|are|like|love)\s+(play|draw|read|swim|run|cook|sing|dance|watch|listen)\b/i.test(
    draft
  );
  if (hasGrammarPattern) {
    return {
      mode: 'grammar',
      reason: 'Grammar Coach is recommended to check verb forms in your sentence.',
    };
  }

  const connectors = draft.match(/\b(and|but|because|so|first|then|next|finally)\b/gi) || [];
  if (sentences.length >= 3 && connectors.length === 0) {
    return {
      mode: 'structure',
      reason: 'Structure Coach is recommended to connect your sentences smoothly.',
    };
  }

  const words = draft.toLowerCase().match(/[a-z]+/g) || [];
  const repeatedSimple =
    /\b(good|nice|fun|very|like)\b/i.test(draft) &&
    words.filter((w) => w === 'fun' || w === 'good' || w === 'nice').length >= 2;
  if (repeatedSimple) {
    return {
      mode: 'vocabulary',
      reason: 'Vocabulary Coach is recommended to try fresh descriptive words.',
    };
  }

  if (sentences.length < 4) {
    return {
      mode: 'idea',
      reason: 'Idea Coach is recommended to help you add reasons or feelings.',
    };
  }

  return {
    mode: 'grammar',
    reason: 'Grammar Coach is recommended to polish your sentence structure.',
  };
}

function buildFallbackFeedback(
  draft: string,
  topicTitle: string,
  requestedMode?: CoachingMode
): CoachFeedback {
  const sentences = splitSentences(draft);
  const first = sentences[0] || draft.trim();
  const recommendation = recommendCoachingMode(draft);
  const mode: CoachingMode = requestedMode || recommendation.mode;

  if (mode === 'vocabulary') {
    const target = sentences.find((s) => /\b(good|nice|fun|great|like)\b/i.test(s)) || first;
    return {
      mode: 'vocabulary',
      recommendedMode: recommendation.mode,
      recommendationReason: recommendation.reason,
      highlightedSentence: target,
      praise: `Your ideas about ${topicTitle.toLowerCase()} are clear and friendly.`,
      fix: 'Look for a simple word you can upgrade.',
      question: 'Which richer word fits your feeling best?',
      koreanPraise: '주제에 대한 생각이 명확하고 읽기 쉬워요.',
      koreanFix: '비슷하거나 쉬운 단어를 더 생생한 단어로 바꿔 볼 수 있어요.',
      koreanQuestion: '내 기분이나 특징을 잘 보여 주는 새 단어를 하나 골라 볼까요?',
      hint1: `Check the describing word in: "${target}"`,
      hint2: 'Instead of "good" or "fun", what feeling word fits better?',
      hint3: 'Look at a different sentence: "Painting feels peaceful and exciting."',
      koreanHint1: `이 문장의 꾸며 주는 말을 보세요: "${target}"`,
      koreanHint2: '"good"나 "fun" 대신 어떤 느낌의 단어가 어울릴까요?',
      koreanHint3: '다른 예시 문장: "Painting feels peaceful and exciting."',
      vocabularyOptions: [
        { word: 'exciting', korean: '신나는', tip: 'Use for fun activities.' },
        { word: 'peaceful', korean: '평화로운 / 마음이 편한', tip: 'Use when you feel calm.' },
        { word: 'creative', korean: '창의적인', tip: 'Use when you make new things.' },
      ],
      isFallback: true,
    };
  }

  if (mode === 'idea') {
    const target = sentences[sentences.length - 1] || first;
    return {
      mode: 'idea',
      recommendedMode: recommendation.mode,
      recommendationReason: recommendation.reason,
      highlightedSentence: target,
      praise: 'You have a great main topic. Nice start!',
      fix: 'Look at the end of your paragraph.',
      question: 'Can you add one reason, example, or feeling?',
      koreanPraise: '중심 주제가 아주 분명해요. 좋은 출발이에요!',
      koreanFix: '글의 마지막 부분에 이유나 느낌, 예시를 하나 더 넣어 보세요.',
      koreanQuestion: '왜 좋은지, 또는 어떤 경험이 있었는지 한 문장 더해 볼까요?',
      hint1: `Look after this sentence: "${target}"`,
      hint2: 'Who were you with, or how did you feel?',
      hint3: 'Look at a different sentence: "I enjoy cooking because my family smiles."',
      koreanHint1: `이 문장 뒤를 살펴보세요: "${target}"`,
      koreanHint2: '누구와 있었는지, 기분이 어땠는지 덧붙여 볼까요?',
      koreanHint3: '다른 예시 문장: "I enjoy cooking because my family smiles."',
      isFallback: true,
    };
  }

  if (mode === 'structure') {
    const target = sentences[1] || first;
    return {
      mode: 'structure',
      recommendedMode: recommendation.mode,
      recommendationReason: recommendation.reason,
      highlightedSentence: target,
      praise: 'Your sentences stay focused on one topic!',
      fix: 'Look at how your sentences connect together.',
      question: 'Can you link two ideas using "because", "so", or "then"?',
      koreanPraise: '문장들이 한 가지 주제에 잘 모여 있어요!',
      koreanFix: '문장과 문장이 자연스럽게 이어지도록 연결어를 살펴보세요.',
      koreanQuestion: '"because", "so", "then" 같은 연결어로 두 생각을 이어 볼까요?',
      hint1: `Look between your first sentence and: "${target}"`,
      hint2: 'Which word shows order (first, then) or reason (because, so)?',
      hint3: 'Look at a different sentence: "First, I stretch. Then, I run because it refreshes me."',
      koreanHint1: `첫 문장과 이 문장 사이를 보세요: "${target}"`,
      koreanHint2: '순서(first, then)나 이유(because, so)를 보여 주는 말은 무엇일까요?',
      koreanHint3: '다른 예시 문장: "First, I stretch. Then, I run because it refreshes me."',
      isFallback: true,
    };
  }

  const gerundMatch = draft.match(/\b(?:is|are|like|love)\s+(play|draw|read|swim|run|cook|sing|dance|watch|listen)\b/i);
  if (gerundMatch) {
    const targetSentence =
      sentences.find((s) => new RegExp(`\\b${gerundMatch[0]}\\b`, 'i').test(s)) || first;
    return {
      mode: 'grammar',
      recommendedMode: recommendation.mode,
      recommendationReason: recommendation.reason,
      highlightedSentence: targetSentence,
      praise: `You shared a clear idea about ${topicTitle.toLowerCase()}.`,
      fix: 'Look closely at the highlighted sentence.',
      question: `After "${gerundMatch[0].split(/\s+/)[0]}", can you use a word ending in "-ing"?`,
      koreanPraise: '주제에 맞는 좋은 생각을 분명하게 잘 썼어요.',
      koreanFix: '강조된 문장의 동사 모양을 다시 한 번 살펴보세요.',
      koreanQuestion: 'be동사(is)나 like 뒤에는 동사에 "-ing"를 붙여서 쓸 수 있을까요?',
      hint1: `Look at this part: "${targetSentence}"`,
      hint2: 'What happens when you add "-ing" to the action word?',
      hint3: 'Look at a different sentence: "My favorite activity is swimming." What pattern do you see?',
      koreanHint1: `이 문장을 살펴보세요: "${targetSentence}"`,
      koreanHint2: '행동을 나타내는 단어 끝에 "-ing"를 붙이면 어떻게 될까요?',
      koreanHint3: '다른 문장을 보세요: "My favorite activity is swimming." 어떤 규칙이 보이나요?',
      isFallback: true,
    };
  }

  const targetSentence = sentences[1] || first;
  return {
    mode: 'grammar',
    recommendedMode: recommendation.mode,
    recommendationReason: recommendation.reason,
    highlightedSentence: targetSentence,
    praise: 'Your sentences are clear and easy to follow!',
    fix: 'Check the verb tense or small details in this sentence.',
    question: 'Does the verb match the subject and time (now or past)?',
    koreanPraise: '문장이 읽기 쉽고 흐름이 좋아요!',
    koreanFix: '이 문장의 동사 모양(현재형/과거형)이나 시제를 한 번 확인해 보세요.',
    koreanQuestion: '주어와 시간(지금인지 과거인지)에 동사 모양이 잘 맞나요?',
    hint1: `Look closely at: "${targetSentence}"`,
    hint2: 'Check the action word (verb) and punctuation at the end.',
    hint3: 'Look at a different sentence: "She plays piano every Sunday." What pattern do you see?',
    koreanHint1: `이 문장을 자세히 보세요: "${targetSentence}"`,
    koreanHint2: '동사 형태와 문장 끝 마침표를 확인해 보세요.',
    koreanHint3: '다른 예시 문장: "She plays piano every Sunday." 어떤 규칙이 보이나요?',
    isFallback: true,
  };
}

function buildFallbackRewriteCheck(
  firstDraft: string,
  rewrittenText: string,
  currentLevel: WritingLevel,
  hintsUsed: number
): RewriteCheckResult {
  const changed = firstDraft.trim() !== rewrittenText.trim();
  if (!changed) {
    const nextLevel: WritingLevel = hintsUsed >= 2 && currentLevel > 1 ? ((currentLevel - 1) as WritingLevel) : currentLevel;
    return {
      fixed: false,
      feedback: 'Your text looks the same. Try changing one sentence with the hints.',
      koreanFeedback: '아직 바뀐 부분이 보이지 않아요. 힌트를 보고 한 문장만 고쳐 보세요.',
      nextLevel,
      levelChangeDirection: nextLevel < currentLevel ? 'down' : 'same',
      levelChangeReason:
        nextLevel < currentLevel
          ? 'Moved down one level for extra support on your next quest.'
          : 'Same level so you can keep practicing comfortably.',
      isFallback: true,
    };
  }

  if (hintsUsed <= 1) {
    const nextLevel: WritingLevel = currentLevel < 3 ? ((currentLevel + 1) as WritingLevel) : 3;
    return {
      fixed: true,
      feedback: 'Nice revision! You improved your sentence by yourself.',
      koreanFeedback: '잘 고쳤어요! 스스로 문장을 더 멋지게 바꾸었네요.',
      nextLevel,
      levelChangeDirection: nextLevel > currentLevel ? 'up' : 'same',
      levelChangeReason:
        nextLevel > currentLevel
          ? `Great job fixing it with little help! Next quest unlocks Level ${nextLevel}.`
          : 'Great job! You are writing independently at Level 3.',
      isFallback: true,
    };
  }

  const nextLevel: WritingLevel = hintsUsed >= 3 && currentLevel > 1 ? ((currentLevel - 1) as WritingLevel) : currentLevel;
  return {
    fixed: true,
    feedback: 'Good effort revising your paragraph with Buddy’s hints!',
    koreanFeedback: '버디의 힌트를 참고해서 끝까지 잘 고쳤어요!',
    nextLevel,
    levelChangeDirection: nextLevel < currentLevel ? 'down' : 'same',
    levelChangeReason:
      nextLevel < currentLevel
        ? `Moved to Level ${nextLevel} for gentler sentence support next time.`
        : `Staying at Level ${nextLevel} to keep building confidence.`,
    isFallback: true,
  };
}

function buildFallbackFinishSummary(firstDraft: string, finalText: string): FinishSummaryResult {
  const firstWords = firstDraft.trim().split(/\s+/).filter(Boolean).length;
  const finalWords = finalText.trim().split(/\s+/).filter(Boolean).length;
  if (finalWords > firstWords + 2) {
    return {
      summary: 'You added helpful details to make your paragraph richer. Great job!',
      koreanSummary: '처음 글보다 자세한 내용을 더해 문단이 훨씬 풍부해졌어요. 정말 잘했어요!',
      isFallback: true,
    };
  }
  if (firstDraft.trim() !== finalText.trim()) {
    return {
      summary: 'You noticed what to improve and revised your sentences carefully. Nice work!',
      koreanSummary: '고칠 부분을 스스로 발견하고 문장을 차근차근 잘 다듬었어요!',
      isFallback: true,
    };
  }
  return {
    summary: 'You completed all writing steps from planning to finishing. Keep going!',
    koreanSummary: '계획부터 마무리까지 글쓰기의 모든 단계를 끝까지 완주했어요!',
    isFallback: true,
  };
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '150kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/coach/brainstorm', async (req: Request, res: Response) => {
    const body = req.body as { topicTitle?: unknown; existingNotes?: unknown };
    const topicTitle = typeof body.topicTitle === 'string' ? body.topicTitle.trim().slice(0, 120) : 'My Writing';
    const existingNotes = typeof body.existingNotes === 'string' ? body.existingNotes.trim().slice(0, 1000) : '';

    if (existingNotes) {
      const pii = detectPii(existingNotes);
      if (pii.hasPii) {
        res.status(400).json({ error: 'PII_DETECTED', message: pii.message, koreanMessage: pii.koreanMessage });
        return;
      }
    }

    const fallback: BrainstormPromptResult = {
      questions: [
        { english: 'What is one small detail you remember well?', korean: '가장 잘 기억나는 작은 장면이나 특징은 무엇인가요?' },
        { english: 'Why is this important or fun for you?', korean: '이것이 나에게 왜 중요하거나 즐거운가요?' },
        { english: 'How do you feel at the end?', korean: '마지막에는 어떤 기분이 드나요?' },
      ],
      isFallback: true,
    };

    const ai = getGeminiClient();
    if (!ai) {
      res.json(fallback);
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Topic: ${topicTitle}\nStudent notes so far: ${existingNotes || '(none yet)'}`,
        config: {
          systemInstruction:
            'You are Buddy, an English writing coach for Korean Grade 1 middle school students (CEFR A2). ' +
            'Generate 3 short brainstorming questions to help the student think of ideas. ' +
            'Never write a sample paragraph or complete sentences for them. Keep each question under 12 words in simple A2 English, with a friendly Korean translation.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    english: { type: Type.STRING },
                    korean: { type: Type.STRING },
                  },
                  required: ['english', 'korean'],
                },
              },
            },
            required: ['questions'],
          },
        },
      });
      const parsed = JSON.parse((response.text ?? '').trim()) as {
        questions?: Array<{ english: string; korean: string }>;
      };
      const items = Array.isArray(parsed.questions) ? parsed.questions.slice(0, 3) : [];
      if (items.length === 0) {
        res.json(fallback);
        return;
      }
      res.json({ questions: items, isFallback: false } satisfies BrainstormPromptResult);
    } catch (err) {
      console.error('Gemini brainstorm error, using fallback:', err);
      res.json(fallback);
    }
  });

  app.post('/api/coach/feedback', async (req: Request, res: Response) => {
    const body = req.body as {
      draft?: unknown;
      topicTitle?: unknown;
      level?: unknown;
      requestedMode?: unknown;
    };

    const draft = typeof body.draft === 'string' ? body.draft.trim() : '';
    const topicTitle = typeof body.topicTitle === 'string' ? body.topicTitle.trim() : 'My Writing';
    const level = body.level === 1 || body.level === 2 || body.level === 3 ? body.level : 1;
    const requestedMode: CoachingMode | undefined =
      body.requestedMode === 'grammar' ||
      body.requestedMode === 'vocabulary' ||
      body.requestedMode === 'idea' ||
      body.requestedMode === 'structure'
        ? body.requestedMode
        : undefined;

    if (!draft || draft.length > 3000) {
      res.status(400).json({ error: 'Please write a short paragraph before asking Buddy.' });
      return;
    }

    const pii = detectPii(draft);
    if (pii.hasPii) {
      res.status(400).json({
        error: 'PII_DETECTED',
        message: pii.message,
        koreanMessage: pii.koreanMessage,
      });
      return;
    }

    const recommendation = recommendCoachingMode(draft);
    const activeMode: CoachingMode = requestedMode || recommendation.mode;

    const ai = getGeminiClient();
    if (!ai) {
      res.json(buildFallbackFeedback(draft, topicTitle, activeMode));
      return;
    }

    const modeInstructions: Record<CoachingMode, string> = {
      grammar:
        'Focus ONLY on one grammar or sentence structure point (such as verb form, tense, or subject-verb agreement). Highlight the sentence, and give Hint 1 (mark area), Hint 2 (guiding question), and Hint 3 (a different example sentence with the same grammar pattern).',
      vocabulary:
        'Focus ONLY on improving one repeated or overly simple word. Highlight the sentence, suggest 2-3 simple CEFR A2 alternative words in vocabularyOptions with Korean meanings, and ask the student to choose and use one.',
      idea:
        'Focus ONLY on developing ideas. Praise the main idea, point to one place that could use a reason, example, or feeling, and ask a guiding question. Do not write the ideas for them.',
      structure:
        'Focus ONLY on sentence order, transitions, or paragraph flow. Suggest connecting words like "because", "and", "but", "so", "first", or "then" without rewriting their paragraph.',
    };

    try {
      const systemInstruction =
        'You are "Buddy", a friendly English writing coach for Korean middle school students (CEFR A2). ' +
        `Coaching Mode: ${activeMode.toUpperCase()}. ${modeInstructions[activeMode]} ` +
        'Do not rewrite the student\'s text or give a complete corrected answer. ' +
        'Give one specific praise, one point to fix, and one question in easy English under 12 words per sentence (at most one emoji total). ' +
        'Never show a corrected version of the student\'s sentence before the final step. ' +
        'Never use the words "wrong", "bad", or "mistake". Never give scores. ' +
        'If you are not sure, say "I think..." and suggest checking a dictionary or textbook. ' +
        'Also provide warm Korean translations for Korean middle schoolers.';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Topic: ${topicTitle}\nStudent Level: Level ${level}\nStudent Draft:\n"""\n${draft}\n"""`,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              highlightedSentence: { type: Type.STRING },
              praise: { type: Type.STRING },
              fix: { type: Type.STRING },
              question: { type: Type.STRING },
              koreanPraise: { type: Type.STRING },
              koreanFix: { type: Type.STRING },
              koreanQuestion: { type: Type.STRING },
              hint1: { type: Type.STRING },
              hint2: { type: Type.STRING },
              hint3: { type: Type.STRING },
              koreanHint1: { type: Type.STRING },
              koreanHint2: { type: Type.STRING },
              koreanHint3: { type: Type.STRING },
              vocabularyOptions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    word: { type: Type.STRING },
                    korean: { type: Type.STRING },
                    tip: { type: Type.STRING },
                  },
                  required: ['word', 'korean', 'tip'],
                },
              },
            },
            required: [
              'highlightedSentence',
              'praise',
              'fix',
              'question',
              'koreanPraise',
              'koreanFix',
              'koreanQuestion',
              'hint1',
              'hint2',
              'hint3',
              'koreanHint1',
              'koreanHint2',
              'koreanHint3',
            ],
          },
        },
      });

      const rawJson = (response.text ?? '').trim();
      const parsed = JSON.parse(rawJson) as Omit<CoachFeedback, 'mode' | 'isFallback'>;

      const safeFeedback: CoachFeedback = {
        mode: activeMode,
        recommendedMode: recommendation.mode,
        recommendationReason: recommendation.reason,
        highlightedSentence: parsed.highlightedSentence || splitSentences(draft)[0] || draft,
        praise: sanitizeCoachLanguage(parsed.praise || 'You wrote clear ideas!'),
        fix: sanitizeCoachLanguage(parsed.fix || 'Look at one sentence carefully.'),
        question: sanitizeCoachLanguage(parsed.question || 'Can you add one small detail?'),
        koreanPraise: parsed.koreanPraise || '좋은 생각을 잘 표현했어요!',
        koreanFix: parsed.koreanFix || '한 문장을 조금 더 자세히 살펴보세요.',
        koreanQuestion: parsed.koreanQuestion || '조금 더 자세히 써 볼 수 있을까요?',
        hint1: sanitizeCoachLanguage(parsed.hint1 || 'Look at the highlighted sentence.'),
        hint2: sanitizeCoachLanguage(parsed.hint2 || 'What word can you check here?'),
        hint3: sanitizeCoachLanguage(parsed.hint3 || 'Look at a different sentence: "I like swimming because it is fun."'),
        koreanHint1: parsed.koreanHint1 || '강조된 문장을 다시 읽어 보세요.',
        koreanHint2: parsed.koreanHint2 || '어떤 단어를 바꾸면 더 자연스러울까요?',
        koreanHint3: parsed.koreanHint3 || '다른 예시 문장을 보세요: "I like swimming because it is fun."',
        vocabularyOptions:
          activeMode === 'vocabulary' && Array.isArray(parsed.vocabularyOptions)
            ? parsed.vocabularyOptions.slice(0, 3)
            : undefined,
        isFallback: false,
      };

      res.json(safeFeedback);
    } catch (err) {
      console.error('Gemini feedback error, serving prepared fallback hint:', err);
      res.json(buildFallbackFeedback(draft, topicTitle, activeMode));
    }
  });

  app.post('/api/coach/check-rewrite', async (req: Request, res: Response) => {
    const body = req.body as {
      firstDraft?: unknown;
      rewrittenText?: unknown;
      fixPoint?: unknown;
      question?: unknown;
      currentLevel?: unknown;
      hintsUsed?: unknown;
      mode?: unknown;
    };

    const firstDraft = typeof body.firstDraft === 'string' ? body.firstDraft.trim() : '';
    const rewrittenText = typeof body.rewrittenText === 'string' ? body.rewrittenText.trim() : '';
    const fixPoint = typeof body.fixPoint === 'string' ? body.fixPoint.trim() : '';
    const question = typeof body.question === 'string' ? body.question.trim() : '';
    const mode = typeof body.mode === 'string' ? body.mode : 'grammar';
    const currentLevel: WritingLevel =
      body.currentLevel === 1 || body.currentLevel === 2 || body.currentLevel === 3 ? body.currentLevel : 1;
    const hintsUsed =
      typeof body.hintsUsed === 'number' && Number.isFinite(body.hintsUsed)
        ? Math.max(0, Math.min(3, Math.floor(body.hintsUsed)))
        : 0;

    if (!rewrittenText || rewrittenText.length > 3000) {
      res.status(400).json({ error: 'Please write your revised paragraph first.' });
      return;
    }

    const pii = detectPii(rewrittenText);
    if (pii.hasPii) {
      res.status(400).json({
        error: 'PII_DETECTED',
        message: pii.message,
        koreanMessage: pii.koreanMessage,
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.json(buildFallbackRewriteCheck(firstDraft, rewrittenText, currentLevel, hintsUsed));
      return;
    }

    try {
      const systemInstruction =
        'You are "Buddy", a friendly English writing coach for Korean middle school students (CEFR A2). ' +
        'Compare the first draft and the student\'s rewrite. Check if the student addressed the feedback point. ' +
        'Keep your feedback warm, under 12 words per sentence, and CEFR A2 level. ' +
        'Never use the words "wrong", "bad", or "mistake". Never give numeric scores. ' +
        'Do not give a complete rewritten paragraph.';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Coaching Mode: ${mode}\nFirst Draft:\n${firstDraft}\n\nTarget Point: ${fixPoint} / ${question}\n\nStudent Rewrite:\n${rewrittenText}`,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              fixed: { type: Type.BOOLEAN },
              feedback: { type: Type.STRING },
              koreanFeedback: { type: Type.STRING },
            },
            required: ['fixed', 'feedback', 'koreanFeedback'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '').trim()) as {
        fixed?: boolean;
        feedback?: string;
        koreanFeedback?: string;
      };

      const fixed = Boolean(parsed.fixed) && firstDraft.trim() !== rewrittenText.trim();
      let nextLevel: WritingLevel = currentLevel;
      let levelChangeDirection: 'up' | 'same' | 'down' = 'same';
      let levelChangeReason = `Staying at Level ${currentLevel} for your next quest.`;

      if (fixed && hintsUsed <= 1) {
        if (currentLevel < 3) {
          nextLevel = (currentLevel + 1) as WritingLevel;
          levelChangeDirection = 'up';
          levelChangeReason = `You fixed it with little help! Next quest unlocks Level ${nextLevel}.`;
        } else {
          levelChangeReason = 'Awesome independent revision! You stay at Level 3.';
        }
      } else if (!fixed && hintsUsed >= 2) {
        if (currentLevel > 1) {
          nextLevel = (currentLevel - 1) as WritingLevel;
          levelChangeDirection = 'down';
          levelChangeReason = `Next quest uses Level ${nextLevel} so you get more gentle sentence support.`;
        } else {
          levelChangeReason = 'Keeping Level 1 sentence frames to support you step by step.';
        }
      }

      const result: RewriteCheckResult = {
        fixed,
        feedback: sanitizeCoachLanguage(
          parsed.feedback || (fixed ? 'Great job revising your writing!' : 'Try one more small change with the hints.')
        ),
        koreanFeedback:
          parsed.koreanFeedback ||
          (fixed ? '스스로 문장을 아주 잘 고쳤어요!' : '힌트를 한 번 더 보고 문장을 조금만 고쳐 보세요.'),
        nextLevel,
        levelChangeDirection,
        levelChangeReason,
        isFallback: false,
      };

      res.json(result);
    } catch (err) {
      console.error('Gemini check-rewrite error, using fallback:', err);
      res.json(buildFallbackRewriteCheck(firstDraft, rewrittenText, currentLevel, hintsUsed));
    }
  });

  app.post('/api/coach/finish-summary', async (req: Request, res: Response) => {
    const body = req.body as {
      firstDraft?: unknown;
      finalText?: unknown;
      topicTitle?: unknown;
    };

    const firstDraft = typeof body.firstDraft === 'string' ? body.firstDraft.trim() : '';
    const finalText = typeof body.finalText === 'string' ? body.finalText.trim() : '';
    const topicTitle = typeof body.topicTitle === 'string' ? body.topicTitle.trim() : 'My Writing';

    if (!firstDraft || !finalText) {
      res.status(400).json({ error: 'Missing draft texts.' });
      return;
    }

    const pii = detectPii(`${firstDraft}\n${finalText}`);
    if (pii.hasPii) {
      res.status(400).json({ error: 'PII_DETECTED', message: pii.message, koreanMessage: pii.koreanMessage });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.json(buildFallbackFinishSummary(firstDraft, finalText));
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Topic: ${topicTitle}\nFirst Draft:\n${firstDraft}\n\nFinal Draft:\n${finalText}`,
        config: {
          systemInstruction:
            'You are Buddy, an encouraging English writing coach for Korean Grade 1 middle school students (CEFR A2). ' +
            'Write 1 or 2 short positive sentences describing what the student specifically improved between their first draft and final draft. ' +
            'Keep each sentence under 12 words in simple A2 English (e.g. "You added a reason to explain your hobby. Great job!"). ' +
            'Never use negative, judgmental, or discouraging language. Never use "wrong", "bad", or "mistake". Also give a warm Korean translation.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              koreanSummary: { type: Type.STRING },
            },
            required: ['summary', 'koreanSummary'],
          },
        },
      });
      const parsed = JSON.parse((response.text ?? '').trim()) as {
        summary?: string;
        koreanSummary?: string;
      };
      res.json({
        summary: sanitizeCoachLanguage(
          parsed.summary || 'You improved your paragraph step by step. Great job!'
        ),
        koreanSummary:
          parsed.koreanSummary || '처음 글보다 문장을 훨씬 자연스럽게 발전시켰어요. 참 잘했어요!',
        isFallback: false,
      } satisfies FinishSummaryResult);
    } catch (err) {
      console.error('Gemini finish-summary error, using fallback:', err);
      res.json(buildFallbackFinishSummary(firstDraft, finalText));
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Write Buddy server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
