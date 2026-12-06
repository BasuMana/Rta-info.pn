import serverless from 'serverless-http';
import { createStandaloneApiApp } from '../../src/server/apiRouter.ts';

const app = createStandaloneApiApp();

export const handler = serverless(app);
