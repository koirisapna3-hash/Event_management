import mongoose from 'mongoose';

export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set. Copy server/.env.example to server/.env and fill it in.');
  }

  mongoose.connection.on('error', (err) => {
    console.error('[mongodb] connection error:', err.message);
  });
  mongoose.connection.on('disconnected', () => {
    console.warn('[mongodb] disconnected — the app will not be able to read/write data until it reconnects.');
  });

  // Always use a database named "evently", regardless of whether the pasted
  // connection string includes a database name in its path. This is the #1
  // cause of "my data isn't showing up in MongoDB" — Atlas connection strings
  // often omit the db name, which silently defaults to a database called
  // "test" instead of the one you're looking at in the Atlas UI.
  await mongoose.connect(uri, {
    dbName: process.env.MONGODB_DB_NAME || 'evently',
    serverSelectionTimeoutMS: 8000 // fail fast with a clear error instead of hanging
  });

  const { host, name } = mongoose.connection;
  console.log(`[mongodb] connected — host: ${host}, database: "${name}"`);
  console.log('[mongodb] look for this exact database name in MongoDB Atlas / Compass to find your data.');
}

