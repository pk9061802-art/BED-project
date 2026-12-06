require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const Issue = require('./models/Issue');
const { seedData } = require('./utils/seed');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
    await Issue.syncIndexes();

    if (process.env.USE_IN_MEMORY_DB === 'true') {
      await seedData({ reset: false });
      console.log('In-memory MongoDB connected & seeded with initial civic data');
    } else {
      console.log('MongoDB connected successfully');
    }

    app.listen(PORT, () => {
      console.log(
        `Smart City Problem Reporter API running on port ${PORT} (${
          process.env.NODE_ENV || 'development'
        })`
      );
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();
