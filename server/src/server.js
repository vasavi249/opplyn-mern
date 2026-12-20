import 'dotenv/config';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

const PORT = process.env.PORT || 5000;

async function start() {
  await connectDB();
  console.log('Connected to MongoDB');

  const app = createApp();
  app.listen(PORT, () => {
    console.log(`Opplyn server listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start Opplyn server:', err);
  process.exit(1);
});
