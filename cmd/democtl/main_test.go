package main

import (
	"strings"
	"testing"
)

func TestRewriteHTMLMakesURLsRelative(t *testing.T) {
	in := `<link rel="stylesheet" href="/assets/css/app.css" />
<a class="nav__item" href="/new">新建分析</a>
<a class="nav__item" href="/history">运行历史</a>
<a class="nav__item" href="/">工作台</a>
<script src="/assets/js/api.js" defer></script>`

	out, err := rewriteHTML(in)
	if err != nil {
		t.Fatalf("rewriteHTML: %v", err)
	}
	for _, want := range []string{
		`href="assets/css/app.css"`,
		`href="new.html"`,
		`href="history.html"`,
		`href="index.html"`,
		`src="assets/js/api.js"`,
	} {
		if !strings.Contains(out, want) {
			t.Errorf("output missing %q\n%s", want, out)
		}
	}
	if strings.Contains(out, `href="/`) {
		t.Errorf("root-absolute link survived:\n%s", out)
	}
}

func TestRewriteHTMLRejectsPageWithoutAPI(t *testing.T) {
	if _, err := rewriteHTML("<html><body>hi</body></html>"); err == nil {
		t.Fatal("expected an error for a page without api.js")
	}
}

func TestRewriteStandaloneHTMLMakesURLsRelative(t *testing.T) {
	in := `<link rel="stylesheet" href="/assets/css/landing.css" />
<img src="/assets/screens/p4-new.png" />
<button data-shot="/assets/screens/p4-results.png"></button>
<a class="btn" href="/">进入工作台</a>
<a href="/README.md">项目说明</a>`

	out := rewriteStandaloneHTML(in)
	for _, want := range []string{
		`href="assets/css/landing.css"`,
		`src="assets/screens/p4-new.png"`,
		`data-shot="assets/screens/p4-results.png"`,
		`href="index.html"`,
		`href="https://github.com/ytxz999/GenePath-Runner#readme"`,
	} {
		if !strings.Contains(out, want) {
			t.Errorf("output missing %q\n%s", want, out)
		}
	}
	if strings.Contains(out, `href="/`) || strings.Contains(out, `src="/`) {
		t.Errorf("root-absolute URL survived:\n%s", out)
	}
}

func TestRewriteJSReplacesRunRoutes(t *testing.T) {
	in := `window.location.href = "/runs/" + encodeURIComponent(run.id);
window.history.replaceState(null, "", "/history" + (qs ? "?" + qs : ""));
'<tr data-href="/runs/' + id + '">'`

	out, err := rewriteJS("a.js", in)
	if err != nil {
		t.Fatalf("rewriteJS on unknown file should not fail: %v", err)
	}
	if out != in {
		t.Fatalf("files without rules must pass through unchanged")
	}

	history := `href="/new";
data-href="/runs/' + id + '";
href="/runs/' + id + '";
window.history.replaceState(null, "", "/history" + (qs ? "?" + qs : ""));`
	got, err := rewriteJS("history.js", history)
	if err != nil {
		t.Fatalf("rewriteJS: %v", err)
	}
	if !strings.Contains(got, `data-href="results.html?id=' + id`) {
		t.Errorf("row link not rewritten:\n%s", got)
	}
	if !strings.Contains(got, `"history.html" + (qs`) {
		t.Errorf("history route not rewritten:\n%s", got)
	}
}

func TestRewriteJSFailsWhenRouteVanishes(t *testing.T) {
	if _, err := rewriteJS("dashboard.js", "no routes here"); err == nil {
		t.Fatal("expected an error when an expected route is missing")
	}
}

func TestRewriteJSReadsRunIDFromQuery(t *testing.T) {
	in := `const runId = decodeURIComponent(
    window.location.pathname.replace(/^\/runs\//, "").replace(/\/$/, "")
  );`
	out, err := rewriteJS("results.js", in+`
href="/new";
href="/history";
window.location.href = "/runs/" + encodeURIComponent(x);`)
	if err != nil {
		t.Fatalf("rewriteJS: %v", err)
	}
	if !strings.Contains(out, `new URLSearchParams(window.location.search).get("id")`) {
		t.Errorf("run id should come from the query string:\n%s", out)
	}
	if strings.Contains(out, `location.pathname`) {
		t.Errorf("pathname parsing survived:\n%s", out)
	}
}

func TestInjectDemoOrdersScripts(t *testing.T) {
	in := `<head>
    <script src="assets/js/api.js" defer></script>
    <script src="assets/js/dashboard.js" defer></script>
  </head>`
	out := injectDemo(in)
	api := strings.Index(out, "assets/js/api.js")
	demo := strings.Index(out, "assets/js/demo.js")
	page := strings.Index(out, "assets/js/dashboard.js")
	if api < 0 || demo < 0 {
		t.Fatalf("demo script missing:\n%s", out)
	}
	if !(api < demo && demo < page) {
		t.Fatalf("expected api → demo → page order, got %d/%d/%d", api, demo, page)
	}
	if !strings.Contains(out, `assets/css/demo.css`) {
		t.Errorf("demo stylesheet missing:\n%s", out)
	}
}
