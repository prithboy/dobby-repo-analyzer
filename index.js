import 'dotenv/config';
import express from 'express';
import bodyParser from 'body-parser';
import cors from 'cors';
import fetch from 'node-fetch';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'dist')));

const DOBBY_API_KEY = process.env.DOBBY_API_KEY;

// Function to safely fetch files from GitHub
async function fetchRepoFiles(repoUrl) {
  const urlParts = repoUrl.replace('https://github.com/', '').split('/');
  const owner = urlParts[0];
  const repo = urlParts[1];
  const apiUrl = `https://api.github.com/repos/${owner}/${repo}/contents`;

  const response = await fetch(apiUrl);
  if (!response.ok) throw new Error('Cannot fetch repo: ' + response.status);
  const files = await response.json();

  const fileContents = [];
  let totalLength = 0;
  const MAX_TOTAL = 80000; // ~safe token limit

  for (const f of files) {
    if (f.type === 'file' && f.size < 20000 && !f.name.endsWith('.png') && !f.name.endsWith('.jpg')) {
      const contentResp = await fetch(f.download_url);
      const content = await contentResp.text();
      const trimmed = content.slice(0, 300); // smaller preview
      totalLength += trimmed.length;

      fileContents.push({ path: f.path, contentPreview: trimmed });

      if (totalLength > MAX_TOTAL) break; // stop early
    }
  }
  return fileContents;
}

// Function to call Fireworks Dobby model
async function callDobbyModel(prompt) {
  const resp = await fetch('https://api.fireworks.ai/inference/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${DOBBY_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'accounts/sentientfoundation/models/dobby-unhinged-llama-3-3-70b-new',
      messages: [
        {
          role: 'system',
          content: 'You are a professional project summarizer. Always reply with a simple English paragraph (no JSON, no lists).'
        },
        {
          role: 'user',
          content: prompt
        }
      ]
    })
  });

  const data = await resp.json();
  if (!resp.ok) throw new Error(data.error?.message || 'Model request failed');
  return data.choices?.[0]?.message?.content || 'No summary returned';
}

// Main API route
app.post('/api/analyze', async (req, res) => {
  try {
    const { repoUrl } = req.body;
    if (!repoUrl) return res.status(400).json({ error: 'Missing repoUrl' });

    const files = await fetchRepoFiles(repoUrl);

    const prompt = `Analyze this GitHub repository and summarize it clearly.
Focus on:
- What this project does
- How many files and lines (roughly)
- Main technologies or languages
- Key features or logic
- What could be improved

Keep it short, clean, and easy to read.

Here’s the project data:
${JSON.stringify(files, null, 2)}`;

    const dobbyResponse = await callDobbyModel(prompt);
    res.json({ summary: dobbyResponse });

  } catch (err) {
    console.error('Error analyzing repo:', err);
    res.status(500).json({ error: 'Failed to analyze repo: ' + err.message });
  }
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`✅ Dobby Repo Analyzer running on http://localhost:${PORT}`));

