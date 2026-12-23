import express, { type Express, type Request, type Response } from 'express';
import cors from 'cors';
import router from './routes/index.ts';
import { cropRoutes } from './modules/crops/crop.route.ts';

const app: Express = express();

app.use(
  cors({
    origin: [
      'https://krishihaat-client-teal.vercel.app',
      'http://localhost:3000',
    ],
    credentials: true,
  }),
);

app.use('/api/crops', cropRoutes);
app.use('/api/v1', router)

app.get('/', (req: Request, res: Response) => {
  res.send('Hello World!');
});

export default app