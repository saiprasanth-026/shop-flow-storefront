import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const jwtSecret = process.env.JWT_SECRET || 'shopflow-local-secret';

app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json());

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
});
const User = mongoose.models.User || mongoose.model('User', userSchema);

let memoryUsers = [];
let mongoReady = false;

async function initUserStore() {
  if (!process.env.MONGODB_URI) return;
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    mongoReady = true;
    console.log('Connected to MongoDB');
  } catch (error) {
    console.warn('MongoDB unavailable; using memory store:', error.message);
  }
}

async function findUser(email) {
  if (mongoReady) return User.findOne({ email: email.toLowerCase() });
  return memoryUsers.find((user) => user.email === email.toLowerCase()) || null;
}

async function createUser(name, email, password) {
  const hashed = await bcrypt.hash(password, 10);
  if (mongoReady) return User.create({ name, email: email.toLowerCase(), password: hashed });
  if (memoryUsers.some((user) => user.email === email.toLowerCase())) {
    const error = new Error('Email already registered');
    error.code = 'duplicate';
    throw error;
  }
  const user = { id: String(memoryUsers.length + 1), name, email: email.toLowerCase(), password: hashed };
  memoryUsers.push(user);
  return user;
}

function publicUser(user) {
  return { id: user._id?.toString() || user.id, name: user.name, email: user.email };
}

function createToken(user) {
  return jwt.sign({ id: publicUser(user).id, name: user.name, email: user.email }, jwtSecret, { expiresIn: '7d' });
}

function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return res.status(401).json({ message: 'Please sign in.' });
  try {
    req.user = jwt.verify(header.slice(7), jwtSecret);
    next();
  } catch {
    res.status(401).json({ message: 'Session expired.' });
  }
}

app.get('/api/products', (_req, res) => {
  res.json([
    { id: 1, name: 'Classic Tee', price: 29, category: 'Fashion', rating: 4.8, badge: 'New', image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=900&q=80' },
    { id: 2, name: 'Canvas Tote', price: 42, category: 'Accessories', rating: 4.7, badge: 'Popular', image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80' },
    { id: 3, name: 'Oak Lamp', price: 64, category: 'Home', rating: 4.9, badge: 'Best', image: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80' },
    { id: 4, name: 'Carry Bottle', price: 18, category: 'Wellness', rating: 4.6, badge: 'Eco', image: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=900&q=80' },
    { id: 5, name: 'Sun Hat', price: 26, category: 'Fashion', rating: 4.5, badge: 'Summer', image: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=80' },
    { id: 6, name: 'Leather Wallet', price: 54, category: 'Accessories', rating: 4.9, badge: 'Top', image: 'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=900&q=80' },
    { id: 7, name: 'Cozy Throw', price: 38, category: 'Home', rating: 4.8, badge: 'Warm', image: 'https://images.unsplash.com/photo-1517705008128-361805f42e86?auto=format&fit=crop&w=900&q=80' },
    { id: 8, name: 'Yoga Mat', price: 33, category: 'Wellness', rating: 4.7, badge: 'Fresh', image: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=900&q=80' },
  ]);
});

app.post('/api/auth/signup', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name?.trim() || !email?.trim() || !password) return res.status(400).json({ message: 'Please complete all fields.' });
  try {
    const user = await createUser(name.trim(), email.trim(), password);
    res.status(201).json({ token: createToken(user), user: publicUser(user) });
  } catch (error) {
    res.status(409).json({ message: 'This email is already registered.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email?.trim() || !password) return res.status(400).json({ message: 'Please fill in all fields.' });
  const user = await findUser(email.trim());
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }
  res.json({ token: createToken(user), user: publicUser(user) });
});

app.get('/api/auth/me', authenticate, (req, res) => {
  res.json({ user: { id: req.user.id, name: req.user.name, email: req.user.email } });
});

app.post('/api/newsletter', (req, res) => {
  res.json({ message: req.body.email ? `Thanks! ${req.body.email} joined our list.` : 'Please enter your email.' });
});

const clientDist = path.resolve(__dirname, '../client/dist');
app.use(express.static(clientDist));
app.get('*splat', (_req, res) => {
  if (process.env.NODE_ENV === 'production') return res.sendFile(path.join(clientDist, 'index.html'));
  res.status(404).json({ message: 'API route not found' });
});

await initUserStore();

const demoHash = await bcrypt.hash('123456', 10);
if (!mongoReady) memoryUsers = [{ id: 'demo', name: 'Demo User', email: 'demo@example.com', password: demoHash }];
else {
  if (!(await findUser('demo@example.com'))) await createUser('Demo User', 'demo@example.com', '123456');
}

const port = Number(process.env.PORT) || 5000;
app.listen(port, () => console.log(`ShopFlow API running at http://localhost:${port}`));
