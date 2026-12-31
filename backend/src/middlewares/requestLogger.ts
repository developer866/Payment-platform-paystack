
import { Request, Response, NextFunction } from "express";
import fs from "node:fs";
import path from "node:path";

// Create logs directory if it doesn't exist
const logsDirectory = path.join(process.cwd(), "logs");

if (!fs.existsSync(logsDirectory)) {
  fs.mkdirSync(logsDirectory, { recursive: true });
}

// Create the log file
const logFile = path.join(logsDirectory, "requests.log");

const requestLogger = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const startTime = Date.now();

  res.on("finish", () => {
    const log = {
      timestamp: new Date().toISOString(),
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      statusCode: res.statusCode,
      duration: `${Date.now() - startTime}ms`,
    };

    // Append request information to the file
    fs.appendFile(
      logFile,
      JSON.stringify(log) + "\n",
      (error) => {
        if (error) {
          console.error("Failed to write request log:", error);
        }
      }
    );
  });

  next();
};

export default requestLogger;
