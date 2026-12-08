const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = Number(process.env.PORT || 4000);
const STORE_PATH = path.join(__dirname, "data.json");

function readStore() {
  try {
    return JSON.parse(fs.readFileSync(STORE_PATH, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return { records: {} };
    throw error;
  }
}

function writeStore(store) {
  const tempPath = STORE_PATH + ".tmp";
  fs.writeFileSync(tempPath, JSON.stringify(store, null, 2));
  fs.renameSync(tempPath, STORE_PATH);
}

function send(response, status, value) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  response.end(JSON.stringify(value));
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let body = "";
    request.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) {
        reject(new Error("La requête dépasse la taille autorisée."));
        request.destroy();
      }
    });
    request.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error("Le corps JSON est invalide."));
      }
    });
    request.on("error", reject);
  });
}

function validatePayload(payload) {
  const categories = ["Santé", "Eau", "Éducation", "Autre"];
  return (
    payload &&
    typeof payload.title === "string" &&
    payload.title.trim().length > 0 &&
    typeof payload.locality === "string" &&
    payload.locality.trim().length > 0 &&
    categories.includes(payload.category) &&
    typeof payload.notes === "string"
  );
}

function publicRecord(record) {
  return {
    id: record.id,
    title: record.title,
    locality: record.locality,
    category: record.category,
    notes: record.notes,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    revision: record.revision,
  };
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, "http://localhost");
  const route = url.pathname;

  if (request.method === "OPTIONS") {
    response.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    });
    response.end();
    return;
  }

  if (request.method === "GET" && route === "/api/health") {
    send(response, 200, { ok: true, serverTime: new Date().toISOString() });
    return;
  }

  if (request.method === "GET" && route === "/api/records") {
    const store = readStore();
    send(response, 200, {
      records: Object.values(store.records).map(publicRecord),
    });
    return;
  }

  if (request.method === "POST" && route === "/api/sync/push") {
    try {
      const body = await readBody(request);
      if (!Array.isArray(body.records)) {
        send(response, 400, { message: "La liste de fiches est manquante." });
        return;
      }
      const store = readStore();
      const accepted = [];
      const conflicts = [];
      for (const incoming of body.records) {
        if (!incoming.id || !validatePayload(incoming.payload)) {
          send(response, 400, { message: "Une fiche contient des champs invalides." });
          return;
        }
        const current = store.records[incoming.id];
        if (current && current.revision !== Number(incoming.baseRevision)) {
          conflicts.push({
            id: incoming.id,
            local: incoming.payload,
            remote: publicRecord(current),
          });
          continue;
        }
        const now = new Date().toISOString();
        const record = {
          id: incoming.id,
          ...incoming.payload,
          createdAt: current ? current.createdAt : incoming.createdAt || now,
          updatedAt: now,
          revision: current ? current.revision + 1 : 1,
        };
        store.records[record.id] = record;
        accepted.push(publicRecord(record));
      }
      if (accepted.length) writeStore(store);
      send(response, 200, { accepted, conflicts });
    } catch (error) {
      send(response, 400, { message: error.message || "La synchronisation a échoué." });
    }
    return;
  }

  const resolveMatch = route.match(/^\/api\/records\/([^/]+)\/resolve$/);
  if (request.method === "POST" && resolveMatch) {
    try {
      const id = decodeURIComponent(resolveMatch[1]);
      const body = await readBody(request);
      const store = readStore();
      const current = store.records[id];
      if (!current) {
        send(response, 404, { message: "Cette fiche n’existe plus sur le serveur." });
        return;
      }
      if (current.revision !== Number(body.expectedRevision)) {
        send(response, 409, {
          message: "La version distante a encore changé. Recharge le conflit.",
          record: publicRecord(current),
        });
        return;
      }
      if (body.strategy === "local") {
        if (!validatePayload(body.payload)) {
          send(response, 400, { message: "La version locale contient des champs invalides." });
          return;
        }
        Object.assign(current, body.payload, {
          updatedAt: new Date().toISOString(),
          revision: current.revision + 1,
        });
        writeStore(store);
      } else if (body.strategy !== "remote") {
        send(response, 400, { message: "La stratégie de résolution est invalide." });
        return;
      }
      send(response, 200, { record: publicRecord(current) });
    } catch (error) {
      send(response, 400, { message: error.message || "La résolution a échoué." });
    }
    return;
  }

  if (request.method === "POST" && route === "/api/demo/conflict") {
    try {
      const body = await readBody(request);
      const store = readStore();
      const current = store.records[body.id];
      if (!current) {
        send(response, 404, { message: "Synchronise d’abord les fiches de démonstration." });
        return;
      }
      if (!validatePayload(body.payload)) {
        send(response, 400, { message: "La version distante contient des champs invalides." });
        return;
      }
      Object.assign(current, body.payload, {
        updatedAt: new Date().toISOString(),
        revision: current.revision + 1,
      });
      writeStore(store);
      send(response, 200, { record: publicRecord(current) });
    } catch (error) {
      send(response, 400, { message: error.message || "La démonstration a échoué." });
    }
    return;
  }

  send(response, 404, { message: "Route introuvable." });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log("API Mivo Terrain démarrée sur le port " + PORT);
});
