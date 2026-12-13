import { Router, Request, Response } from 'express';

const router = Router();

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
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

  const groqKey = process.env.GROQ_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;

  if (groqKey) {
    try {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${groqKey}`,
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages,
          temperature,
          max_tokens,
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

  if (geminiKey) {
    try {
      const systemMsg = messages.find((m) => m.role === 'system')?.content;
      const contents = messages
        .filter((m) => m.role !== 'system')
        .map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        }));

      const body: Record<string, any> = {
        contents,
        generationConfig: { temperature, maxOutputTokens: max_tokens },
      };
      if (systemMsg) {
        body.systemInstruction = { parts: [{ text: systemMsg }] };
      }

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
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
