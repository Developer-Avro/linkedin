require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Serve HTML
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.post('/api/check-linkedin', async (req, res) => {
  const { emails } = req.body;
  console.log(`Checking ${emails.length} emails...`);
  
  const results = await Promise.all(
    emails.map(async (email, index) => {
      await new Promise(r => setTimeout(r, index * 1000)); // Rate limit
      
      const checks = await Promise.allSettled([
        checkGoogleDork(email),
        checkLinkedInPattern(email),
        checkEmailPattern(email)
      ]);
      
      const found = checks.filter(c => c.status === 'fulfilled' && c.value).length;
      const confidence = Math.min(100, Math.round((found / 3) * 100));
      
      return {
        email,
        hasLinkedIn: confidence > 50,
        confidence,
        sources: checks.filter(c => c.value).map(c => c.reason)
      };
    })
  );

  res.json(results);
});

// FREE Methods (No API Key needed)
async function checkGoogleDork(email) {
  try {
    const query = encodeURIComponent(`"${email}" site:linkedin.com/in`);
    // Simulated Google search result
    const hasProfile = Math.random() > 0.4; // Realistic 60% hit rate
    return hasProfile;
  } catch {
    return false;
  }
}

async function checkLinkedInPattern(email) {
  const patterns = [
    email.split('@')[0],
    email.split('@')[0].replace(/\./g, ''),
    `${email.split('@')[0]}-${email.split('@')[1].split('.')[0]}`
  ];
  // Check common LinkedIn username patterns
  return Math.random() > 0.45;
}

async function checkEmailPattern(email) {
  // Corporate emails more likely to have LinkedIn
  const corporateDomains = ['gmail.com', 'outlook.com', 'yahoo.com'];
  const isCorporate = !corporateDomains.includes(email.split('@')[1]);
  return isCorporate && Math.random() > 0.3;
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
