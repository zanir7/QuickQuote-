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
        max_tokens: 1024,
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
                text: `You are an expert upholstery damage assessor for Abeve Upholstery. Analyze this furniture photo and provide a detailed damage assessment. 

Return ONLY valid JSON (no markdown, no code blocks) with this exact structure:
{
  "furnitureType": "type of furniture (couch, chair, ottoman, etc)",
  "overallCondition": "excellent/good/fair/poor",
  "damageDetected": [
    {
      "type": "tear/seam/staining/cushion/zipper/frame/fabric wear",
      "location": "specific location on furniture",
      "severity": "minor/moderate/severe",
      "description": "detailed description"
    }
  ],
  "recommendedServices": [
    {
      "service": "service name",
      "details": "what needs to be done",
      "cost": "?"
    }
  ],
  "estimatedTotalCost": "?",
  "urgency": "low/medium/high",
  "notes": "any additional observations"
}

Be specific about locations (left arm, center cushions, etc) and severity. Only return the JSON object.`,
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

    const textContent = data.content.find((block) => block.type === 'text')?.text;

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
