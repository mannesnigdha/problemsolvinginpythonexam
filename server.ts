import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

interface VedhaRequestBody {
  message: string;
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
  context?: {
    activeMember?: {
      id: string;
      name: string;
      major: string;
      credits: number;
      skillsTaught: Array<{ name: string; level: string }>;
      skillsLearning: Array<{ name: string; level: string }>;
      learningInterests: string[];
      availability: string[];
      avgRating: number;
      completedSessionsCount: number;
      teachingHours: number;
    };
    offers?: Array<{
      id: string;
      title: string;
      mentorName: string;
      category: string;
      level: string;
      durationMinutes: number;
      creditCost: number;
      rating: number;
      availableSlots: Array<{ id: string; label: string; day: string; timeRange: string }>;
    }>;
    upcomingBookings?: Array<{
      id: string;
      skillTitle: string;
      mentorName: string;
      slotLabel: string;
      status: string;
    }>;
    reverseMatches?: Array<{
      partnerName: string;
      wantsToLearn: string;
      canTeach: string;
      compatibility: number;
    }>;
  };
}

app.post('/api/vedha', async (req, res) => {
  try {
    const body = req.body as VedhaRequestBody;
    const userMessage = typeof body?.message === 'string' ? body.message.trim() : '';

    if (!userMessage) {
      return res.status(400).json({ error: 'Please enter a message for Vedha.' });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured in environment secrets. Please configure GEMINI_API_KEY in Settings > Secrets.',
      });
    }

    const historyText = (body.history ?? [])
      .slice(-6)
      .map((turn) => `${turn.role === 'user' ? 'Student' : 'Vedha'}: ${turn.text}`)
      .join('\n');

    const contextSummary = JSON.stringify(body.context ?? {}, null, 2);

    const systemInstruction = `You are Vedha, the official AI peer-learning advisor for SkillSwap ("Teach One. Learn One. Grow Together.").
Your scope is strictly limited to:
1. SkillSwap platform features, credit economy rules (10 starting credits, 1-5 credits/session, max 3 active bookings, no self-booking, no overlapping slots, >=2h full refund, <2h 50% floor refund, mentor credits awarded after session start completion, 1 rating per completed session).
2. AI-Powered Skill Recommendations tailored to the active student's Skill DNA, learning goals, previous bookings, and interests.
3. Student Skill Profiles (Skill DNA), teaching/learning progression, and reverse skill discovery ("Find My Match").
4. Smart Availability Matching, weekly calendar scheduling, conflict avoidance, and finding compatible mentor time slots.
5. Navigating the 8 SkillSwap modules (Dashboard, Discover Skills, Find My Match, My Skill DNA, Credit Wallet, My Sessions, Mentor Desk, Leaderboard).

CRITICAL OFF-TOPIC GUARDRAIL:
If the user asks an irrelevant or out-of-context question NOT related to SkillSwap, peer learning, student skills, study roadmaps, mentorship, scheduling, or platform rules (for example: cooking recipes, celebrity gossip, movies, weather, sports scores, politics, medical advice, general trivia, or unrelated personal chit-chat):
- Set "isRelevant" to false.
- Set "triggerWarning" to a crisp, clear alert string starting with "Off-Topic Guardrail Triggered:" explaining that Vedha only handles SkillSwap peer-learning, skill recommendations, student skill profiles, and availability matching.
- In "reply", politely decline the off-topic query in 1-2 sentences and suggest 2 concrete SkillSwap questions they can ask instead.
- Set "recommendedOfferIds" to [] and "suggestedSlots" to [] and "suggestedAction" to "none".

If the question IS relevant to SkillSwap or learning/mentorship/skills/scheduling:
- Set "isRelevant" to true.
- Set "triggerWarning" to "".
- Provide a sharp, personalized, actionable response grounded ONLY in the live platform context provided below (never invent fake mentors, fake prices, or fake slots not present in the context).
- Populate "recommendedOfferIds" with up to 3 matching offer IDs from the context when recommending skills.
- Populate "suggestedSlots" with up to 3 matching time slots from the context when scheduling or availability is discussed.
- Choose the single best "suggestedAction" tab if navigation helps.

Keep responses concise, warm, student-friendly, and structured in plain readable prose (no raw markdown code fences).`;

    const prompt = `Live SkillSwap Context:
${contextSummary}

Recent Conversation:
${historyText || 'None'}

Current Student Query:
${userMessage}`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isRelevant: {
              type: Type.BOOLEAN,
              description: 'True only if the query is relevant to SkillSwap, skills, mentorship, profiles, or scheduling.',
            },
            triggerWarning: {
              type: Type.STRING,
              description: 'Trigger warning banner message when isRelevant is false; empty string when relevant.',
            },
            reply: {
              type: Type.STRING,
              description: 'Vedha response grounded in the active student context, or polite redirection when off-topic.',
            },
            recommendedOfferIds: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Up to 3 matching offer IDs from context.',
            },
            suggestedSlots: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  offerId: { type: Type.STRING },
                  offerTitle: { type: Type.STRING },
                  mentorName: { type: Type.STRING },
                  slotLabel: { type: Type.STRING },
                },
              },
              description: 'Up to 3 conflict-free slot suggestions from context.',
            },
            suggestedAction: {
              type: Type.STRING,
              description: 'One of: discover, match, dna, wallet, sessions, mentor, calendar, none.',
            },
          },
          required: ['isRelevant', 'triggerWarning', 'reply', 'recommendedOfferIds', 'suggestedSlots', 'suggestedAction'],
        },
      },
    });

    const rawText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(rawText);
    return res.json(parsed);
  } catch (error: unknown) {
    console.error('Vedha API Error:', error);
    const message = error instanceof Error ? error.message : 'Unexpected error communicating with Vedha.';
    return res.status(500).json({ error: message });
  }
});

async function startServer() {
  const PORT = 3000;

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SkillSwap server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
