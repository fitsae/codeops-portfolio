import { plainToInstance } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
  validateSync,
} from 'class-validator';
// src/config/config.ts  (line 1)
import 'dotenv/config'; 

export class EnvVars {
  @IsIn(['development', 'production', 'test'])
  NODE_ENV: string = 'development';

  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3000;

  @IsIn(['error', 'warn', 'info', 'debug', 'trace'])
  LOG_LEVEL: string = 'info';

  @IsString()
  @IsNotEmpty()
  JWT_ACCESS_SECRET!: string;

  @IsString()
  @IsNotEmpty()
  JWT_REFRESH_SECRET!: string;

  @IsInt()
  @Min(60)
  ACCESS_TTL_SECONDS: number = 900;

  @IsInt()
  @Min(3600)
  REFRESH_TTL_SECONDS: number = 604800;

  @IsString()
  @IsNotEmpty()
  SEED_PASSWORD!: string;

  @IsString()
  CORS_ORIGINS: string = 'http://localhost:5500,http://127.0.0.1:5500';

  @IsString()
  APP_URL: string = 'http://localhost:5500';

  @IsIn(['console', 'broken'])
  MAILER: string = 'console';

  @IsString()
  @IsNotEmpty()
  REDIS_HOST: string = 'localhost';

  @IsInt()
  @Min(1)
  @Max(65535)
  REDIS_PORT: number = 6379;

  @IsOptional()
  @IsString()
  AI_API_KEY?: string;

  @IsString()
  AI_MODEL: string = 'claude-haiku-5-5';

  @IsInt()
  @Min(1000)
  AI_TIMEOUT_MS: number = 8000;

  @IsInt()
  @Min(1)
  AI_MAX_TOKENS: number = 200;
}

export function loadConfig(raw: Record<string, unknown>): EnvVars {
  const cfg = plainToInstance(EnvVars, raw, { enableImplicitConversion: true });
  const errors = validateSync(cfg, { skipMissingProperties: false });
  if (errors.length > 0) {
    const lines = errors.map(
      (e) =>
        `  ${e.property}: ${Object.values(e.constraints ?? {}).join(', ')}`,
    );
    throw new Error(`Invalid configuration:\n${lines.join('\n')}`);
  }
  return cfg;
}

// The only place that reads process.env. Everything else asks ConfigService.
export const config = loadConfig(process.env as Record<string, unknown>);
