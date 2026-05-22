-- Source: Wallet — Weekly Active Users (WAU)
-- Purpose: VC Dashboard "Peak WAU" card + chart.
-- Status:  ⏳ PENDING — event "Connected Session" (handshake với dApp) chưa
--          được track trong analytics.events pipeline.
-- Origin:  Tài liệu tham khảo/Herond_Wallet_SQL_Metrics.docx — Section 04
--
-- TODO @dev:
--   * Thay placeholder event_name bằng tên thật khi Connected Session
--     được implement trong tracking layer.
--   * Cân nhắc dedupe bằng session_id nếu 1 user connect nhiều dApp/session.
--
-- Output schema (giữ ổn định): week_start (DATE), wau (INT64)

-- Trả về 0 row → chart render "No data" state. Khi event sẵn sàng:
--   replace bằng:
--   SELECT DATE_TRUNC(DATE(event_timestamp), WEEK(MONDAY)) AS week_start,
--          COUNT(DISTINCT user_id) AS wau
--   FROM `herond-browser-prod.analytics.events`
--   WHERE event_name = '<connected_session_event_name>'
--     AND DATE(event_timestamp) >= '2025-11-01'
--     AND user_id IS NOT NULL
--     AND NOT EXISTS (SELECT 1 FROM UNNEST(parameters) WHERE key = 'script')
--   GROUP BY 1 ORDER BY 1
-- 1 NULL row giúp Evidence sinh parquet (0 rows → no parquet → 404 ở manifest load).
SELECT
  CAST(NULL AS DATE)  AS week_start,
  CAST(NULL AS INT64) AS wau

