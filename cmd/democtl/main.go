// Command democtl captures read-only API fixtures from a running GenePath
// Runner instance and turns the real front-end into a static demo that can be
// published on GitHub Pages.
//
// Two modes matter:
//
//	capture  talks to a live server and stores verbatim API payloads
//	build    rewrites the shipped front-end so it can run without a backend
//
// The demo never invents analysis results: every number it shows comes from a
// payload captured from a real run, and the bundle says so in the UI.
package main

import (
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"
)

func main() {
	if len(os.Args) < 2 {
		usage()
		os.Exit(2)
	}

	var err error
	switch os.Args[1] {
	case "capture":
		err = runCapture(os.Args[2:])
	case "build":
		err = runBuild(os.Args[2:])
	case "serve":
		err = runServe(os.Args[2:])
	case "-h", "--help", "help":
		usage()
		return
	default:
		err = fmt.Errorf("unknown command %q", os.Args[1])
	}

	if err != nil {
		fmt.Fprintln(os.Stderr, "democtl:", err)
		os.Exit(1)
	}
}

func usage() {
	fmt.Fprint(os.Stderr, `democtl — static demo tooling for GenePath Runner

  democtl capture [-base URL] [-out DIR] [-limit N]
        Save /api/v1 payloads and run artifacts from a live server.

  democtl build [-static DIR] [-demo DIR] [-out DIR]
        Build the publishable static bundle (pages, fixtures, 404 router).

  democtl serve [-dir DIR] [-addr HOST:PORT]
        Serve a built bundle locally, emulating the GitHub Pages 404 fallback.
`)
}

// ---------------------------------------------------------------- capture ---

func runCapture(args []string) error {
	fs := flag.NewFlagSet("capture", flag.ExitOnError)
	base := fs.String("base", "http://127.0.0.1:8092", "running server base URL")
	out := fs.String("out", filepath.Join("web", "demo", "fixtures"), "fixture directory")
	limit := fs.Int("limit", 50, "how many runs to capture")
	if err := fs.Parse(args); err != nil {
		return err
	}

	c := &capturer{
		base: strings.TrimRight(*base, "/"),
		out:  *out,
		http: &http.Client{Timeout: 30 * time.Second},
	}
	return c.run(*limit)
}

type capturer struct {
	base string
	out  string
	http *http.Client
}

type runRow struct {
	ID          string `json:"id"`
	Status      string `json:"status"`
	InputHash   string `json:"inputHash"`
	IsDemo      bool   `json:"isDemo"`
	ResultCount int    `json:"resultCount"`
	CreatedAt   string `json:"createdAt"`
}

func (c *capturer) run(limit int) error {
	for _, dir := range []string{c.out, filepath.Join(c.out, "runs"), filepath.Join(c.out, "artifacts")} {
		if err := os.MkdirAll(dir, 0o755); err != nil {
			return err
		}
	}

	meta, err := c.fetch("/api/v1/meta")
	if err != nil {
		return err
	}
	if err := writeFile(filepath.Join(c.out, "meta.json"), meta); err != nil {
		return err
	}

	dashboard, err := c.fetch("/api/v1/dashboard")
	if err != nil {
		return err
	}

	listPath := fmt.Sprintf("/api/v1/runs?limit=%d", limit)
	list, err := c.fetch(listPath)
	if err != nil {
		return err
	}
	if err := writeFile(filepath.Join(c.out, "runs.json"), list); err != nil {
		return err
	}

	var page struct {
		Items []runRow `json:"items"`
	}
	if err := json.Unmarshal(list, &page); err != nil {
		return fmt.Errorf("decode runs.json: %w", err)
	}

	// The live dashboard buckets the 14 days up to *today*. A snapshot is read
	// days later, when that window is empty, so re-anchor it on the newest
	// captured run using the same counting rule.
	retimed, err := retimeActivity(dashboard, page.Items)
	if err != nil {
		return err
	}
	if err := writeFile(filepath.Join(c.out, "dashboard.json"), retimed); err != nil {
		return err
	}

	index := map[string]any{
		"capturedAt": time.Now().Format(time.RFC3339),
		"source":     c.base,
		"runs":       len(page.Items),
	}
	if app := decodeString(meta, "appVersion"); app != "" {
		index["appVersion"] = app
	}

	artifacts := 0
	for _, row := range page.Items {
		if err := c.captureRun(row, &artifacts); err != nil {
			return err
		}
	}
	index["artifacts"] = artifacts

	body, err := json.MarshalIndent(index, "", "  ")
	if err != nil {
		return err
	}
	if err := writeFile(filepath.Join(c.out, "index.json"), append(body, '\n')); err != nil {
		return err
	}

	fmt.Printf("captured %d runs, %d artifact files → %s\n", len(page.Items), artifacts, c.out)
	return nil
}

