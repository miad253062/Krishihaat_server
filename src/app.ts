import express, { type Express, type Request, type Response } from 'express';
import cors from 'cors';
import router from './routes/index.ts';
import { cropRoutes } from './modules/crops/crop.route.ts';

const app: Express = express();

// The Next.js client runs on a different origin (localhost:3000), so the API
// must opt into cross-origin requests before any route is mounted.
app.use(cors());

app.use('/api/crops', cropRoutes);
app.use('/api/v1', router)

app.get('/', (req: Request, res: Response) => {
  res.send('Hello World!');
});

export default app