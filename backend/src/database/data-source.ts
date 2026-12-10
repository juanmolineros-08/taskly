import 'dotenv/config';
import { DataSource } from 'typeorm';
import { dbOptions } from './db-config.js';

export default new DataSource(dbOptions(process.env));
