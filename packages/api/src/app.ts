import express from 'express';
import cors from 'cors';
import authRouter from './routes/auth';
import contractorsRouter from './routes/contractors';
import consumersRouter from './routes/consumers';
import listingsRouter from './routes/listings';
import searchRouter from './routes/search';
import reviewsRouter from './routes/reviews';
import inquiriesRouter from './routes/inquiries';
import categoriesRouter from './routes/categories';
import notificationsRouter from './routes/notifications';
import { errorHandler } from './errors';

const app = express();

app.use(cors());
app.use(express.json());

app.use('/auth', authRouter);
app.use('/contractors', contractorsRouter);
app.use('/consumers', consumersRouter);
app.use('/listings', listingsRouter);
app.use('/search', searchRouter);
app.use('/reviews', reviewsRouter);
app.use('/inquiries', inquiriesRouter);
app.use('/categories', categoriesRouter);
app.use('/notifications', notificationsRouter);

app.use(errorHandler);

export default app;
