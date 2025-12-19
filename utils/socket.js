import { WebSocketServer } from "ws";
import redis from "./redis.js";

const pub = redis.duplicate();
const sub = redis.duplicate();

export function initSocket(server) {
  const wss = new WebSocketServer({ server });

  // Redis → clients
  sub.subscribe("transcript-update");
  sub.on("message", (_, message) => {
    const data = JSON.parse(message);
    wss.clients.forEach((client) => {
      if (client.readyState === 1 && client.videoId === data.videoId) {
        client.send(JSON.stringify(data));
      }
    });
  });

  // Client → Redis
  wss.on("connection", (ws, req) => {
    const videoId = new URL(req.url, "http://localhost").searchParams.get(
      "videoId"
    );

    ws.videoId = videoId;

    ws.on("message", async (msg) => {
      const payload = JSON.parse(msg);

      // publish change
      await pub.publish(
        "transcript-update",
        JSON.stringify({
          videoId,
          text: payload.text,
          timestamp: payload.timestamp,
        })
      );
    });
  });
}