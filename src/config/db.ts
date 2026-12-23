import { MongoClient } from 'mongodb';
import 'dotenv/config'

export const client = new MongoClient(`mongodb+srv://${process.env.DB_USERNAME}:${process.env.DB_PASSWORD}@cluster0.eimgd93.mongodb.net/`);

export async function connectToMongoDB() {
  try {
    await client.connect();
    console.log("You successfully connected to MongoDB!");
    return client;
  } catch (err) {
    console.dir(err);
  }
}
export const db = client.db('krishihaat');

export async function disconnectFromMongoDB() {
  await client.close();
}
