CREATE VIEW dashboard_overview AS
WITH periods(days, period) AS (
  VALUES (1, 'Today'), (7, 'Last 7 days'), (30, 'Last 30 days'), (90, 'Last 90 days')
)
SELECT period,
       SUM(CASE WHEN kind = 'visit' THEN hits ELSE 0 END) AS page_views,
       COUNT(DISTINCT CASE WHEN kind = 'visit' THEN subject END) AS visitor_days,
       SUM(CASE WHEN kind = 'download' THEN hits ELSE 0 END) AS download_requests,
       SUM(CASE WHEN kind = 'download' AND source = 'site' THEN hits ELSE 0 END) AS site_referred_downloads,
       COUNT(DISTINCT CASE WHEN kind = 'download' THEN subject END) AS downloader_days,
       COUNT(DISTINCT CASE WHEN kind = 'active' THEN subject END) AS active_opt_in_installs
FROM periods LEFT JOIN usage_counts ON day BETWEEN date('now', printf('-%d days', days - 1)) AND date('now')
GROUP BY days, period ORDER BY days;

CREATE VIEW dashboard_daily AS
WITH RECURSIVE calendar(utc_day) AS (
  SELECT date('now')
  UNION ALL SELECT date(utc_day, '-1 day') FROM calendar WHERE utc_day > date('now', '-89 days')
)
SELECT utc_day,
       SUM(CASE WHEN kind = 'visit' THEN hits ELSE 0 END) AS page_views,
       COUNT(DISTINCT CASE WHEN kind = 'visit' THEN subject END) AS estimated_visitors,
       SUM(CASE WHEN kind = 'download' THEN hits ELSE 0 END) AS download_requests,
       SUM(CASE WHEN kind = 'download' AND source = 'site' THEN hits ELSE 0 END) AS site_referred_downloads,
       COUNT(DISTINCT CASE WHEN kind = 'download' THEN subject END) AS estimated_downloaders,
       COUNT(DISTINCT CASE WHEN kind = 'active' THEN subject END) AS active_opt_in_installs
FROM calendar LEFT JOIN usage_counts ON day = utc_day
WHERE utc_day >= COALESCE((SELECT MIN(day) FROM usage_counts), date('now'))
GROUP BY utc_day ORDER BY utc_day DESC;

CREATE VIEW dashboard_traffic_30d AS
WITH traffic AS (
  SELECT events.kind, events.subject, events.hits, events.country,
         COALESCE(visits.source, events.source) AS source
  FROM usage_counts events LEFT JOIN usage_counts visits
    ON visits.day = events.day AND visits.subject = events.subject
    AND visits.kind = 'visit' AND visits.version = ''
  WHERE events.kind != 'active' AND events.day BETWEEN date('now', '-29 days') AND date('now')
), breakdown AS (
  SELECT 'Source' AS dimension, source AS label, kind, hits, subject FROM traffic
  UNION ALL SELECT 'Country', country, kind, hits, subject FROM traffic
)
SELECT dimension, label,
       SUM(CASE WHEN kind = 'visit' THEN hits ELSE 0 END) AS page_views,
       COUNT(DISTINCT CASE WHEN kind = 'visit' THEN subject END) AS visitor_days,
       SUM(CASE WHEN kind = 'download' THEN hits ELSE 0 END) AS download_requests
FROM breakdown GROUP BY dimension, label ORDER BY dimension DESC, page_views DESC, download_requests DESC, label;

CREATE VIEW dashboard_versions_30d AS
SELECT version,
       SUM(CASE WHEN kind = 'download' THEN hits ELSE 0 END) AS download_requests,
       COUNT(DISTINCT CASE WHEN kind = 'active' THEN subject END) AS active_opt_in_installs
FROM usage_counts WHERE version != '' AND day BETWEEN date('now', '-29 days') AND date('now')
GROUP BY version ORDER BY download_requests DESC, active_opt_in_installs DESC, version DESC;
