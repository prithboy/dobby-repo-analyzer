import 'dotenv/config';
import fetch from 'node-fetch';

const DOBBY_API_KEY = process.env.DOBBY_API_KEY;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { repoUrl } = req.body;
    if (!repoUrl) return res.status(400).json({ error: 'Missing repoUrl' });

    // Fetch repo files safely (limit to small files to avoid context overflow)
    const urlParts = repoUrl.replace('https://github.com/', '').split('/');
    const owner = urlParts[0];
    const repo = urlParts[1];
    const apiUrl = `https://api.github.com/repos/${owner}/${repo}/contents`;

    const response = await fetch(apiUrl);
    if (!response.ok) throw new Error('Cannot fetch repo: ' + response.status);
    const files = await response.json();

    // Limit content size
    const safeFiles = [];
    let totalChars = 0;
    for (const f of files) {
      if (f.type === 'file' && f.size < 15000 && !f.name.match(/\.(png|jpg|jpeg|gif|svg|mp4|zip|exe|pdf)$/i)) {
        const cResp = await fetch(f.download_url);
        const text = await cResp.text();
        const trimmed = text.slice(0, 500); // limit each file to 500 chars
        safeFiles.push({ path: f.path, content: trimmed });
        totalChars += trimmed.length;
        if (totalChars > 40000) break; // prevent too large prompt
      }
    }

    // Prepare prompt for Dobby
    const prompt = `
Summarize this GitHub repository in simple paragraph style:
${safeFiles.map(f => `File: ${f.path}\n${f.content}`).join('\n\n')}
`;

    // Call Fireworks Dobby API
    const dobbyResp = await fetch('https://api.fireworks.ai/inference/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${DOBBY_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'accounts/sentientfoundation/models/dobby-unhinged-llama-3-3-70b-new',
        messages: [
          { role: 'system', content: 'You are a summarizer. Reply in simple, clear paragraph style.' },
          { role: 'user', content: prompt },
        ]
      })
    });

    const data = await dobbyResp.json();
    if (!dobbyResp.ok) throw new Error(data.error?.message || 'Model failed');

    const summary = data.choices?.[0]?.message?.content || 'No summary';
    res.status(200).json({ summary });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to analyze repo: ' + err.message });
  }
}
