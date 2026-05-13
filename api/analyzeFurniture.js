export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { imageBase64 } = req.body;

  if (!imageBase64) {
    return res.status(400).json({ error: 'No image provided' });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ error: 'API key not configured' });
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
      },
      body: JSON.stringify({
        model: 'claude-opus-4-1-20250805',
        max_tokens: 500,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                source: {
                  type: 'base64',
                  media_type: 'image/jpeg',
                  data: imageBase64,
                },
              },
              {
                type: 'text',
                text: `You are a furniture repair assistant for Abeve Upholstery. Analyze this furniture photo and give a SHORT, CONVERSATIONAL damage summary focused only on what impacts repair cost.

Format as JSON with exactly this structure (no markdown, just JSON):
{
  "furnitureType": "chair/couch/ottoman/etc",
  "damageFound": ["list of damage in plain language", "e.g. 2-inch tear on left arm", "worn seam at back", "compression in cushion center"],
  "estimatedScope": "quick_stitch (under 1 hour) / medium_repair (1-3 hours) / major_work (3+ hours)",
  "materialsNeeded": ["thread", "padding if cushion work", "possibly new zipper", "etc"],
  "repairType": "small patch / seam work / cushion restuffing / reupholstery / combination",
  "condition": "good/fair/poor based on overall wear"
}

Focus ONLY on visible damage that affects the actual repair cost. Be specific about sizes and locations. No fluff.`,
              },
            ],
          },
        ],
      }),
    });

    const data = await response.json();

    if (data.error) {
      return res.status(500).json({ error: data.error.message });
    }

    const textContent = data.content?.find((block) => block.type === 'text')?.text;

    if (!textContent) {
      return res.status(500).json({ error: 'No analysis returned' });
    }

    try {
      const analysis = JSON.parse(textContent);
      return res.status(200).json(analysis);
    } catch {
      return res.status(500).json({ error: 'Failed to parse analysis' });
    }
  } catch (error) {
    console.error('Error:', error);
    return res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
  }
}