// retimeActivity rebuilds dashboard.activity as a 14-day window ending on the
// newest captured run. Only the window moves: the per-day counts are derived
// from the same createdAt values the live dashboard uses.
func retimeActivity(dashboard []byte, runs []runRow) ([]byte, error) {
	var payload map[string]json.RawMessage
	if err := json.Unmarshal(dashboard, &payload); err != nil {
		return dashboard, fmt.Errorf("decode dashboard: %w", err)
	}

	var recent []struct {
		CreatedAt string `json:"createdAt"`
	}
	if raw, ok := payload["recentRuns"]; ok {
		if err := json.Unmarshal(raw, &recent); err != nil {
			return dashboard, fmt.Errorf("decode recentRuns: %w", err)
		}
	}

	// Count from the full run list when it is available: the dashboard only
	// returns the six most recent runs, which would under-count busy days.
	stamps := make([]string, 0, len(runs)+len(recent))
	for _, run := range runs {
		stamps = append(stamps, run.CreatedAt)
	}
	if len(stamps) == 0 {
		for _, run := range recent {
			stamps = append(stamps, run.CreatedAt)
		}
	}

	dates := make([]time.Time, 0, len(stamps))
	for _, stamp := range stamps {
		parsed, err := time.Parse(time.RFC3339Nano, stamp)
		if err != nil {
			continue
		}
		dates = append(dates, parsed)
	}
	if len(dates) == 0 {
		return dashboard, nil
	}

	newest := dates[0]
	for _, stamp := range dates[1:] {
		if stamp.After(newest) {
			newest = stamp
		}
	}

	const window = 14
	start := newest.AddDate(0, 0, -(window - 1))
	counts := make(map[string]int, window)
	for _, stamp := range dates {
		if stamp.Before(start) {
			continue
		}
		counts[stamp.Format("2006-01-02")]++
	}

	buckets := make([]map[string]any, 0, window)
	for i := 0; i < window; i++ {
		day := start.AddDate(0, 0, i).Format("2006-01-02")
		buckets = append(buckets, map[string]any{"day": day, "count": counts[day]})
	}

	encoded, err := json.Marshal(buckets)
	if err != nil {
		return dashboard, err
	}
	payload["activity"] = encoded

	out, err := json.Marshal(payload)
	if err != nil {
		return dashboard, err
	}
	return out, nil
}

func (c *capturer) captureRun(row runRow, artifacts *int) error {
	detail, err := c.fetch("/api/v1/runs/" + row.ID)
	if err != nil {
		return err
	}
	if err := writeFile(filepath.Join(c.out, "runs", row.ID+".json"), detail); err != nil {
		return err
	}

	results, err := c.fetch("/api/v1/runs/" + row.ID + "/results")
	if err != nil {
		return err
	}
	if err := writeFile(filepath.Join(c.out, "runs", row.ID+"-results.json"), results); err != nil {
		return err
	}

	list, err := c.fetch("/api/v1/runs/" + row.ID + "/artifacts")
	if err != nil {
		return err
	}
	if err := writeFile(filepath.Join(c.out, "runs", row.ID+"-artifacts.json"), list); err != nil {
		return err
	}

	var payload struct {
		Items []struct {
			Kind string `json:"kind"`
		} `json:"items"`
	}
	if err := json.Unmarshal(list, &payload); err != nil {
		return fmt.Errorf("decode artifacts of %s: %w", row.ID, err)
	}
	if len(payload.Items) == 0 {
		return nil
	}

	dir := filepath.Join(c.out, "artifacts", row.ID)
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return err
	}
	for _, item := range payload.Items {
		name, ok := artifactFile[item.Kind]
		if !ok {
			return fmt.Errorf("unknown artifact kind %q on %s", item.Kind, row.ID)
		}
		body, err := c.fetch("/api/v1/runs/" + row.ID + "/artifacts/" + item.Kind)
		if err != nil {
			return err
		}
		if err := writeFile(filepath.Join(dir, name), body); err != nil {
			return err
		}
		*artifacts++
	}
	return nil
}

