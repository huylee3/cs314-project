// ==============================================================================
// Date:     12/04/2026
// Course:   CS314
// Program:  ChocAn Simulator
// File:     tests/route-request.js
//
// Purpose:  Exercise Express routers with test requests and capture responses without a server.
// ==============================================================================

// Exercise Express routing without opening a port or rendering an EJS page.
export function request(router, method, url, options = {}) {
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(url, "http://localhost");
    const req = {
      method,
      url: parsedUrl.pathname + parsedUrl.search,
      originalUrl: url,
      path: parsedUrl.pathname,
      query: Object.fromEntries(parsedUrl.searchParams),
      headers: {},
      body: options.body || {},
      session: options.session || {}
    };
    const result = { status: 200, headers: {}, session: req.session };
    const res = {
      locals: {},
      status(code) { result.status = code; return this; },
      set(name, value) { result.headers[name.toLowerCase()] = value; return this; },
      setHeader(name, value) { return this.set(name, value); },
      type(value) { return this.set("Content-Type", value); },
      attachment(filename) { result.filename = filename; return this; },
      render(view, data) {
        resolve({ ...result, view, data: { ...this.locals, ...data } });
      },
      send(body) { resolve({ ...result, body }); },
      sendStatus(code) { this.status(code).send(""); },
      redirect(location) { resolve({ ...result, status: 302, location }); }
    };

    router.handle(req, res, error => {
      if (error) reject(error);
      else resolve({ ...result, status: 404 });
    });
  });
}
