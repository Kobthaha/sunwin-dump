console.log('Service Worker: Registered');

self.addEventListener('install', (event) => {
    self.skipWaiting();
    console.log('Service Worker: Installed');
});

self.addEventListener('activate', (event) => {
    event.waitUntil(clients.claim());
    console.log('Service Worker: Activated');
});

self.addEventListener('fetch', (event) => {
    if (event.request.mode === 'navigate') { // index.html only
        event.respondWith(new Promise(respondWith => {
            const url = new URL(event.request.url);
            console.log('Service Worker: fetching', url.href);
            const params = new URLSearchParams(url.search);
            const hasFailover = params.has('failover');
            const skipRedirect = params.has('skipRedirect');
            let defaultResponse = event.response;
            Promise.race([
                fetch(event.request),
                timeout(3000) // 3s
            ]).then(async response => {
                defaultResponse = response;
                if (response.ok && response.status === 200) {
                    const clonedRes = response.clone(); // because only 1 read
                    const text = await clonedRes.text();
                    const match = text.match(/<meta\s+name=["']sw-valid["']\s+content=["'](.*?)["']/);
                    const swValid = match ? match[1] : null;
                    console.log('Service Worker: sw-valid=', swValid);
                    if (swValid == 1 && !hasFailover) {
                        console.log('Service Worker: fetch success', url.href);
                        return respondWith(response);
                    }
                }
                console.log('Service Worker: domain error', url.href, response);
                throw new Error('Service Worker: domain error');
            }).catch(() => {
                console.log('Service Worker: fetch failed or timeout');
                failover(event, respondWith, skipRedirect, defaultResponse);
            });
        }));
    }else if(event.request.method === 'GET'){
        event.respondWith(fetchWithRetry(event.request));
    }
});

async function fetchWithRetry(request, count = 0, delayMs = 6000) {
  try {
    return await fetch(request);
  } catch (error) {
    if (count >= 50) {
      throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    //console.warn(`fecth fail: ${request.url}. try time ${count + 1}. try after ${delayMs/1000}s...`);
    return fetchWithRetry(request,count + 1, delayMs);
  }
}

function timeout(ms) {
    return new Promise((_, reject) => {
        setTimeout(() => {
            console.log(`Service Worker: Timeout ${ms}ms`);
            reject(new Error(`Timeout ${ms}ms`));
        }, ms);
    });
};

async function failover(event, respondWith, skipRedirect, defaultResponse) {
    if (navigator.onLine) {
        console.log('Service Worker: failover');
        const url_1 = 'https://raw.githubusercontent.com/code-ngay-code-dem/web_s_config/refs/heads/main/swebv363.json';
        const url_2 = 'https://bitbucket.org/web_config/web_s_config/raw/main/swebv363.json';
        const configField = 'web_domains';
        const configFieldSub = 'sun.win';
        const url = new URL(event.request.url);
        const old = url.origin + url.pathname;
        fetch(url_1).then(res => res.json()).then(config => {
            const domain = config[configField]?.[configFieldSub];
            if (domain && domain !== old) {
                respondWith(failoverHtml(domain));
                redirect(domain, old, skipRedirect);
            } else {
                console.log('Service Worker: backup domain same as current');
                respondWith(defaultResponse);
            }
        }).catch((error) => {
            console.log('Service Worker: failover fetch config failed, try backup url', error);
            fetch(url_2).then(res => res.json()).then(config => {
                const domain = config[configField]?.[configFieldSub];
                if (domain && domain !== old) {
                    respondWith(failoverHtml(domain));
                    redirect(domain, old, skipRedirect);
                } else {
                    console.log('Service Worker: backup domain same as current');
                    respondWith(defaultResponse);
                }
            }).catch(() => {
                console.log('Service Worker: failover fetch config failed');
                respondWith(defaultResponse);
            });
        });
    } else {
        console.log('Service Worker: offline');
        respondWith(defaultResponse);
    }
}

function failoverHtml(url) {
    const customHtml = `
      <!DOCTYPE html>
        <script>
            if ('serviceWorker' in navigator) {
                navigator.serviceWorker.addEventListener('message', event => {
                    if (event.data.type === 'REDIRECT_TO_BACKUP') {
                    window.location.href = event.data.url; // redirect to new domain
                    }
                });
            }
        </script>
      <html>
        <head><title>Custom Page</title></head>
        <body>
          <h1>Hãy vào domain mới! ${url}</h1>
        </body>
      </html>
    `;
    return new Response(customHtml, {
        headers: { 'Content-Type': 'text/html; charset=utf-8' }
    });
}

function redirect(url, old, skip) {
    console.log('Service Worker: redirect to', url, 'from', old);
    setTimeout(() => {
        console.log('Service Worker: postMessage to clients to redirect', skip);
        if (skip) return;
        self.clients.matchAll().then(clients => {
            clients.forEach(client => {
                client.postMessage({
                    type: 'REDIRECT_TO_BACKUP',
                    url
                });
            });
        });
    }, 10);
}