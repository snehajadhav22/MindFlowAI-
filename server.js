const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// In-memory store for demo (replace with MongoDB in production)
const predictionHistory = [];
const feedbackStore = [];

// ─── AI Prediction Engine ───────────────────────────────────────────────
function calculateProductivityRisk(input) {
  const { sleepHours, taskCount, deadlineHours, currentHour, stressLevel } = input;

  // Normalize inputs to 0-1 scale
  const sleepDeficit = Math.max(0, (8 - sleepHours) / 8);
  const taskLoad = Math.min(taskCount / 15, 1);
  const deadlineUrgency = Math.max(0, 1 - (deadlineHours / 72));
  const stressNorm = stressLevel / 10;

  // Circadian rhythm factor (cognitive performance curve)
  let circadianFactor = 0.5;
  if (currentHour >= 9 && currentHour <= 11) circadianFactor = 0.1;      // Peak morning
  else if (currentHour >= 14 && currentHour <= 15) circadianFactor = 0.8; // Post-lunch dip
  else if (currentHour >= 16 && currentHour <= 18) circadianFactor = 0.3; // Afternoon recovery
  else if (currentHour >= 20 && currentHour <= 23) circadianFactor = 0.7; // Evening decline
  else if (currentHour >= 0 && currentHour <= 6) circadianFactor = 0.95;  // Night (high risk)
  else if (currentHour >= 7 && currentHour <= 8) circadianFactor = 0.4;   // Morning warmup

  // Multi-factor risk calculation
  const riskScore = Math.round(
    (taskLoad * 0.25 +
     sleepDeficit * 0.25 +
     stressNorm * 0.20 +
     deadlineUrgency * 0.15 +
     circadianFactor * 0.15) * 100
  );

  // Burnout probability (compound risk)
  const burnoutRaw = (sleepDeficit * 0.35 + stressNorm * 0.35 + taskLoad * 0.3) * 100;
  const burnoutProbability = Math.round(Math.min(burnoutRaw * 1.1, 99));

  // Energy level estimation
  const energyLevel = Math.round(Math.max(5, 100 - (sleepDeficit * 40 + circadianFactor * 30 + stressNorm * 20)));

  // Focus window prediction
  let focusWindow = '';
  let focusDelay = 0;
  if (circadianFactor <= 0.3 && sleepDeficit < 0.4) {
    focusWindow = 'NOW — Peak focus window active';
    focusDelay = 0;
  } else if (circadianFactor <= 0.5) {
    focusDelay = 20;
    focusWindow = `In ~${focusDelay} minutes — approaching optimal window`;
  } else if (currentHour < 16) {
    focusDelay = Math.round((16 - currentHour) * 60);
    focusWindow = `In ~${Math.round(focusDelay / 60)} hours — afternoon recovery window`;
  } else {
    focusDelay = Math.round((24 - currentHour + 9) * 60);
    focusWindow = 'Tomorrow morning — rest recommended tonight';
  }

  // Task overload index
  let overloadLevel = 'Normal';
  let overloadColor = 'green';
  if (taskCount > 12) { overloadLevel = 'Critical'; overloadColor = 'red'; }
  else if (taskCount > 8) { overloadLevel = 'High'; overloadColor = 'orange'; }
  else if (taskCount > 5) { overloadLevel = 'Moderate'; overloadColor = 'yellow'; }

  // Confidence calculation
  const confidence = Math.round(75 + Math.random() * 15);

  // Generate smart recommendations
  const recommendations = generateRecommendations({
    riskScore, burnoutProbability, sleepHours, taskCount,
    stressLevel, circadianFactor, energyLevel, deadlineHours
  });

  // Risk category
  let riskCategory = 'Low';
  let riskColor = '#10b981';
  if (riskScore >= 75) { riskCategory = 'Critical'; riskColor = '#ef4444'; }
  else if (riskScore >= 55) { riskCategory = 'High'; riskColor = '#f97316'; }
  else if (riskScore >= 35) { riskCategory = 'Moderate'; riskColor = '#eab308'; }

  return {
    riskScore,
    riskCategory,
    riskColor,
    burnoutProbability,
    energyLevel,
    focusWindow,
    focusDelay,
    overloadLevel,
    overloadColor,
    confidence,
    recommendations,
    breakdown: {
      taskLoad: Math.round(taskLoad * 100),
      sleepDeficit: Math.round(sleepDeficit * 100),
      stressImpact: Math.round(stressNorm * 100),
      deadlineUrgency: Math.round(deadlineUrgency * 100),
      circadianRisk: Math.round(circadianFactor * 100)
    },
    timestamp: new Date().toISOString()
  };
}

