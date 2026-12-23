/*jshint esnext: true, browser: true, devel: true, worker: true*/
/*globals caches*/
var self = this;
var CACHENAME = "codes-ianmccall-v10";
var precache = [
    '/',
    '/assets/images/banner_2026.webp',
    '/assets/images/logo_2026_color_nobg_x128.webp',
    '/assets/images/logo_2026_color_x512.png',
    '/assets/images/logo_2026_color_x192.png',
    '/css/main-1024.css',
    '/css/main-1440.css',
    '/css/main-4k.css',
    '/css/syntax.css',
    '/css/octicons/octicons.css',
    '/css/octicons/octicons.woff',
    '/css/repo_list.css',
    '/js/swinit.js',
    '/js/deferstyles.js',
    '/js/imc-tag.js',
];

self.addEventListener('install', function(event) {
    console.log(CACHENAME);
    event.waitUntil(
        caches.open(CACHENAME).then(function(cache) {
            return cache.addAll(precache);
        }).then(function() {
            return self.skipWaiting();
        })
    );
});

self.addEventListener('activate', function(event) {
    event.waitUntil(
        caches.keys().then(function(cachenames) {
            return Promise.all(
                cachenames.map(function(cachename) {
                    if(cachename != CACHENAME) {
                        return caches.delete(cachename);
                    }
                })
            );
        }).then(function() {
            return self.clients.claim();
        })
    );
});

// Only cache successful responses from our own site.
function isCacheable(response) {
    return !!response && response.ok && response.type === 'basic';
}

function putInCache(request, response) {
    if(!isCacheable(response)) {
        return;
    }
    var respClone = response.clone();
    caches.open(CACHENAME).then(function(cache) {
        cache.put(request, respClone);
    });
}

// Return the cached copy at once, and update it in the background.
function staleWhileRevalidate(event) {
    return caches.open(CACHENAME).then(function(cache) {
        return cache.match(event.request).then(function(cached) {
            var networkFetch = fetch(event.request).then(function(response) {
                putInCache(event.request, response);
                return response;
            }).catch(function() {
                return cached;
            });
            return cached || networkFetch;
        });
    });
}

// Try the network first. Fall back to the cache when offline.
function networkFirst(event) {
    return fetch(event.request).then(function(response) {
        putInCache(event.request, response);
        return response;
    }).catch(function() {
        return caches.match(event.request);
    });
}

self.addEventListener('fetch', function(event) {
    if(event.request.method !== 'GET') {
        return;
    }
    var url = new URL(event.request.url);
    if(url.origin !== location.origin) {
        return;
    }
    // Static files: cache first, then update.
    if(url.pathname.match(/^\/(css|js|assets)\//)) {
        event.respondWith(staleWhileRevalidate(event));
        return;
    }
    // Pages and everything else: network first.
    event.respondWith(networkFirst(event));
});
