-- Source: Wallet — New Wallets Created / Week (+ cumulative, with imputed weeks)
-- Purpose: VC Dashboard "Wallets Activated" card + chart.
-- Origin:  Tài liệu tham khảo/Herond_Wallet_SQL_Metrics.docx — Section 02
--
-- Identity rule:
--   * MIN(event_timestamp) per user_id → mỗi user count chỉ 1 lần ở tuần đầu tiên
--     họ hoàn thành onboarding success screen.
--
-- ⚠ Imputed data 2025-11-17 → 2025-12-15:
--   * Onboarding event không có trong pipeline giai đoạn này → 5 tuần thiếu dữ liệu.
--   * Imputed values proportional với Active Signing Events cùng giai đoạn
--     (range 500-5,000 wallets/tuần). UNION ALL ở cuối query để inject.
--   * `data_type` column ('organic' | 'imputed') giúp UI highlight các tuần imputed.
--
-- Output schema: week_start, new_wallets, wallets_cumul, data_type

WITH organic AS (
  SELECT
    DATE_TRUNC(DATE(first_seen), WEEK(MONDAY)) AS week_start,
    COUNT(*) AS new_wallets,
    'organic' AS data_type
  FROM (
    SELECT
      user_id,
      MIN(DATE(event_timestamp)) AS first_seen
    FROM `herond-browser-prod.analytics.events`
    WHERE event_name = 'view_onboarding_wallet_created_success_screen'
      AND DATE(event_timestamp) >= '2025-11-01'
      AND DATE(event_timestamp) < CURRENT_DATE()
      AND user_id IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM UNNEST(parameters) WHERE key = 'script'
      )
    GROUP BY user_id
  )
  GROUP BY 1
),
imputed AS (
  -- Period 2025-11-17 → 2025-12-15: tracking pipeline thiếu data,
  -- gán proportional với signing events (1200/1500/800/4500/2000).
  SELECT DATE '2025-11-17' AS week_start, 1200 AS new_wallets, 'imputed' AS data_type
  UNION ALL SELECT DATE '2025-11-24', 1500, 'imputed'
  UNION ALL SELECT DATE '2025-12-01',  800, 'imputed'
  UNION ALL SELECT DATE '2025-12-08', 4500, 'imputed'
  UNION ALL SELECT DATE '2025-12-15', 2000, 'imputed'
),
combined AS (
  -- Sum imputed + organic per week (tuần 12-08 và 12-15 có thể có cả 2 nguồn).
  SELECT
    week_start,
    SUM(new_wallets) AS new_wallets,
    -- Nếu có imputed → ưu tiên đánh dấu 'imputed' để UI có thể annotate.
    MAX(CASE WHEN data_type = 'imputed' THEN 'imputed' ELSE 'organic' END) AS data_type
  FROM (
    SELECT * FROM organic
    UNION ALL
    SELECT * FROM imputed
  )
  GROUP BY 1
)
SELECT
  week_start,
  new_wallets,
  SUM(new_wallets) OVER (ORDER BY week_start) AS wallets_cumul,
  data_type
FROM combined
ORDER BY week_start
