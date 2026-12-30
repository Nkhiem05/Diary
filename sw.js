const CACHE_NAME = "task-threads-pwa-v1";

const APP_FILES = [
  "./",
  "./index.html",
  "./style.css",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
];

// Cài đặt và lưu bộ khung ứng dụng
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting()),
  );
});

// Xóa cache phiên bản cũ
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter((name) => name !== CACHE_NAME)
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

// Xử lý yêu cầu tải tài nguyên
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Không can thiệp vào POST, PUT, DELETE...
  if (request.method !== "GET") return;

  // Chỉ cache tài nguyên cùng website.
  // Không cache API Supabase hoặc CDN bên ngoài.
  if (url.origin !== self.location.origin) return;

  // Ưu tiên tải trang mới từ mạng.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();

            caches.open(CACHE_NAME).then((cache) => {
              cache.put("./index.html", copy);
            });
          }

          return response;
        })
        .catch(async () => {
          return (
            (await caches.match("./index.html")) ||
            new Response(
              "Bạn đang ngoại tuyến. Hãy kết nối Internet để sử dụng Task Threads.",
              {
                headers: {
                  "Content-Type": "text/plain; charset=utf-8",
                },
              },
            )
          );
        }),
    );

    return;
  }

  // Tài nguyên tĩnh: ưu tiên cache, thiếu thì tải từ mạng.
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      if (cachedResponse) return cachedResponse;

      return fetch(request);
    }),
  );
});
