import express from 'express';
import { registerApiRoutes } from '../server/registerApiRoutes';

const app = express();
app.disable('x-powered-by');
registerApiRoutes(app);

export default app;