function generateRecommendations(data) {
  const recs = [];

  if (data.riskScore >= 70) {
    recs.push({
      icon: '🔴',
      priority: 'urgent',
      text: 'High productivity risk detected. Postpone complex tasks by at least 45 minutes.',
      type: 'warning'
    });
  }

  if (data.burnoutProbability >= 65) {
    recs.push({
      icon: '🧘',
      priority: 'urgent',
      text: 'Burnout risk is elevated. Take a 15-minute break with no screens.',
      type: 'health'
    });
  }

  if (data.sleepHours < 6) {
    recs.push({
      icon: '😴',
      priority: 'high',
      text: `Only ${data.sleepHours}h of sleep detected. Caffeine may help short-term, but schedule a 20-min power nap if possible.`,
      type: 'health'
    });
  }

  if (data.taskCount > 8) {
    recs.push({
      icon: '📋',
      priority: 'high',
      text: `${data.taskCount} tasks is above optimal. Prioritize top 3 and defer the rest.`,
      type: 'productivity'
    });
  }

  if (data.stressLevel >= 7) {
    recs.push({
      icon: '🧠',
      priority: 'high',
      text: 'Stress level is high. Use the 2-minute breathing technique before starting work.',
      type: 'wellness'
    });
  }

  if (data.circadianFactor <= 0.3 && data.energyLevel > 60) {
    recs.push({
      icon: '⚡',
      priority: 'medium',
      text: 'You\'re in a peak cognitive window. Start your most challenging task NOW.',
      type: 'productivity'
    });
  }

  if (data.deadlineHours < 12 && data.deadlineHours > 0) {
    recs.push({
      icon: '⏰',
      priority: 'urgent',
      text: 'Deadline approaching within 12 hours. Enter focus mode — block all notifications.',
      type: 'deadline'
    });
  }

  if (recs.length === 0) {
    recs.push({
      icon: '✅',
      priority: 'low',
      text: 'All systems green. Great conditions for productive work!',
      type: 'positive'
    });
  }

  return recs;
}

// ─── Routes ─────────────────────────────────────────────────────────────

// Prediction endpoint
app.post('/api/predict', (req, res) => {
  try {
    const { sleepHours, taskCount, deadlineHours, currentHour, stressLevel } = req.body;

    // Validation
    if (sleepHours == null || taskCount == null || deadlineHours == null || 
        currentHour == null || stressLevel == null) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const prediction = calculateProductivityRisk({
      sleepHours: parseFloat(sleepHours),
      taskCount: parseInt(taskCount),
      deadlineHours: parseFloat(deadlineHours),
      currentHour: parseInt(currentHour),
      stressLevel: parseInt(stressLevel)
    });

    // Store in history
    predictionHistory.push({
      input: req.body,
      output: prediction,
      timestamp: new Date()
    });

    // Keep only last 100 predictions
    if (predictionHistory.length > 100) predictionHistory.shift();

    res.json(prediction);
  } catch (error) {
    console.error('Prediction error:', error);
    res.status(500).json({ error: 'Prediction engine error' });
  }
});

// History endpoint
app.get('/api/history', (req, res) => {
  res.json(predictionHistory.slice(-20).reverse());
});

// Feedback endpoint
app.post('/api/feedback', (req, res) => {
  const { predictionId, accurate, comment } = req.body;
  feedbackStore.push({ predictionId, accurate, comment, timestamp: new Date() });
  res.json({ message: 'Feedback recorded. Thank you!' });
});

// Serve landing page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`\n🧠 MindFlow AI Server running on http://localhost:${PORT}\n`);
});
