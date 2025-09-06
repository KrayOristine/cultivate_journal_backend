import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import { initializeGameData } from './services/gameData.service';
import { initializeGuildWarService } from './services/guildWar.service';

// Import modular routes
import authRoutes from './routes/auth.routes';
import playerRoutes from './routes/player.routes';
import guildRoutes from './routes/guild.routes';
import chatRoutes from './routes/chat.routes';
import gameRoutes from './routes/game.routes';
import pvpRoutes from './routes/pvp.routes';
import marketRoutes from './routes/market.routes'; // Import new market routes
import adminRoutes from './routes/admin.routes';
import guildWarRoutes from './routes/guild-war.routes';


const app = express();

// --- Cấu hình Middleware ---
app.use(cors());
app.use(bodyParser.json());

// --- Sử dụng các Routes đã được module hóa ---
// FIX: Reorder routes from most specific to most general to prevent routing conflicts.
// The '/api/admin' route is now correctly placed before the general '/api' routes.
app.use('/api/admin', adminRoutes); // Admin routes (most specific)
app.use('/api/guilds', guildRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/pvp', pvpRoutes);
app.use('/api/market', marketRoutes);
app.use('/api/guild-war', guildWarRoutes);
app.use('/api/auth', authRoutes);

// General game routes should come after more specific ones.
app.use('/api', playerRoutes); // e.g. /api/load, /api/leaderboard
app.use('/api', gameRoutes); // e.g. /api/breakthrough, /api/temper-body


// --- Khởi động Server ---
const port = process.env.PORT || 3001;
app.listen(port, async () => {
    console.log(`Server đang chạy trên cổng ${port}`);
    // Load all game data from DB into cache on startup
    await initializeGameData();
    // Start the guild war scheduler
    initializeGuildWarService();
});