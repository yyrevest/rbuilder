import pino from 'pino';
import env from '../config/env';

const loggerOptions: any = {
  level: env.LOG_LEVEL,
};

if (env.LOG_PRETTY) {
  loggerOptions.transport = {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'SYS:standard',
      ignore: 'pid,hostname',
    },
  };
}

const logger = pino(loggerOptions);

export default logger;
