import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { spawn } from "child_process";
import path from "path";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  app.get(api.detections.list.path, async (req, res) => {
    const detections = await storage.getDetections();
    res.json(detections);
  });

  app.get(api.detections.stats.path, async (req, res) => {
    const stats = await storage.getStats();
    res.json(stats);
  });

  app.get(api.screenshots.list.path, async (req, res) => {
    const list = await storage.getScreenshots();
    res.json(list);
  });

  app.post(api.screenshots.create.path, async (req, res) => {
    try {
      const data = api.screenshots.create.input.parse(req.body);
      const record = await storage.createScreenshot(data);
      res.status(201).json(record);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      console.error("Failed to save screenshot:", err);
      res.status(500).json({ message: "Failed to save screenshot" });
    }
  });

    app.post(api.detections.detect.path, async (req, res) => {
    try {
      const { image } = api.detections.detect.input.parse(req.body);
      
      const pythonCommand = process.platform === "win32" ? "python" : "python3";
      
      const pythonProcess = spawn(pythonCommand, [
        path.join(process.cwd(), "server", "py", "detect.py")
      ], {
        stdio: ['pipe', 'pipe', 'pipe']
      });

      let dataString = "";
      let errorString = "";

      // Set timeout for python process
      const timeout = setTimeout(() => {
        pythonProcess.kill();
        if (!res.headersSent) {
          res.status(504).json({ message: "Detection timed out" });
        }
      }, 5000);

      pythonProcess.stdout.on("data", (data) => {
        dataString += data.toString();
      });

      pythonProcess.stderr.on("data", (data) => {
        errorString += data.toString();
      });

      pythonProcess.on("error", (err) => {
        clearTimeout(timeout);
        console.error("Python spawn error:", err);
        if (!res.headersSent) {
          res.status(500).json({ message: `Failed to start detector (${pythonCommand}). Please ensure Python and OpenCV are installed.` });
        }
      });

      if (pythonProcess.stdin) {
        pythonProcess.stdin.on("error", (err) => {
          console.error("Python stdin error:", err);
        });
        
        pythonProcess.stdin.write(image + "\n");
        pythonProcess.stdin.end();
      }

      pythonProcess.on("close", async (code) => {
        clearTimeout(timeout);
        if (code !== 0) {
          console.error(`Python script error (code ${code}):`, errorString);
          if (!res.headersSent) {
            res.status(500).json({ message: "Detection failed", details: errorString });
          }
          return;
        }

        try {
          if (res.headersSent) return;
          const result = JSON.parse(dataString);
          
          if (result.error) {
            if (!res.headersSent) res.status(500).json({ message: result.error });
            return;
          }

          // Note: raw per-frame results are NOT auto-saved here anymore.
          // The frontend debounces distraction over a sustained window (avoids
          // logging brief mirror/shoulder checks) and logs confirmed state
          // transitions via POST /api/detections instead.

          if (!res.headersSent) res.json(result);
        } catch (e) {
          console.error("Failed to parse Python output:", dataString, e);
          if (!res.headersSent) res.status(500).json({ message: "Invalid response from detector" });
        }
      });

    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  return httpServer;
}
