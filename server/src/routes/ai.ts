import { Router, Request, Response } from 'express';

const router = Router();

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export function isConfiguredKey(key?: string): boolean {
  const trimmed = key?.trim();
  return Boolean(trimmed && !trimmed.startsWith('your_'));
}

/**
 * POST /api/ai/chat
 * Proxies AI requests to Groq (Llama 3.3 70B) or Google Gemini so API keys stay server-side.
 */
router.post('/chat', async (req: Request, res: Response) => {
  const { messages, temperature = 0.8, max_tokens = 1200 } = req.body as {
    messages?: ChatMessage[];
    temperature?: number;
    max_tokens?: number;
  };

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'messages array is required' });
  }

  const sanitizedMessages: ChatMessage[] = messages
    .filter(
      (m): m is ChatMessage =>
        Boolean(m) &&
        (m.role === 'system' || m.role === 'user' || m.role === 'assistant') &&
        typeof m.content === 'string' &&
        m.content.trim().length > 0
    )
    .slice(-20)
    .map((m) => ({
      role: m.role,
      content: m.content.slice(0, 8000),
    }));

  if (sanitizedMessages.length === 0) {
    return res.status(400).json({ error: 'At least one valid message is required' });
  }

  const safeTemp = Math.min(2, Math.max(0, Number.isFinite(temperature) ? Number(temperature) : 0.8));
  const safeMaxTokens = Math.min(
    4096,
    Math.max(64, Number.isFinite(max_tokens) ? Math.round(Number(max_tokens)) : 1200)
  );

  const groqKey = process.env.GROQ_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  if (isConfiguredKey(groqKey)) {
    try {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${groqKey}`,
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: sanitizedMessages,
          temperature: safeTemp,
          max_tokens: safeMaxTokens,
        }),
      });

      const data: any = await response.json();
      if (response.ok && data?.choices?.[0]?.message?.content) {
        return res.json({
          provider: 'groq',
          content: data.choices[0].message.content,
          choices: data.choices,
        });
      }
      console.warn('Groq API warning:', data?.error || response.statusText);
    } catch (err) {
      console.error('Groq request error:', err);
    }
  }

  if (isConfiguredKey(geminiKey)) {
    try {
      const systemMsg = sanitizedMessages.find((m) => m.role === 'system')?.content;
      const contents = sanitizedMessages
        .filter((m) => m.role !== 'system')
        .map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        }));

      const body: Record<string, any> = {
        contents,
        generationConfig: { temperature: safeTemp, maxOutputTokens: safeMaxTokens },
      };
      if (systemMsg) {
        body.systemInstruction = { parts: [{ text: systemMsg }] };
      }

      const response = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': geminiKey!,
          },
          body: JSON.stringify(body),
        }
      );

      const data: any = await response.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (response.ok && text) {
        return res.json({
          provider: 'gemini',
          content: text,
          choices: [{ message: { role: 'assistant', content: text } }],
        });
      }
      console.warn('Gemini API warning:', data?.error || response.statusText);
    } catch (err) {
      console.error('Gemini request error:', err);
    }
  }

  return res.status(503).json({
    error: 'AI provider unavailable or API key not configured',
    fallback: true,
  });
});

export default router;
