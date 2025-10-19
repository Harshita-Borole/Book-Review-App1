// -------------------- server.js --------------------
const express = require('express');
const bodyParser = require('body-parser');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const axios = require('axios');

const app = express();
const PORT = 3000;
const secretKey = 'secret123';

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// -------------------- Step 2: Data Storage --------------------
let books = {
  "12345": { title: "Book 1", author: "Author A", reviews: {} },
  "67890": { title: "Book 2", author: "Author B", reviews: {} }
};

let users = {}; // { username: { passwordHash, reviews: {} } }

// -------------------- Step 0: Home route --------------------
app.get('/', (req, res) => {
  res.send('Book Review App Server is running!');
});

// -------------------- Step 3: RESTful API Routes --------------------
// Task 1: Get all books
app.get('/books', (req, res) => res.json(books));

// Task 2: Get book by ISBN
app.get('/books/isbn/:isbn', (req, res) => {
  const book = books[req.params.isbn];
  if (book) res.json(book);
  else res.status(404).json({ message: 'Book not found' });
});

// Task 3: Get books by author
app.get('/books/author/:author', (req, res) => {
  const filteredBooks = Object.values(books).filter(b => b.author === req.params.author);
  res.json(filteredBooks);
});

// Task 4: Get books by title
app.get('/books/title/:title', (req, res) => {
  const filteredBooks = Object.values(books).filter(b => b.title === req.params.title);
  res.json(filteredBooks);
});

// Task 5: Get reviews of a book
app.get('/books/:isbn/reviews', (req, res) => {
  const book = books[req.params.isbn];
  if (book) res.json(book.reviews);
  else res.status(404).json({ message: 'Book not found' });
});

// -------------------- Step 4: User Management --------------------
// Task 6: Register new user
app.post('/register', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ message: 'Username & password required' });
  if (users[username]) return res.status(400).json({ message: 'User already exists' });

  const hash = await bcrypt.hash(password, 10);
  users[username] = { passwordHash: hash, reviews: {} };
  res.json({ message: 'User registered successfully' });
});

// Task 7: Login registered user
app.post('/login', async (req, res) => {
  const { username, password } = req.body;
  const user = users[username];
  if (!user) return res.status(400).json({ message: 'User not found' });

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return res.status(401).json({ message: 'Invalid password' });

  const token = jwt.sign({ username }, secretKey, { expiresIn: '1h' });
  res.json({ token });
});

// -------------------- Step 5: JWT Protected Routes --------------------
const auth = (req, res, next) => {
  const token = req.headers['authorization'];
  if (!token) return res.status(401).json({ message: 'Token required' });

  try {
    req.user = jwt.verify(token.split(' ')[1], secretKey);
    next();
  } catch {
    res.status(403).json({ message: 'Invalid token' });
  }
};

// Task 8: Add/Modify review
app.post('/books/:isbn/review', auth, (req, res) => {
  const { review } = req.body;
  if (!review) return res.status(400).json({ message: 'Review cannot be empty' });

  const book = books[req.params.isbn];
  if (!book) return res.status(404).json({ message: 'Book not found' });

  book.reviews[req.user.username] = review;
  res.json({ message: 'Review added/updated successfully' });
});

// Task 9: Delete review by user
app.delete('/books/:isbn/review', auth, (req, res) => {
  const book = books[req.params.isbn];
  if (!book) return res.status(404).json({ message: 'Book not found' });

  delete book.reviews[req.user.username];
  res.json({ message: 'Review deleted successfully' });
});

// -------------------- Step 6: Axios Examples --------------------
// Task 10: Get all books (async/await)
async function getAllBooks() {
  try {
    const response = await axios.get(`http://localhost:${PORT}/books`);
    console.log('All Books:', response.data);
  } catch (err) {
    console.error(err.message);
  }
}

// Task 11: Get book by ISBN (Promise)
function getBookByISBN(isbn) {
  axios.get(`http://localhost:${PORT}/books/isbn/${isbn}`)
    .then(res => console.log(`Book ${isbn}:`, res.data))
    .catch(err => console.error(err.message));
}

// Task 12: Get books by author (async/await)
async function getBooksByAuthor(author) {
  try {
    const res = await axios.get(`http://localhost:${PORT}/books/author/${author}`);
    console.log(`Books by ${author}:`, res.data);
  } catch (err) {
    console.error(err.message);
  }
}

// Task 13: Get books by title (Promise)
function getBooksByTitle(title) {
  axios.get(`http://localhost:${PORT}/books/title/${title}`)
    .then(res => console.log(`Books titled "${title}":`, res.data))
    .catch(err => console.error(err.message));
}

// -------------------- Start Server --------------------
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);

  // Optional: Test Axios calls
  getAllBooks();
  getBookByISBN('12345');
  getBooksByAuthor('Author A');
  getBooksByTitle('Book 1');
});
