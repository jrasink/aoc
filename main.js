#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { main } from './lib/cli.js';

const ROOT = path.dirname(fs.realpathSync(fileURLToPath(import.meta.url)));

// Optional: AOC_SESSION in .env lets `aoc new` download the real input.
const env = path.join(ROOT, '.env');
if (fs.existsSync(env)) {
  process.loadEnvFile(env);
}

process.exitCode = await main(ROOT, process.argv.slice(2), { session: process.env.AOC_SESSION });