func (c *capturer) fetch(path string) ([]byte, error) {
	req, err := http.NewRequest(http.MethodGet, c.base+path, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Accept", "application/json")

	res, err := c.http.Do(req)
	if err != nil {
		return nil, fmt.Errorf("GET %s: %w", path, err)
	}
	defer res.Body.Close()

	body, err := io.ReadAll(res.Body)
	if err != nil {
		return nil, fmt.Errorf("read %s: %w", path, err)
	}
	if res.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("GET %s: HTTP %d %s", path, res.StatusCode, truncate(string(body), 160))
	}
	return body, nil
}

// artifactFile maps the API kind to the file name the demo publishes.
var artifactFile = map[string]string{
	"manifest":      "manifest.json",
	"report_html":   "report.html",
	"report_md":     "report.md",
	"request_json":  "request.json",
	"response_json": "response.json",
}

// ------------------------------------------------------------------ build ---

func runBuild(args []string) error {
	fs := flag.NewFlagSet("build", flag.ExitOnError)
	static := fs.String("static", filepath.Join("web", "static"), "front-end source directory")
	demo := fs.String("demo", filepath.Join("web", "demo"), "demo overlay directory")
	out := fs.String("out", "dist", "output directory")
	if err := fs.Parse(args); err != nil {
		return err
	}
	return build(*static, *demo, *out)
}

func build(static, demo, out string) error {
	if err := os.RemoveAll(out); err != nil {
		return err
	}
	if err := os.MkdirAll(out, 0o755); err != nil {
		return err
	}

	pages := 0
	err := filepath.Walk(static, func(path string, info os.FileInfo, err error) error {
		if err != nil {
			return err
		}
		rel, err := filepath.Rel(static, path)
		if err != nil {
			return err
		}
		target := filepath.Join(out, rel)
		if info.IsDir() {
			return os.MkdirAll(target, 0o755)
		}

		body, err := os.ReadFile(path)
		if err != nil {
			return err
		}
		switch {
		case strings.HasSuffix(rel, ".html"):
			pages++
			if standalonePages[filepath.Base(rel)] {
				// Showcase pages have no app shell: no API client, no fixtures.
				body = []byte(rewriteStandaloneHTML(string(body)))
			} else {
				rewritten, err := rewriteHTML(string(body))
				if err != nil {
					return fmt.Errorf("%s: %w", rel, err)
				}
				body = []byte(injectDemo(rewritten))
			}
		case strings.HasSuffix(rel, ".js"):
			rewritten, err := rewriteJS(rel, string(body))
			if err != nil {
				return fmt.Errorf("%s: %w", rel, err)
			}
			body = []byte(rewritten)
		}
		return os.WriteFile(target, body, 0o644)
	})
	if err != nil {
		return err
	}
	if pages == 0 {
		return errors.New("no HTML pages found; wrong -static directory?")
	}

	for _, item := range []struct{ from, to string }{
		{filepath.Join(demo, "demo.js"), filepath.Join(out, "assets", "js", "demo.js")},
		{filepath.Join(demo, "demo.css"), filepath.Join(out, "assets", "css", "demo.css")},
		{filepath.Join(demo, "404.html"), filepath.Join(out, "404.html")},
	} {
		body, err := os.ReadFile(item.from)
		if err != nil {
			return err
		}
		if err := os.MkdirAll(filepath.Dir(item.to), 0o755); err != nil {
			return err
		}
		if err := os.WriteFile(item.to, body, 0o644); err != nil {
			return err
		}
	}

	fixtures := filepath.Join(demo, "fixtures")
	if err := copyTree(fixtures, filepath.Join(out, "fixtures")); err != nil {
		return fmt.Errorf("copy fixtures: %w", err)
	}

	fmt.Printf("built %s: %d pages + fixtures\n", out, pages)
	return nil
}

