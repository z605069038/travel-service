import express from 'express';
import travelRouter from './routes/travel.js';
const app = express();
const port = 3300;
app.listen(port, () => {
  console.log(`Example app listening at http://localhost:${port}`);
});

app.use('/api/travel', travelRouter);