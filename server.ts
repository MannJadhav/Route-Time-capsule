import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import session from 'express-session';
import sessionFileStore from 'session-file-store';
import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';
import { GoogleGenAI } from '@google/genai';

const FileStore = sessionFileStore(session);

dotenv.config();

const PORT = 3000;
const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const APP_URL = process.env.APP_URL || `http://localhost:${PORT}`;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

// Initialize Gemini
const client = new GoogleGenAI({ apiKey: GEMINI_API_KEY || '' });

// Secure cookie config for AI Studio iframe
const sessionConfig: session.SessionOptions = {
  store: new FileStore({
    path: './sessions',
    retries: 0
  }),
  secret: 'route-time-capsule-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: true,
    sameSite: 'none',
    httpOnly: true,
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  }
};

const oauth2Client = new OAuth2Client(
  CLIENT_ID,
  CLIENT_SECRET,
  `${APP_URL}/auth/callback`
);

// Helper: Calculate distance between two points in km
function getDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

async function generateStory(locationName: string, date: string) {
  if (!GEMINI_API_KEY) return `Captured a beautiful moment at ${locationName}.`;
  
  try {
    const prompt = `Write a very short, evocative, first-person travel journal entry (2 sentences max) for a visit to ${locationName} on ${date}. Focus on the "vibe" and atmosphere. Feel personal and poetic.`;
    const result = await client.models.generateContent({
      model: 'gemini-1.5-flash',
      contents: [{ role: 'user', parts: [{ text: prompt }] }]
    });
    return result.text || `Another chapter in our journey at ${locationName}.`;
  } catch (error) {
    console.error('Gemini error:', error);
    return `Another chapter in our journey at ${locationName}.`;
  }
}

async function startServer() {
  const app = express();
  
  if (process.env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
  }
  
  app.use(session(sessionConfig));
  app.use(express.json());

  // Auth Routes
  app.get('/api/auth/url', (req, res) => {
    const url = oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: [
        'openid',
        'https://www.googleapis.com/auth/userinfo.profile',
        'https://www.googleapis.com/auth/userinfo.email',
        'https://www.googleapis.com/auth/photoslibrary.readonly'
      ]
    });
    res.json({ url });
  });

  app.get(['/auth/callback', '/auth/callback/'], async (req, res) => {
    const { code } = req.query;
    try {
      const { tokens } = await oauth2Client.getToken(code as string);
      (req.session as any).tokens = tokens;
      
      oauth2Client.setCredentials(tokens);
      const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
      const { data } = await oauth2.userinfo.get();
      (req.session as any).user = data;

      res.send(`
        <html>
          <body>
            <script>
              if (window.opener) {
                window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS' }, '*');
                window.close();
              } else {
                window.location.href = '/';
              }
            </script>
            <p>Authentication successful. You can close this window.</p>
          </body>
        </html>
      `);
    } catch (error) {
      console.error('Auth error:', error);
      res.status(500).send('Authentication failed');
    }
  });

  app.get('/api/auth/me', (req, res) => {
    res.json({ user: (req.session as any).user || null });
  });

  app.post('/api/auth/logout', (req, res) => {
    req.session.destroy(() => {
      res.json({ success: true });
    });
  });

  // Photos API
  app.get('/api/photos', async (req, res) => {
    const tokens = (req.session as any).tokens;
    if (!tokens) return res.status(401).json({ error: 'Unauthorized' });

    try {
      const response = await fetch('https://photoslibrary.googleapis.com/v1/mediaItems?pageSize=100', {
        headers: {
          'Authorization': `Bearer ${tokens.access_token}`
        }
      });
      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error('Photos error:', error);
      res.status(500).json({ error: 'Failed to fetch photos' });
    }
  });

  // Dynamic Trip Route
  app.get('/api/trip', async (req, res) => {
    const tokens = (req.session as any).tokens;
    const user = (req.session as any).user;

    if (!tokens) {
      return res.json({
        title: "Welcome! Connect your photos",
        stops: []
      });
    }

    try {
      // Fetch photos with location metadata
      const response = await fetch('https://photoslibrary.googleapis.com/v1/mediaItems?pageSize=100', {
        headers: {
          'Authorization': `Bearer ${tokens.access_token}`
        }
      });
      const data = await response.json();
      const items = data.mediaItems || [];

      const geoItems = items
        .filter((item: any) => item.mediaMetadata?.location?.latitude)
        .sort((a: any, b: any) => new Date(a.mediaMetadata.creationTime).getTime() - new Date(b.mediaMetadata.creationTime).getTime());

      if (geoItems.length === 0) {
        return res.json({
          title: "The Empty Journey",
          stops: []
        });
      }

      // Cluster items into stops (Simple distance/time clustering)
      const stops: any[] = [];
      let currentStop: any = null;

      for (const item of geoItems) {
        const lat = item.mediaMetadata.location.latitude;
        const lng = item.mediaMetadata.location.longitude;
        const time = new Date(item.mediaMetadata.creationTime);

        if (!currentStop || 
            getDistance(currentStop.lat, currentStop.lng, lat, lng) > 20 || // 20km apart
            (time.getTime() - new Date(currentStop.date).getTime()) > 12 * 60 * 60 * 1000 // 12 hours apart
        ) {
          // New Stop
          currentStop = {
            id: stops.length + 1,
            name: "New Discovery", // Will try to reverse geocode or just leave generic
            lat,
            lng,
            date: time.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
            image: `${item.baseUrl}=w800-h600`,
            items: [item]
          };
          stops.push(currentStop);
        } else {
          currentStop.items.push(item);
        }
      }

      // Finalize stops with Gemini stories
      const finalStops = await Promise.all(stops.map(async (stop) => {
        // Try to guess location from coordinates for the prompt
        // In a real app we'd use Maps Reverse Geocoding API
        // For now, we'll just pass coordinates to Gemini
        const story = await generateStory(`Stop at ${stop.lat.toFixed(2)}, ${stop.lng.toFixed(2)}`, stop.date);
        return {
          ...stop,
          name: `Stop ${stop.id}`,
          story
        };
      }));

      res.json({
        title: `${user.given_name || 'My'}'s Route Capsule`,
        stops: finalStops
      });

    } catch (error) {
      console.error('Trip generation error:', error);
      res.status(500).json({ error: 'Failed to generate journey' });
    }
  });

  app.get('/api/config', (req, res) => {
    res.json({
      googleMapsApiKey: process.env.GOOGLE_MAPS_PLATFORM_KEY || ''
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer();
