import { parsePushRequest, validateRoomTicket } from "@pibot/link/room";
import { readBody } from "../push/body.ts";
import { sendExpo } from "../push/expo.ts";
import { relayRole } from "../room/attachment.ts";
import { countConnection, readStats } from "../stats/stats.ts";
import { bounded } from "./deadline.ts";
import { connectionAllowed, pushAllowed, pushSenderAllowed } from "./limits.ts";
import type { RelayEnv } from "./types.ts";
export function createRelay(expoTransport: typeof fetch = fetch) {
  return {
    async fetch(request: Request, env: RelayEnv, ctx?: ExecutionContext): Promise<Response> {
      const url = new URL(request.url);
      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(10_000)]);
      const started = Date.now();
      let outcome = 0;
      try {
        if (url.pathname === "/push" && request.method === "POST") {
          if (!env.EXPO_ACCESS_TOKEN) {
            outcome = 503;
            return new Response(null, { status: 503 });
          }
          if (!(await bounded(pushSenderAllowed(request, env), signal))) {
            outcome = 429;
            return new Response(null, { status: 429 });
          }

          let push: ReturnType<typeof parsePushRequest>;
          try {
            push = parsePushRequest(await readBody(request, signal));
          } catch {
            outcome = 400;
            return new Response(null, { status: 400 });
          }
          if (!(await bounded(pushAllowed(push.room.roomId, push.expoToken, env), signal))) {
            outcome = 429;
            return new Response(null, { status: 429 });
          }
          const sent = await sendExpo(push, env.EXPO_ACCESS_TOKEN, signal, expoTransport);
          // 410 tells the desktop to forget this token (DeviceNotRegistered); no body either way.
          outcome = sent === "ok" ? 202 : sent === "unregistered" ? 410 : 502;
          return new Response(null, { status: outcome });
        }
        if (url.pathname === "/_stats") return await readStats(request, env);
        const room = /^\/room\/([\w-]{43})$/.exec(url.pathname);
        if (!room || request.method !== "GET") {
          outcome = 404;
          return new Response(null, { status: 404 });
        }
        if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
          outcome = 426;
          return new Response(null, { status: 426 });
        }
        const role = relayRole(url);
        if (!role) {
          outcome = 400;
          return new Response(null, { status: 400 });
        }
        try {
          validateRoomTicket({
            roomId: room[1],
            credential: url.searchParams.get("credential"),
            period: Number(url.searchParams.get("period")),
          });
        } catch {
          outcome = 403;
          return new Response(null, { status: 403 });
        }
        if (!(await bounded(connectionAllowed(request, env), signal))) {
          outcome = 429;
          return new Response(null, { status: 429 });
        }
        const accepted = await bounded(
          env.ROOMS.get(env.ROOMS.idFromName(`room:${room[1]}`)).fetch(request),
          signal,
        );
        outcome = accepted.status;
        if (accepted.status === 101) countConnection(env, ctx, role.role, role.kind ?? "phone");
        return accepted;
      } catch (error) {
        // Workers Logs is on (maintainers 2026-11-17); without this a 503 shows no cause.
        console.error(
          "relay_unavailable",
          error instanceof Error ? `${error.name}: ${error.message}` : String(error),
        );
        outcome = 503;
        return new Response(null, { status: 503 });
      } finally {
        // 自建中继没有 Workers Logs，这一行就是唯一的排障依据：状态码、角色、耗时。
        // 不记房间号、凭证、IP 或消息内容。
        if (!url.pathname.startsWith("/_stats"))
          console.log(
            "relay",
            url.pathname.startsWith("/room/") ? "room" : url.pathname,
            outcome,
            Date.now() - started,
            "ms",
          );
      }
    },
  };
}
