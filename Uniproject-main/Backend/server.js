const app = require('./app');
const db = require('./db');

const PORT = process.env.PORT || 4000;

db.connect()
  .then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server is running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error('Database connection failed', error);
    process.exit(1);
  });

module.exports = app;