// standalonePages are showcase pages without an app shell: they load no API
// client, no fixtures and no demo shim, so they skip injectDemo/rewriteHTML's
// api.js requirement. They still need their root-absolute URLs made relative.
var standalonePages = map[string]bool{
	"landing.html": true,
}

// rewriteStandaloneHTML makes a showcase page work from a repository sub-path
// such as https://user.github.io/GenePath-Runner/. Unlike rewriteHTML it does
// not demand an api.js script tag and does not inject the demo shim.
func rewriteStandaloneHTML(in string) string {
	out := strings.ReplaceAll(in, `src="/assets/`, `src="assets/`)
	out = strings.ReplaceAll(out, `href="/assets/`, `href="assets/`)
	out = strings.ReplaceAll(out, `data-shot="/assets/`, `data-shot="assets/`)
	out = strings.ReplaceAll(out, `href="/"`, `href="index.html"`)
	out = strings.ReplaceAll(out, `href="/README.md"`, `href="https://github.com/ytxz999/GenePath-Runner#readme"`)
	return out
}

// htmlRewrites make the pages work from a repository sub-path such as
// https://user.github.io/GenePath-Runner/. Root-absolute URLs cannot work
// there, so they become relative ones.
var htmlRewrites = []struct{ from, to string }{
	{`href="/assets/`, `href="assets/`},
	{`src="/assets/`, `src="assets/`},
	{`href="/new"`, `href="new.html"`},
	{`href="/history"`, `href="history.html"`},
	{`href="/landing"`, `href="landing.html"`},
	{`href="/"`, `href="index.html"`},
}

func rewriteHTML(in string) (string, error) {
	out := in
	for _, rule := range htmlRewrites {
		out = strings.ReplaceAll(out, rule.from, rule.to)
	}
	if !strings.Contains(out, `src="assets/js/api.js"`) {
		return "", errors.New(`expected an api.js script tag after rewriting`)
	}
	return out, nil
}

// jsRewrites replace server routes with static page routes. Each rule carries
// the minimum number of hits it must produce, so a refactor that renames a
// route makes the demo build fail loudly instead of silently shipping a
// half-broken bundle.
var jsRewrites = map[string][]struct {
	from string
	to   string
	min  int
}{
	"dashboard.js": {
		{`href="/new"`, `href="new.html"`, 1},
		{`window.location.href = "/runs/" + encodeURIComponent(`, `window.location.href = "results.html?id=" + encodeURIComponent(`, 1},
	},
	"history.js": {
		{`href="/new"`, `href="new.html"`, 1},
		{`data-href="/runs/' +`, `data-href="results.html?id=' +`, 1},
		{`href="/runs/' +`, `href="results.html?id=' +`, 1},
		{`window.history.replaceState(null, "", "/history" +`, `window.history.replaceState(null, "", "history.html" +`, 1},
	},
	"new.js": {
		{`window.location.href = "/runs/" + encodeURIComponent(`, `window.location.href = "results.html?id=" + encodeURIComponent(`, 1},
	},
	"results.js": {
		{"const runId = decodeURIComponent(\n    window.location.pathname.replace(/^\\/runs\\//, \"\").replace(/\\/$/, \"\")\n  );", "const runId = (new URLSearchParams(window.location.search).get(\"id\") || \"\").trim();", 1},
		{`href="/new"`, `href="new.html"`, 1},
		{`href="/history"`, `href="history.html"`, 1},
		{`window.location.href = "/runs/" + encodeURIComponent(`, `window.location.href = "results.html?id=" + encodeURIComponent(`, 1},
	},
}

