import { betterAuth } from 'better-auth';
import { mongodbAdapter } from '@better-auth/mongo-adapter';
import { client, db } from './db.ts';

export const auth = betterAuth({
  database: mongodbAdapter(db, {
    client,
  }),
  secret: process.env.BETTER_AUTH_SECRET,
  user: {
    additionalFields: {
      role: {
        type: 'string',
        defaultValue: 'user',
        required: false,
        input: true,
      },
      isVerified: {
        type: 'boolean',
        defaultValue: false,
        required: false,
        input: false,
      },
      isBlocked: {
        type: 'boolean',
        defaultValue: false,
        required: false,
        input: false,
      },
    },
  },
});
