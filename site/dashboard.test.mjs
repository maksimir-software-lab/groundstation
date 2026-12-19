import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";

test("dashboard views aggregate without exposing identities and count installs across versions once", () => {
  const database = new DatabaseSync(":memory:");

  for (const migration of ["0001_usage", "0002_dashboard", "0003_groundstation_dashboard"]) {
    database.exec(readFileSync(new URL(`./migrations/${migration}.sql`, import.meta.url), "utf8"));
  }

  const dashboard = database.prepare("SELECT * FROM groundstation_dashboard");
  assert.deepEqual(dashboard.all().map((row) => row.daily_trend_30d), Array(6).fill("·"));
  const overview = database.prepare("SELECT * FROM dashboard_overview");
  assert.deepEqual(overview.all().map((row) => row.download_requests), [0, 0, 0, 0]);
  database.exec(`INSERT INTO usage_counts VALUES
    (date('now'), 'visit', 'browser', 'search', 'HR', '', 3),
    (date('now'), 'download', 'browser', 'site', 'HR', '1.0.0', 2),
    (date('now'), 'download', 'browser', 'site', 'HR', '1.0.1', 1),
    (date('now'), 'active', 'install', '', '', '1.0.1', 1),
    (date('now', '-6 days'), 'active', 'install', '', '', '1.0.0', 1),
    (date('now', '-7 days'), 'download', 'other', 'direct', 'US', '1.0.0', 1),
    (date('now', '-30 days'), 'download', 'old', 'direct', 'US', '0.9.9', 1)`);
  const summary = overview.all();
  assert.deepEqual(summary.map((row) => row.download_requests), [3, 3, 4, 5]);
  assert.deepEqual(summary.map((row) => row.active_opt_in_installs), [1, 1, 1, 1]);
  const [today, yesterday] = database.prepare("SELECT * FROM dashboard_daily LIMIT 2").all();
  assert.equal(today.estimated_downloaders, 1);
  assert.equal(today.site_referred_downloads, 3);
  assert.equal(yesterday.download_requests, 0);
  assert.equal(database.prepare("SELECT download_requests FROM dashboard_traffic_30d WHERE label='search'").get().download_requests, 3);
  assert.equal(database.prepare("SELECT COUNT(*) AS versions FROM dashboard_versions_30d").get().versions, 2);
  const [siteDownloads, requests, downloaders, , , installs] = dashboard.all();
  assert.equal(siteDownloads.today_utc, 3);
  assert.equal(requests.last_30d, 4);
  assert.equal(requests.daily_trend_30d, "·".repeat(22) + "▃" + "·".repeat(6) + "█");
  assert.equal(downloaders.last_7d, 1);
  assert.equal(installs.last_30d, 1);
  database.close();
});