func rewriteJS(name string, in string) (string, error) {
	rules, ok := jsRewrites[filepath.Base(name)]
	if !ok {
		return in, nil
	}
	out := in
	for _, rule := range rules {
		got := strings.Count(out, rule.from)
		if got < rule.min {
			return "", fmt.Errorf("expected at least %d %q, found %d", rule.min, short(rule.from), got)
		}
		out = strings.ReplaceAll(out, rule.from, rule.to)
	}
	return out, nil
}

// injectDemo adds the demo stylesheet and the fixture shim. demo.js has to run
// after api.js (it replaces the transport) but before the page script.
func injectDemo(in string) string {
	in = strings.Replace(in, "</head>", "    <link rel=\"stylesheet\" href=\"assets/css/demo.css\" />\n  </head>", 1)
	api := `<script src="assets/js/api.js" defer></script>`
	in = strings.Replace(in, api, api+"\n    <script src=\"assets/js/demo.js\" defer></script>", 1)
	return in
}

// ------------------------------------------------------------------ serve ---

func runServe(args []string) error {
	fs := flag.NewFlagSet("serve", flag.ExitOnError)
	dir := fs.String("dir", "dist", "built bundle directory")
	addr := fs.String("addr", "127.0.0.1:8099", "listen address")
	if err := fs.Parse(args); err != nil {
		return err
	}

	root, err := filepath.Abs(*dir)
	if err != nil {
		return err
	}
	if _, err := os.Stat(filepath.Join(root, "index.html")); err != nil {
		return fmt.Errorf("%s does not look like a built bundle: %w", root, err)
	}

	handler := http.FileServer(http.Dir(root))
	srv := &http.Server{
		Addr: *addr,
		Handler: http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			// Preview must never serve a stale page after a rebuild.
			w.Header().Set("Cache-Control", "no-store, must-revalidate")
			w.Header().Set("Pragma", "no-cache")
			w.Header().Set("Expires", "0")
			// GitHub Pages answers unknown paths with 404.html; reproducing it
			// locally is what makes the /runs/<id> redirect testable.
			if _, err := os.Stat(filepath.Join(root, filepath.FromSlash(strings.TrimPrefix(r.URL.Path, "/")))); err != nil {
				w.Header().Set("Content-Type", "text/html; charset=utf-8")
				w.WriteHeader(http.StatusNotFound)
				body, readErr := os.ReadFile(filepath.Join(root, "404.html"))
				if readErr == nil {
					_, _ = w.Write(body)
				}
				return
			}
			handler.ServeHTTP(w, r)
		}),
		ReadHeaderTimeout: 5 * time.Second,
	}

	fmt.Printf("serving %s on http://%s\n", root, *addr)
	return srv.ListenAndServe()
}

// ----------------------------------------------------------------- helpers ---

func writeFile(path string, body []byte) error {
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		return err
	}
	return os.WriteFile(path, body, 0o644)
}

func copyTree(from, to string) error {
	return filepath.Walk(from, func(path string, info os.FileInfo, err error) error {
		if err != nil {
			return err
		}
		rel, err := filepath.Rel(from, path)
		if err != nil {
			return err
		}
		target := filepath.Join(to, rel)
		if info.IsDir() {
			return os.MkdirAll(target, 0o755)
		}
		body, err := os.ReadFile(path)
		if err != nil {
			return err
		}
		return writeFile(target, body)
	})
}

func decodeString(body []byte, key string) string {
	var payload map[string]any
	if err := json.Unmarshal(body, &payload); err != nil {
		return ""
	}
	value, _ := payload[key].(string)
	return value
}

func truncate(s string, n int) string {
	if len(s) <= n {
		return s
	}
	return s[:n] + "…"
}

func short(s string) string {
	s = strings.ReplaceAll(s, "\n", `\n`)
	if len(s) <= 70 {
		return s
	}
	return s[:70] + "…"
}
