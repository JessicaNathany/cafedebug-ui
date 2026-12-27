import { createServer } from "node:http";
import { catalogDetail, catalogPage } from "./catalog-fixture.mjs";

const episodesPath = "/api/v1/public/episodes";

function sendJson(response, status, body) {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
}

createServer((request, response) => {
  const { pathname, searchParams } = new URL(request.url, "http://episode-api");
  if (request.method !== "GET") {
    response.writeHead(405, { allow: "GET" }).end();
    return;
  }
  if (pathname === episodesPath) {
    const page = catalogPage(searchParams);
    if (page.pageSize === 7) {
      // The homepage requests seven episodes. Exercise its duration-only featured card.
      page.items = page.items.map((episode) => episode.slug === "catalogo-teste-1"
        ? { ...episode, audioUrl: null }
        : episode);
    }
    sendJson(response, 200, page);
    return;
  }
  if (pathname === "/api/v1/public/banners/latest") {
    sendJson(response, 200, [{
      id: 1,
      name: "Destaque de teste",
      urlImage: "https://cafedebug-uploads.s3.us-east-2.amazonaws.com/test/banner.png"
    }]);
    return;
  }
  if (pathname === episodesPath + "/1") {
    response.writeHead(301, { location: episodesPath + "/catalogo-teste-1" }).end();
    return;
  }
  const episode = pathname.startsWith(episodesPath + "/")
    ? catalogDetail(pathname.slice(episodesPath.length + 1))
    : undefined;
  if (episode) {
    sendJson(response, 200, episode);
    return;
  }
  sendJson(response, 404, { title: "Not Found", status: 404 });
}).listen(8080, "0.0.0.0");
