CREATE VIEW groundstation_dashboard AS
WITH metrics(id, metric) AS (
  VALUES (1, 'Site-referred downloads'), (2, 'All download requests'),
         (3, 'Downloader-days'), (4, 'Page views'), (5, 'Visitor-days'),
         (6, 'Active installs (opt-in)')
), totals AS (
  SELECT id, metric, period,
    CASE id WHEN 1 THEN site_referred_downloads WHEN 2 THEN download_requests
            WHEN 3 THEN downloader_days WHEN 4 THEN page_views
            WHEN 5 THEN visitor_days WHEN 6 THEN active_opt_in_installs END AS amount
  FROM metrics CROSS JOIN dashboard_overview
), daily AS (
  SELECT id, utc_day,
    CASE id WHEN 1 THEN site_referred_downloads WHEN 2 THEN download_requests
            WHEN 3 THEN estimated_downloaders WHEN 4 THEN page_views
            WHEN 5 THEN estimated_visitors WHEN 6 THEN active_opt_in_installs END AS amount
  FROM metrics CROSS JOIN dashboard_daily WHERE utc_day >= date('now', '-29 days')
), scaled AS (
  SELECT id, utc_day, amount, MAX(amount) OVER (PARTITION BY id) AS peak FROM daily
), trends AS (
  SELECT id, group_concat(CASE WHEN amount = 0 THEN '·'
    ELSE substr('▁▂▃▄▅▆▇█', 1 + 7 * amount / peak, 1) END, '' ORDER BY utc_day) AS trend
  FROM scaled GROUP BY id
)
SELECT metric,
       MAX(CASE WHEN period = 'Today' THEN amount END) AS today_utc,
       MAX(CASE WHEN period = 'Last 7 days' THEN amount END) AS last_7d,
       MAX(CASE WHEN period = 'Last 30 days' THEN amount END) AS last_30d,
       trend AS daily_trend_30d,
       MAX(CASE WHEN period = 'Last 90 days' THEN amount END) AS last_90d
FROM totals JOIN trends USING (id) GROUP BY id, metric, trend ORDER BY id;
